import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { SOLUTIONS } from "./task-solutions.mjs";
import assert from "node:assert/strict";

const window = {};
const lessonsSource = readFileSync(new URL("../js/lessons.js", import.meta.url), "utf8");
new Function("window", lessonsSource)(window);

const { LESSONS, LESSON_SECTIONS, LEARNING_LEVELS, LESSON_ORDER } = window;
const taskEngineSource = readFileSync(new URL("../js/task-engine.js", import.meta.url), "utf8");
new Function("window", taskEngineSource)(window);
const { TaskEngine } = window;
const CHECKER = new URL("../js/checker.py", import.meta.url).pathname;

test("the three courses have the published lesson and section counts", () => {
  assert.deepEqual(
    LEARNING_LEVELS.map(({ id, lessons, sections }) => [id, lessons, sections]),
    [
      ["beginner", 30, 6],
      ["intermediate", 19, 7],
      ["advanced", 14, 7]
    ]
  );
  assert.equal(LESSONS.length, 63);
  assert.equal(LESSONS[10].level, "beginner", "strings are taught in the first course");
  assert.equal(LESSONS[8].level, "beginner");
  assert.ok(LEARNING_LEVELS[0].lessonIds.includes(8));
  assert.ok(!LEARNING_LEVELS[1].lessonIds.includes(8));
  assert.equal(LESSON_SECTIONS.length, 20);
});


test("beginner foundations are taught before later topics and accept student-chosen variable names", () => {
  assert.deepEqual(LESSON_SECTIONS[0].items, [0, 1, 55, 56, 57]);
  assert.ok(!LESSONS[0].quiz.some(q => /[0-9]\s*[+*/-]\s*[0-9]/.test(q.q)));
  assert.equal(LESSONS[1].task.includes("name و age و city"), false);
  assert.deepEqual(LESSON_SECTIONS[1].items.slice(-1), [44]);
  assert.deepEqual(LESSON_SECTIONS[2].items, [5, 58, 4, 46]);
  assert.deepEqual(LESSON_SECTIONS.find(section => section.id === "beginner-capstone").items, [11, 47, 59]);
  assert.deepEqual(LESSON_SECTIONS.find(section => section.id === "beginner-loops").items, [6, 45, 7, 8, 60, 61]);
  assert.deepEqual(LESSON_SECTIONS.find(section => section.id === "beginner-functions").items, [9, 12, 10]);
  assert.ok(LESSON_SECTIONS.find(section => section.id === "advanced-quality").items.includes(62));
});

test("every lesson belongs to exactly one section and one course", () => {
  const sectionIds = LESSON_SECTIONS.flatMap(section => section.items);
  assert.equal(sectionIds.length, LESSONS.length);
  assert.equal(new Set(sectionIds).size, LESSONS.length);
  assert.deepEqual([...sectionIds].sort((a, b) => a - b), LESSONS.map((_, i) => i));

  for (const level of LEARNING_LEVELS) {
    assert.equal(level.lessonIds.length, level.lessons);
    assert.equal(
      LESSON_SECTIONS.filter(section => section.items.some(i => level.lessonIds.includes(i))).length,
      level.sections
    );
    for (const index of level.lessonIds) {
      assert.equal(LESSONS[index].level, level.id, `lesson ${index} has the wrong course`);
    }
  }
});

test("course prerequisites unlock the next course without requiring its own lessons", () => {
  const [beginner, intermediate, advanced] = LEARNING_LEVELS;
  assert.deepEqual(beginner.requires, []);
  assert.deepEqual(intermediate.requires, beginner.lessonIds);
  assert.deepEqual(advanced.requires, [...beginner.lessonIds, ...intermediate.lessonIds]);
});

test("every lesson has complete learning content and at least three valid questions", () => {
  for (const [index, lesson] of LESSONS.entries()) {
    assert.ok(lesson.title && lesson.en && lesson.desc && lesson.task && lesson.example, `lesson ${index} is incomplete`);
    assert.ok(Array.isArray(lesson.learn) && lesson.learn.length >= 1, `lesson ${index} has no learning point`);
    for (const [pointIndex, point] of lesson.learn.entries()) {
      assert.ok(point.includes("`"), `lesson ${index} learning point ${pointIndex} has no concrete code example`);
    }
    assert.ok(Array.isArray(lesson.quiz) && lesson.quiz.length >= 3, `lesson ${index} has fewer than three quiz questions`);
    assert.notEqual(lesson.example.trim(), lesson.code.trim(), `lesson ${index} repeats its example as the practice code`);
    assert.equal(new Set(lesson.quiz.map(q => q.q.trim())).size, lesson.quiz.length, `lesson ${index} has duplicate questions`);
    for (const question of lesson.quiz) {
      assert.equal(question.o.length, 3, `lesson ${index} question must have three choices`);
      assert.ok(Number.isInteger(question.a) && question.a >= 0 && question.a < 3);
      assert.ok(question.e);
    }
    for (const pattern of lesson.validation || []) {
      assert.doesNotThrow(() => new RegExp(pattern), `lesson ${index} has an invalid task pattern`);
    }
  }
});

test("every section has five independent questions", () => {
  for (const section of LESSON_SECTIONS) {
    assert.equal(section.manualExamQuestions.length, 5, section.id);
    assert.equal(section.examQuestions.length, 5, section.id);
    assert.equal(
      new Set(section.examQuestions.map(q => q.q.trim())).size,
      5,
      `${section.id} has duplicate exam questions`
    );
    const lessonQuestions = new Set(
      section.items.flatMap(index => LESSONS[index].quiz.map(q => q.q.trim()))
    );
    for (const question of section.examQuestions) {
      assert.ok(!lessonQuestions.has(question.q.trim()), `${section.id} repeats a lesson quiz question`);
      assert.equal(question.o.length, 3);
      assert.ok(Number.isInteger(question.a) && question.a >= 0 && question.a < 3);
      assert.ok(question.e);
    }
  }
});


test("all lesson Python examples have valid Python syntax", () => {
  const directory = mkdtempSync(join(tmpdir(), "python-academy-examples-"));
  try {
    for (const [index, lesson] of LESSONS.entries()) {
      for (const [kind, source] of [["teaching example", lesson.example], ["practice code", lesson.code]]) {
        const file = join(directory, `lesson-${index}-${kind.replaceAll(" ", "-")}.py`);
        writeFileSync(file, source, "utf8");
        const result = spawnSync("python3", ["-m", "py_compile", file], { encoding: "utf8" });
        assert.equal(
          result.status,
          0,
          `Python syntax error in lesson ${index} (${lesson.title}, ${kind}): ${result.stderr}`
        );
      }
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});


test("mixed Arabic and Python lesson text uses isolated bidirectional rendering", () => {
  const appSource = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const cssSource = readFileSync(new URL("../css/style.css", import.meta.url), "utf8");
  assert.match(appSource, /function formatLessonText/);
  assert.match(appSource, /lesson-inline-code/);
  assert.match(appSource, /formatLessonText\(q\.q\)/);
  assert.match(appSource, /formatLessonText\(option\)/);
  assert.match(appSource, /formatLessonText\(l\.task\)/);
  assert.match(appSource, /code-line-ltr/);
  assert.match(cssSource, /lesson-inline-code/);
  assert.match(cssSource, /unicode-bidi:\s*isolate/);
  assert.match(cssSource, /#taskEditor/);
});


test("every lesson example executes successfully with real Python and isolated files", () => {
  const inputByLesson = {
    3: "Yazan\n12\n1.7\n",
    4: "75\n",
    6: "4\n",
    7: "1\n9\n7\n",
    11: "12\n15\n13\n",
    19: "10\n2\n",
    29: "6\n",
    46: "87\n",
    47: "q\n2\n3\nq\n",
    48: "1\nDemo task\n2\n5\n",
    59: "1\n9\n7\n"
  };
  const failures = [];
  for (const [index, lesson] of LESSONS.entries()) {
    const directory = mkdtempSync(join(tmpdir(), "python-academy-lesson-"));
    try {
      const result = spawnSync("python3", ["-c", lesson.example], {
        cwd: directory,
        input: inputByLesson[index] ?? "",
        encoding: "utf8",
        timeout: 8000,
        maxBuffer: 1024 * 1024
      });
      if (result.error || result.status !== 0 || !(result.stdout + result.stderr).trim()) {
        failures.push({
          lesson: index + 1,
          title: lesson.title,
          status: result.status,
          error: result.error?.message || result.stderr || "No output"
        });
      }
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }
  assert.deepEqual(failures, [], "Python example execution failures: " + JSON.stringify(failures, null, 2));
});


// ---------- Task checking ----------
// Every check goes through js/checker.py with real Python, exactly as the
// browser does with Pyodide, then through the same TaskEngine the page uses.
function runChecker(code, runs) {
  const result = spawnSync("python3", ["-I", CHECKER], {
    input: JSON.stringify({ code, runs }), encoding: "utf8", timeout: 30000, maxBuffer: 4 * 1024 * 1024
  });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}
function judge(index, code) {
  return TaskEngine.judge(index, runChecker(code, LESSONS[index].check.runs), { currentYear: new Date().getFullYear() });
}
function analyze(code) {
  const result = spawnSync("python3", ["-I", CHECKER], { input: JSON.stringify({ mode: "analyze", code }), encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test("every lesson has a cumulative task with known requirements, hidden runs and a reference solution", () => {
  for (const [index, lesson] of LESSONS.entries()) {
    assert.ok(lesson.check, `lesson ${index} has no check`);
    assert.ok(Array.isArray(lesson.check.require) && lesson.check.require.length >= 2, `lesson ${index} needs at least two requirements`);
    assert.ok(Array.isArray(lesson.check.runs) && lesson.check.runs.length >= 1, `lesson ${index} has no hidden run`);
    for (const requirement of lesson.check.require) {
      assert.doesNotThrow(() => TaskEngine.requirementLabel(TaskEngine.parseRequirement(requirement)), `lesson ${index}: ${requirement}`);
    }
    assert.ok(Array.isArray(lesson.taskChecks) && lesson.taskChecks.length >= 1, `lesson ${index} has no visible task checks`);
    assert.ok(lesson.hint, `lesson ${index} has no hint`);
    assert.equal(typeof SOLUTIONS[index], "string", `lesson ${index} has no reference solution`);
    for (const legacy of ["taskSpec", "taskValidator", "validation", "operatorPattern"]) {
      assert.equal(lesson[legacy], undefined, `lesson ${index} still has legacy field ${legacy}`);
    }
  }
});

test("tasks are cumulative: each one requires a feature taught before the lesson, besides the lesson itself", () => {
  const position = index => LESSON_ORDER.indexOf(index);
  for (const index of LESSON_ORDER.slice(1)) {
    const ids = LESSONS[index].check.require.flatMap(r => [r].flat()).map(r => TaskEngine.parseRequirement(r).id);
    const earlier = ids.filter(id => position(TaskEngine.FEATURES[id].at) < position(index));
    assert.ok(earlier.length >= 1, `lesson ${index} task does not build on earlier lessons`);
  }
});

test("every reference solution passes its task with real Python runs", () => {
  const failures = [];
  for (const [index] of LESSONS.entries()) {
    const result = judge(index, SOLUTIONS[index]);
    if (!result.passed) failures.push(index + ":\n" + TaskEngine.feedbackText(result));
  }
  assert.deepEqual(failures, []);
});

test("the teaching example is different from the task and does not solve it", () => {
  for (const [index, lesson] of LESSONS.entries()) {
    const runs = lesson.check.runs.map(run => ({ ...run, stdin: [...run.stdin, ...Array(10).fill("1")] }));
    const result = TaskEngine.judge(index, runChecker(lesson.example, runs), { currentYear: new Date().getFullYear() });
    assert.equal(result.passed, false, `lesson ${index}: the example already solves the task`);
  }
});

test("the analyzer reads real code, not words inside strings or comments", () => {
  const fake = analyze('# for while if\nprint("for i in range(3): if x: while True")');
  assert.equal(fake.for, undefined);
  assert.equal(fake.while, undefined);
  assert.equal(fake.if, undefined);
  assert.equal(fake.comment, 1);
  const real = analyze("x = int(input())\nif x > 1:\n    print(1)\nelif x == 1:\n    if x:\n        print(2)\nelse:\n    print(3)\nfor i in range(2):\n    for j in range(2):\n        continue\n");
  assert.equal(real.elif, 1);
  assert.equal(real.else, 1);
  assert.equal(real.nested_if, 1);
  assert.equal(real.nested_loop, 1);
  assert.equal(real.input, 1);
  assert.equal(real.variables, 1);
  assert.equal(analyze("print(").syntax_ok, false);
});

test("hard-coded answers fail because the program runs with several hidden inputs", () => {
  const sleepIndex = 3;
  const hardCoded = 'name = input("name")\nhours = int(input("hours"))\nprint(name, hours * 7)\nprint(56)';
  assert.equal(judge(sleepIndex, hardCoded).passed, true, "a real calculation passes");
  const cheat = 'name = input("name")\nhours = int(input("hours"))\nx = hours * 0\nprint(name, 56)';
  const result = judge(sleepIndex, cheat);
  assert.equal(result.passed, false);
  assert.ok(result.runs.some(run => run.problems.some(p => p.includes("49"))));
});

test("any variable names are accepted; the result decides and missing features are suggested", () => {
  const index = 6;
  const custom = 'p = int(input())\nfor k in range(1, 11):\n    v = p * k\n    if v >= 50:\n        print(f"{k}: {v} توصيل مجاني")\n    else:\n        print(f"{k}: {v}")';
  assert.equal(judge(index, custom).passed, true);
  const noFString = 'p = int(input())\nfor k in range(1, 11):\n    v = p * k\n    if v >= 50:\n        print(k, v, "توصيل مجاني")\n    else:\n        print(k, v)';
  const result = judge(index, noFString);
  assert.equal(result.passed, true, "a correct result passes even without the suggested f-string");
  assert.deepEqual(result.items.filter(item => !item.ok).map(item => item.label), [TaskEngine.FEATURES.fstring.label]);
  assert.match(TaskEngine.feedbackText(result), /اقتراحات/);
  // where the lesson is about the type itself, the code still counts
  assert.equal(judge(0, 'print("مدرسة")\nprint("3")\nprint("أحب البرمجة")').passed, false);
});

test("programs that ask for more input than the task gives, or crash, fail with a clear reason", () => {
  const index = 59;
  const endless = 'secret = 7\nwhile True:\n    guess = int(input())\n    if guess < secret: print("أكبر")\n    elif guess > secret: print("أصغر")\n    else: print("صحيح"); break\nprint("انتهت المحاولات")';
  const result = judge(index, endless);
  assert.equal(result.passed, false);
  assert.ok(result.runs.some(run => run.problems.some(p => p.includes("إدخالات أكثر"))));
  const crash = judge(2, "a = 15\nb = 22.5\nc = 7\nt = a + b + c\nprint(t + 'x')");
  assert.equal(crash.passed, false);
  assert.ok(crash.runs[0].problems[0].includes("TypeError"));
});

test("using something from a later lesson passes and earns a specific encouragement", () => {
  const index = 3;
  const withExtras = '# برنامج النوم\nname = input("name")\nhours = int(input("hours"))\nweek = hours * 7\nif week > 50:\n    print(f"{name} {week}")\nelse:\n    print(f"{name} {week}")';
  const result = judge(index, withExtras);
  assert.equal(result.passed, true);
  assert.ok(result.praise.length >= 1);
  assert.ok(result.praise.every(note => note.startsWith("برافو عليك")));
  assert.ok(result.praise.some(note => note.includes("f-string")));
  assert.ok(judge(index, SOLUTIONS[index]).praise.length === 0, "the plain solution gets no praise");
});

test("Arabic answers match with or without diacritics and alef forms", () => {
  assert.equal(TaskEngine.normalizeText("شغّل المحرك أولاً"), TaskEngine.normalizeText("شغل المحرك اولا"));
  assert.deepEqual(TaskEngine.numbersIn("المجموع ٤٤٫٥ و 7").map(n => n.value), [44, 5, 7]);
});

test("the page runs Python in a Web Worker with a time limit and no longer uses the regex validator", () => {
  const appSource = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const worker = readFileSync(new URL("../js/python-worker.js", import.meta.url), "utf8");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
  const rules = JSON.parse(readFileSync(new URL("../database.rules.json", import.meta.url), "utf8"));
  const lessonRule = rules.rules.studentProgress.$uid.$lessonIndex[".write"].match(/\$lessonIndex\.matches\(\/(.*?)\/\)/)[1];
  for (const [index] of LESSONS.entries()) assert.match(String(index), new RegExp(lessonRule), `database rules reject lesson ${index}`);
  assert.doesNotMatch(String(LESSONS.length), new RegExp(lessonRule), "database rules accept a lesson that does not exist");
  assert.match(appSource, /new Worker\("\.\/js\/python-worker\.js"\)/);
  assert.match(appSource, /terminate\(\)/);
  assert.doesNotMatch(appSource, /function validateLesson/);
  assert.match(worker, /checker\.py/);
  assert.doesNotMatch(html, /pyodide\.js/);
  assert.match(html, /id="tryTask"/);
  assert.match(sw, /\.\/js\/checker\.py/);
  assert.match(sw, /\.\/js\/python-worker\.js/);
});

test("every lesson has a fix-the-bug challenge that the checker catches", () => {
  const notCaught = [];
  for (const [index, lesson] of LESSONS.entries()) {
    assert.ok(lesson.debug && lesson.debug.code && lesson.debug.hint, `lesson ${index} has no debug challenge`);
    assert.notEqual(lesson.debug.code.trim(), SOLUTIONS[index].trim(), `lesson ${index} challenge has no bug`);
    if (judge(index, lesson.debug.code).passed) notCaught.push(index);
  }
  assert.deepEqual(notCaught, [], "these planted bugs pass the task checks");
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const appSource = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert.match(html, /id="debugPanel"[^>]*hidden/);
  assert.match(appSource, /function syncDebugPanel/);
});

test("every lesson has a 'what does this code print?' question whose answer is the real Python output", () => {
  const wrong = [];
  for (const [index, lesson] of LESSONS.entries()) {
    const q = lesson.predict;
    assert.ok(q && q.code && q.e && Array.isArray(q.o) && q.o.length === 3, `lesson ${index} has no predict question`);
    assert.equal(new Set(q.o).size, 3, `lesson ${index} has duplicate options`);
    const directory = mkdtempSync(join(tmpdir(), "python-academy-predict-"));
    try {
      const result = spawnSync("python3", ["-I", "-c", q.code], { cwd: directory, encoding: "utf8", timeout: 10000 });
      const output = result.stdout.split("\n").map(line => line.trimEnd()).join("\n").trim();
      if (result.status !== 0 || output !== q.o[q.a]) wrong.push({ index, expected: q.o[q.a], actual: output || result.stderr });
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }
  assert.deepEqual(wrong, []);
});

test("the home page offers a free editor, the challenges and the predict-the-output quiz", () => {
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const appSource = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  for (const id of ["practicePage", "freeEditor", "runFree", "challengeSelect", "challengeEditor", "checkChallenge", "predictCode", "predictOptions", "nextPredict"]) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  for (const tab of ["editor", "challenges", "predict"]) assert.match(html, new RegExp(`data-practice="${tab}"`));
  assert.match(appSource, /const Practice=/);
  assert.match(appSource, /localStorage/);
});

test("all page code lives inside the app wrapper so it can reach its helpers", () => {
  const appSource = readFileSync(new URL("../js/app.js", import.meta.url), "utf8").trimEnd();
  assert.ok(appSource.startsWith("(() => {"));
  assert.ok(appSource.endsWith("})();"));
  assert.ok(appSource.indexOf("const Practice=") < appSource.lastIndexOf("})();\n})();"), "Practice must be inside the wrapper");
});

test("beginner lessons never rely on print(..., end=...), which is not taught", () => {
  const firstAdvanced = LESSON_ORDER.indexOf(13);
  const using = [];
  for (const [position, index] of LESSON_ORDER.entries()) {
    if (position >= firstAdvanced) break;
    const lesson = LESSONS[index];
    const texts = [lesson.example, lesson.code, lesson.predict && lesson.predict.code, lesson.debug && lesson.debug.code, SOLUTIONS[index]];
    if (texts.some(text => /\bend\s*=/.test(text || ""))) using.push(index);
  }
  assert.deepEqual(using, []);
});
