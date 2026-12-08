"""Python Academy task checker.

Runs inside the browser (Pyodide, in a Web Worker) and in CI (CPython),
so both see exactly the same analysis and the same program runs.

- analyze(code): reads the student's code with the ast module and counts
  the Python features it uses (loops, conditions, functions ...).
  Text inside strings and comments never counts as code.
- run_program(code, inputs, ...): runs the code with the given inputs and
  captures everything it prints.
- check(code, runs): analysis plus one run per hidden test case.
"""
import ast
import builtins
import contextlib
import io
import json
import os
import tempfile
import tokenize
import sys
import traceback
import types


class NeedInput(Exception):
    """The program asked for more input than we have (interactive mode)."""

    def __init__(self, prompt):
        super().__init__(prompt)
        self.prompt = prompt


class InputExhausted(Exception):
    """The program asked for more input than the test case provides."""


SQL_WORDS = {
    "sql_create": "CREATE TABLE",
    "sql_insert": "INSERT",
    "sql_select": "SELECT",
    "sql_update": "UPDATE",
    "sql_delete": "DELETE",
    "sql_where": "WHERE",
}

NAME_CALLS = {
    "print", "input", "type", "int", "float", "str", "bool", "range", "max",
    "min", "sum", "len", "round", "map", "filter", "open", "set", "super",
    "sorted", "enumerate", "isinstance",
}

METHOD_GROUPS = {
    "append": "append",
    "upper": "str_method", "lower": "str_method", "strip": "str_method",
    "title": "str_method", "split": "str_method", "join": "str_method",
    "replace": "str_method", "capitalize": "str_method", "startswith": "str_method",
    "endswith": "str_method", "find": "str_method", "lstrip": "str_method",
    "rstrip": "str_method",
    "keys": "dict_method", "values": "dict_method", "items": "dict_method",
    "get": "dict_method", "update": "dict_method", "setdefault": "dict_method",
    "add": "set_add", "union": "set_op", "intersection": "set_op",
    "difference": "set_op",
    "read": "file_read", "readline": "file_read", "readlines": "file_read",
    "write": "file_write", "writelines": "file_write",
    "dump": "json_dump", "load": "json_load", "dumps": "json_dumps", "loads": "json_loads",
    "writer": "csv_writer", "DictWriter": "csv_writer",
    "reader": "csv_reader", "DictReader": "csv_reader",
    "assertEqual": "assertEqual", "assertRaises": "assertRaises",
    "sort": "list_method", "remove": "list_method", "insert": "list_method",
    "index": "list_method", "count": "list_method", "reverse": "list_method",
    "add_argument": "add_argument", "parse_args": "parse_args",
}


def _name_of(func):
    if isinstance(func, ast.Name):
        return func.id
    if isinstance(func, ast.Attribute):
        return func.attr
    return None


def _contains_name(node):
    return any(isinstance(child, ast.Name) for child in ast.walk(node))


def analyze(code):
    try:
        tree = ast.parse(code)
    except SyntaxError as error:
        return {"syntax_ok": False, "error": "%s (line %s)" % (error.msg, error.lineno)}

    counts = {}

    def add(key, amount=1):
        counts[key] = counts.get(key, 0) + amount

    try:
        for token in tokenize.generate_tokens(io.StringIO(code).readline):
            if token.type == tokenize.COMMENT:
                add("comment")
    except (tokenize.TokenError, IndentationError):
        pass

    functions = {n.name for n in ast.walk(tree) if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef))}
    classes = {n.name: n for n in ast.walk(tree) if isinstance(n, ast.ClassDef)}
    variables = set()
    compare_kinds = set()

    def visit(node, loops=0, ifs=0, functions_depth=0, in_class=False):
        kind = type(node)

        if kind is ast.Call:
            name = _name_of(node.func)
            if isinstance(node.func, ast.Name):
                if name in NAME_CALLS:
                    add(name)
                if name in functions:
                    add("call_def")
                if name in classes:
                    add("instantiate")
                if name == "print" and any(_contains_name(arg) for arg in node.args):
                    add("print_var")
                if name == "open":
                    mode = None
                    if len(node.args) > 1 and isinstance(node.args[1], ast.Constant):
                        mode = node.args[1].value
                    for keyword in node.keywords:
                        if keyword.arg == "mode" and isinstance(keyword.value, ast.Constant):
                            mode = keyword.value.value
                    mode = str(mode or "r")
                    for letter in "rwa":
                        if letter in mode:
                            add("open_" + letter)
            elif isinstance(node.func, ast.Attribute):
                if name in METHOD_GROUPS:
                    add(METHOD_GROUPS[name])
                if name in ("upper", "strip", "items", "get"):
                    add(name)
                if name == "execute" and len(node.args) >= 2:
                    add("sql_params")
                if name in ("execute", "executemany"):
                    add("sql_execute")
                if name == "pop" or name == "remove":
                    add("list_remove")

        elif kind is ast.Constant:
            value = node.value
            if isinstance(value, bool):
                add("lit_bool")
            elif isinstance(value, int):
                add("lit_int")
            elif isinstance(value, float):
                add("lit_float")
            elif isinstance(value, str):
                add("lit_str")
                upper = value.upper()
                for key, word in SQL_WORDS.items():
                    if word in upper:
                        add(key)

        elif kind is ast.JoinedStr:
            add("fstring")
        elif kind is ast.BinOp:
            add("op_" + type(node.op).__name__.lower())
            if isinstance(node.op, (ast.BitOr, ast.BitAnd)):
                add("set_op")
        elif kind is ast.AugAssign:
            add("augassign")
            add("op_" + type(node.op).__name__.lower())
            if isinstance(node.target, ast.Name):
                variables.add(node.target.id)
        elif kind is ast.Compare:
            add("compare")
            for op in node.ops:
                if isinstance(op, (ast.In, ast.NotIn)):
                    add("in_op")
                else:
                    compare_kinds.add(type(op).__name__)
            if isinstance(node.left, ast.Name) and node.left.id == "__name__":
                add("main_guard")
        elif kind is ast.BoolOp:
            add("and" if isinstance(node.op, ast.And) else "or")
        elif kind is ast.UnaryOp and isinstance(node.op, ast.Not):
            add("not")
        elif kind is ast.IfExp:
            add("ternary")
        elif kind is ast.If:
            add("if")
            if ifs:
                add("nested_if")
            if len(node.orelse) == 1 and isinstance(node.orelse[0], ast.If) and node.orelse[0].col_offset == node.col_offset:
                add("elif")
            elif node.orelse:
                add("else")
            for child in node.body:
                visit(child, loops, ifs + 1, functions_depth, in_class)
            visit(node.test, loops, ifs, functions_depth, in_class)
            for child in node.orelse:
                # an elif/else chain is not a nested condition
                visit(child, loops, ifs, functions_depth, in_class)
            return
        elif kind in (ast.For, ast.While):
            add("for" if kind is ast.For else "while")
            if loops:
                add("nested_loop")
            if kind is ast.For and isinstance(node.target, (ast.Tuple, ast.List)):
                add("unpack")
            for child in ast.iter_child_nodes(node):
                visit(child, loops + 1, ifs, functions_depth, in_class)
            return
        elif kind is ast.Break:
            add("break")
        elif kind is ast.Continue:
            add("continue")
        elif kind in (ast.Assign, ast.AnnAssign):
            targets = node.targets if kind is ast.Assign else [node.target]
            for target in targets:
                if isinstance(target, ast.Name):
                    variables.add(target.id)
                elif isinstance(target, (ast.Tuple, ast.List)):
                    add("unpack")
                    for item in target.elts:
                        if isinstance(item, ast.Name):
                            variables.add(item.id)
                elif isinstance(target, ast.Subscript):
                    add("subscript_assign")
                elif isinstance(target, ast.Attribute):
                    value = node.value
                    if isinstance(value, ast.Call) and _name_of(value.func) in classes:
                        add("composition")
        elif kind is ast.Subscript and isinstance(node.ctx, ast.Load):
            part = node.slice
            if isinstance(part, ast.Slice):
                add("slice")
                bounds = [part.lower, part.upper, part.step]
            else:
                add("index")
                bounds = [part]
            if any(isinstance(b, ast.UnaryOp) and isinstance(b.op, ast.USub) for b in bounds):
                add("neg_index")
        elif kind is ast.Attribute:
            if node.attr.startswith("__") and not node.attr.endswith("__"):
                add("private_attr")
        elif kind is ast.List:
            add("list")
        elif kind is ast.Dict:
            add("dict")
            if any(isinstance(value, ast.Dict) for value in node.values):
                add("nested_dict")
        elif kind is ast.Set:
            add("set")
        elif kind is ast.Tuple and isinstance(node.ctx, ast.Load):
            add("tuple")
        elif kind is ast.ListComp:
            add("listcomp")
        elif kind is ast.DictComp:
            add("dictcomp")
        elif kind is ast.SetComp:
            add("setcomp")
        elif kind is ast.GeneratorExp:
            add("genexp")
        elif kind is ast.Lambda:
            add("lambda")
        elif kind in (ast.FunctionDef, ast.AsyncFunctionDef):
            add("def")
            args = node.args
            if args.defaults or any(d is not None for d in args.kw_defaults):
                add("default_arg")
            if args.vararg:
                add("star_args")
            if args.kwarg:
                add("kwargs")
            if node.returns or any(a.annotation for a in args.args):
                add("type_hints")
            if ast.get_docstring(node):
                add("docstring")
            if functions_depth:
                add("closure")
            if in_class:
                if node.name == "__init__":
                    add("init")
                elif node.name.startswith("__") and node.name.endswith("__"):
                    add("dunder_" + node.name.strip("_"))
                else:
                    add("method")
                if node.name.startswith("test"):
                    add("test_method")
            for decorator in node.decorator_list:
                target = decorator.func if isinstance(decorator, ast.Call) else decorator
                dname = _name_of(target)
                if dname == "property":
                    add("property")
                elif dname in functions:
                    add("decorator")
                elif dname == "wraps":
                    add("wraps")
            for child in ast.iter_child_nodes(node):
                visit(child, 0, 0, functions_depth + 1, False)
            return
        elif kind is ast.ClassDef:
            add("class")
            for base in node.bases:
                add("inheritance")
                bname = _name_of(base)
                if bname == "TestCase":
                    add("testcase")
                parent = classes.get(bname)
                if parent is not None:
                    own = {n.name for n in node.body if isinstance(n, ast.FunctionDef) and n.name != "__init__"}
                    inherited = {n.name for n in parent.body if isinstance(n, ast.FunctionDef) and n.name != "__init__"}
                    if own & inherited:
                        add("override")
            for child in ast.iter_child_nodes(node):
                visit(child, loops, ifs, functions_depth, True)
            return
        elif kind in (ast.Yield, ast.YieldFrom):
            add("yield")
        elif kind is ast.Return:
            add("return")
        elif kind is ast.Nonlocal:
            add("nonlocal")
        elif kind is ast.Try or type(node).__name__ == "TryStar":
            add("try")
            if node.finalbody:
                add("finally")
        elif kind is ast.ExceptHandler:
            add("except_any")
            names = []
            if node.type is not None:
                items = node.type.elts if isinstance(node.type, ast.Tuple) else [node.type]
                names = [_name_of(item) for item in items]
            for name in names:
                if name:
                    add("except_" + name)
        elif kind is ast.Raise:
            add("raise")
        elif kind is ast.With:
            add("with")
            for item in node.items:
                if isinstance(item.context_expr, ast.Call) and _name_of(item.context_expr.func) == "open":
                    add("with_open")
        elif kind is ast.Import:
            for alias in node.names:
                add("import_" + alias.name.split(".")[0])
        elif kind is ast.ImportFrom:
            add("import_" + (node.module or "").split(".")[0])
        elif kind is ast.Delete:
            add("list_remove")

        for child in ast.iter_child_nodes(node):
            visit(child, loops, ifs, functions_depth, in_class)

    visit(tree)
    counts["variables"] = len(variables)
    counts["compare_kinds"] = len(compare_kinds)
    counts["syntax_ok"] = True
    return counts


def run_program(code, inputs=(), interactive=False, echo=False, workdir=None):
    output = io.StringIO()
    queue = [str(value) for value in inputs]
    used = {"count": 0}

    def fake_input(prompt=""):
        prompt = "" if prompt is None else str(prompt)
        if queue:
            value = queue.pop(0)
            used["count"] += 1
            if echo:
                output.write(prompt + value + "\n")
            return value
        if interactive:
            raise NeedInput(prompt)
        raise InputExhausted()

    directory = workdir or tempfile.mkdtemp(prefix="academy-")
    previous_dir = os.getcwd()
    previous_input = builtins.input
    result = {"ok": True}
    # The student's program runs as its own __main__ module, so tools that
    # look at __main__ (like unittest.main) find the student's code.
    module = types.ModuleType("__main__")
    module.__dict__["__builtins__"] = builtins
    previous_main = sys.modules.get("__main__")
    namespace = module.__dict__
    try:
        sys.modules["__main__"] = module
        os.chdir(directory)
        builtins.input = fake_input
        with contextlib.redirect_stdout(output), contextlib.redirect_stderr(output):
            exec(compile(code, "<student>", "exec"), namespace)
    except NeedInput as request:
        result = {"ok": False, "need_input": True, "prompt": request.prompt}
    except InputExhausted:
        result = {"ok": False, "error_type": "InputExhausted", "error": "InputExhausted"}
    except SystemExit as stop:
        if stop.code not in (None, 0, False):
            result = {"ok": False, "error_type": "SystemExit", "error": "SystemExit: %s" % stop.code}
    except BaseException as error:  # the student's own errors
        lines = traceback.format_exception_only(type(error), error)
        result = {"ok": False, "error_type": type(error).__name__, "error": "".join(lines).strip()}
    finally:
        builtins.input = previous_input
        os.chdir(previous_dir)
        if previous_main is not None:
            sys.modules["__main__"] = previous_main
    result["output"] = output.getvalue()[:200000]
    result["inputs_used"] = used["count"]
    result["inputs_left"] = len(queue)
    result["workdir"] = directory
    return result


def check(code, runs):
    """Analyse the code, then run it once for every hidden test case.
    A case with keepFiles reuses the folder of the case before it."""
    analysis = analyze(code)
    results = []
    if analysis.get("syntax_ok"):
        workdir = None
        for case in runs:
            if not case.get("keepFiles"):
                workdir = None
            result = run_program(code, case.get("stdin", []), workdir=workdir)
            workdir = result.get("workdir")
            results.append(result)
    return {"analysis": analysis, "runs": results}


def check_json(code, runs_json):
    return json.dumps(check(code, json.loads(runs_json)), ensure_ascii=False)


def run_json(code, inputs_json, interactive=True):
    return json.dumps(run_program(code, json.loads(inputs_json), interactive=interactive, echo=True), ensure_ascii=False)


if __name__ == "__main__":
    request = json.load(sys.stdin)
    if request.get("mode") == "analyze":
        print(json.dumps(analyze(request["code"]), ensure_ascii=False))
    else:
        print(json.dumps(check(request["code"], request["runs"]), ensure_ascii=False))
