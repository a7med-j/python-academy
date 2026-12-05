import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import assert from "node:assert/strict";

const window = {};
const lessonsSource = readFileSync(new URL("../js/lessons.js", import.meta.url), "utf8");
new Function("window", lessonsSource)(window);

const { LESSONS, LESSON_SECTIONS, LEARNING_LEVELS, LESSON_ORDER } = window;
const taskEngineSource = readFileSync(new URL("../js/task-engine.js", import.meta.url), "utf8");
new Function("window", taskEngineSource)(window);

test("the three courses have the published lesson and section counts", () => {
  assert.deepEqual(
    LEARNING_LEVELS.map(({ id, lessons, sections }) => [id, lessons, sections]),
    [
      ["beginner", 27, 6],
      ["intermediate", 20, 7],
      ["advanced", 13, 7]
    ]
  );
  assert.equal(LESSONS.length, 60);
  assert.equal(LESSONS[8].level, "beginner");
  assert.ok(LEARNING_LEVELS[0].lessonIds.includes(8));
  assert.ok(!LEARNING_LEVELS[1].lessonIds.includes(8));
  assert.equal(LESSON_SECTIONS.length, 20);
});


test("beginner foundations are taught before later topics and accept student-chosen variable names", () => {
  assert.deepEqual(LESSON_SECTIONS[0].items, [0, 1, 55, 56, 57]);
  assert.ok(!LESSONS[0].quiz.some(q => /[0-9]\s*[+*/-]\s*[0-9]/.test(q.q)));
  assert.equal(LESSONS[1].taskValidator, "variablesBasic");
  assert.equal(LESSONS[1].task.includes("name و age و city"), false);
  assert.deepEqual(LESSON_SECTIONS[1].items.slice(-1), [44]);
  assert.deepEqual(LESSON_SECTIONS[2].items, [5, 58, 4, 46]);
  assert.deepEqual(LESSON_SECTIONS.find(section => section.id === "beginner-capstone").items, [11, 47, 59]);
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

test("each displayed code example satisfies its lesson task checker", () => {
  const appSource = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const start = appSource.indexOf("function validateLesson");
  const end = appSource.indexOf("function taskHint", start);
  assert.ok(start >= 0 && end > start, "task validator function was not found");
  const validateLesson = new Function(
    "window",
    "lang",
    appSource.slice(start, end) + "; return validateLesson;"
  )(window, "ar");

  const simulatedOutput = Array(30).fill("output").join("\n");
  for (const [index, lesson] of LESSONS.entries()) {
    assert.equal(
      validateLesson(index, lesson.example, simulatedOutput),
      true,
      `example for lesson ${index} does not satisfy its task checker`
    );
  }

  const arithmeticProgram = [
    "participants = 23",
    "capacity = 10",
    "ticket_cost = 12",
    "total = participants * ticket_cost + 80 - 20",
    "share = total / 2",
    "full_groups = participants // capacity",
    "leftover = participants % capacity",
    "area = 4 ** 2",
    'print("الإجمالي:", total)',
    "print(share, full_groups, leftover, area)"
  ].join("\n");
  assert.equal(validateLesson(2, "a = 2\nb = 3\nprint(a + b)", simulatedOutput), true);
  assert.equal(validateLesson(49, "a = 12\nb = 5\nprint(a - b)", simulatedOutput), true);
  assert.equal(validateLesson(49, "a = 12\nb = 5\nprint(a + b)", simulatedOutput), false);

  assert.equal(validateLesson(5, "a = 4\nb = 2\nprint(a > b)\nprint(a < b)\nprint(a == b)", simulatedOutput), true);
  assert.equal(validateLesson(58, "age = 20\nready = True\nprint(age > 18 and ready)\nprint(age < 18 or ready)\nprint(not ready)", simulatedOutput), true);
  assert.equal(validateLesson(58, "age = 20\nready = True\nprint(age > 18)", simulatedOutput), false);
  assert.equal(validateLesson(47, "while True:\n    op = input('op or q: ')\n    if op == 'q': break\n    a = float(input('a: '))\n    b = float(input('b: '))\n    if op == '+': print(a + b)\n    elif op == '-': print(a - b)\n    elif op == '*': print(a * b)\n    elif op == '/':\n        if b != 0: print(a / b)\n        else: print('zero')", simulatedOutput), true);
  assert.equal(validateLesson(59, "secret = 7\ntries = 0\nwhile tries < 5:\n    guess = int(input('guess: '))\n    tries += 1\n    if guess == secret: print('win'); break\n    elif guess < secret: print('higher')\n    else: print('lower')", simulatedOutput), true);
  assert.equal(validateLesson(59, "print('guess')", simulatedOutput), false);
  const variablesIndex = LESSONS.findIndex(lesson => lesson.taskValidator === "variablesBasic");
  const alternateVariableNames = 'learner = "Sara"\nmark = 95\nplace = "Yanbu"\nprint(learner)\nprint(mark)\nprint(place)';
  assert.equal(validateLesson(variablesIndex, alternateVariableNames, "Sara\n95\nYanbu"), true);
  assert.equal(validateLesson(variablesIndex, 'learner = "Sara"\nmark = 95\nprint(learner)', "Sara"), false);
  for (const [validator, validCode, invalidCode] of [
    ["basicDataTypes", 'label = "Book"\ncount = 4\nprice = 2.5\nactive = True\nprint(label)\nprint(count)\nprint(price)\nprint(active)', 'label = "Book"\ncount = 4\nprice = 2.5\nactive = "True"\nprint(label)\nprint(count)\nprint(price)\nprint(active)'],
    ["typeFunction", 'first = "A"\nsecond = 2\nthird = 3.5\nprint(type(first))\nprint(type(second))\nprint(type(third))', 'first = "A"\nsecond = 2\nthird = 3.5\nprint(type(first))\nprint(type(second))\nprint(third)'],
    ["typeConversion", 'age_text = "15"\nage = int(age_text)\nprice = float("2.5")\nprint(age + 1)\nprint(price)', 'age_text = "15"\nprint(age_text)\nprint("15")']
  ]) {
    const lessonIndex = LESSONS.findIndex(lesson => lesson.taskValidator === validator);
    assert.equal(validateLesson(lessonIndex, validCode, "one\ntwo\nthree\nfour"), true, validator + " accepts a valid solution");
    assert.equal(validateLesson(lessonIndex, invalidCode, "one\ntwo\nthree\nfour"), false, validator + " rejects an incomplete solution");
  }
  assert.equal(validateLesson(2, 'a = 2\nb = 3\nprint(a + b)', "5"), true);
  assert.equal(validateLesson(2, 'a = 2\nb = 3\nprint("a + b")', "a + b"), false);
  assert.equal(validateLesson(2, "a = 2\nb = 3\nprint(a + b)", simulatedOutput), true);
  assert.equal(validateLesson(2, "a = 2\nb = 3\ntotal = a + b\nprint(total)", simulatedOutput), true);
  assert.equal(validateLesson(2, 'a = 2\nb = 3\nprint("a + b")', simulatedOutput), false);

  const flexibleTaskIndex = LESSONS.findIndex(lesson => lesson.taskValidator === "formattedNameScore");
  assert.ok(flexibleTaskIndex >= 0, "formatted name/grade task validator is configured");
  const userStyleSolution = 'name = "احمد"\nscore = 40\n# عرض الاسم والدرجة\nprint(f"اسمي {name} ودرجتي {score} درجة")';
  const alternateNamesSolution = 'student = "سارة"\nmark = 98\n# عرض بيانات الطالبة\nprint(f"الطالبة {student} حصلت على {mark}")';
  assert.equal(validateLesson(flexibleTaskIndex, userStyleSolution, "اسمي احمد ودرجتي 40 درجة"), true);
  assert.equal(validateLesson(flexibleTaskIndex, alternateNamesSolution, "الطالبة سارة حصلت على 98"), true);
  assert.equal(validateLesson(flexibleTaskIndex, 'name = "احمد"\nscore = 40\nprint(f"{name} {score}")', "احمد 40"), false);
  assert.equal(validateLesson(flexibleTaskIndex, 'name = "احمد"\nscore = 40\n# تعليق\nprint(f"{name}")', "احمد"), false);

  const alternateGuessingNames = 'hidden_number = 7\ntries = 0\nwhile True:\n    player_guess = int(input("Guess: "))\n    tries += 1\n    if player_guess == hidden_number:\n        print("Correct")\n        break\n    elif player_guess < hidden_number:\n        print("Higher")\n    elif player_guess > hidden_number:\n        print("Lower")\n    else:\n        print("Equal")';
  assert.equal(validateLesson(7, alternateGuessingNames, "output"), true);

  const alternateFullNameNames = 'given = "Sara"\nsurname = "Ali"\ncomplete = given + " " + surname\nprint(complete.upper())\nprint(complete.lower())';
  assert.equal(validateLesson(10, alternateFullNameNames, "Sara Ali\nsara ali"), true);

  const alternateQuizNames = 'points = 0\nanswer1 = input("Q1: ")\nif answer1 == "a": points += 1\nanswer2 = input("Q2: ")\nif answer2 == "b": points += 1\nanswer3 = input("Q3: ")\nif answer3 == "c": points += 1\nprint(points)';
  assert.equal(validateLesson(11, alternateQuizNames, "2"), true);

  const alternateCapstoneNames = 'while True:\n    operation = input("Operation or q: ")\n    if operation == "q": break\n    first = float(input("First: "))\n    second = float(input("Second: "))\n    if operation == "+": print(first + second)\n    elif operation == "-": print(first - second)\n    elif operation == "*": print(first * second)\n    elif operation == "/":\n        if second != 0: print(first / second)\n        else: print("Cannot divide by zero")\nsecret_value = 8\nattempt_counter = 0\nwhile True:\n    proposed = int(input("Guess: "))\n    attempt_counter += 1\n    if proposed == secret_value: print("Correct"); break\n    elif proposed < secret_value: print("Higher")\n    elif proposed > secret_value: print("Lower")\n    else: print("Equal")';
  assert.equal(validateLesson(47, alternateCapstoneNames, "output\noutput"), true);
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


test("all 60 lesson examples execute successfully with real Python and isolated files", () => {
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

test("all 60 lesson examples pass task conditions using their real Python output", () => {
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
  for (const [index, lesson] of LESSONS.entries()) {
    const directory = mkdtempSync(join(tmpdir(), "python-academy-task-"));
    try {
      const stdinText = inputByLesson[index] ?? "";
      const run = spawnSync("python3", ["-c", lesson.example], {
        cwd: directory, input: stdinText, encoding: "utf8", timeout: 8000,
        maxBuffer: 1024 * 1024
      });
      assert.equal(run.status, 0, "lesson " + (index + 1) + " Python error: " + (run.stderr || run.error?.message));
      const actualOutput = (run.stdout + run.stderr).trim();
      assert.ok(actualOutput, "lesson " + (index + 1) + " produced no output");
      const result = window.TaskEngine.evaluate(index, lesson.example, actualOutput, {
        ok: true, stdinText
      });
      assert.equal(result.passed, true, "lesson " + (index + 1) + " failed its task conditions: " + result.missing.join(", "));
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }
});

test("task conditions allow alternative variable names and valid alternative branches", () => {
  const output = Array(30).fill("sample").join("\n");
  const validate = (index, code, result = output) => window.TaskEngine.evaluate(index, code, result).passed;
  assert.equal(validate(1, 'learner = "Sara"\nmark = 95\nplace = "Yanbu"\nprint(learner)\nprint(mark)\nprint(place)', "Sara\n95\nYanbu"), true);
  assert.equal(validate(7, 'hidden_number = 7\ntries = 0\nwhile tries < 5:\n    player_guess = int(input("Guess: "))\n    tries += 1\n    if player_guess == hidden_number: print("Correct"); break\n    elif player_guess < hidden_number: print("Higher")\n    else: print("Lower")'), true);
  assert.equal(validate(2, 'a = 2\nb = 3\nprint("a + b")', "a + b"), false);
  assert.equal(validate(2, "a = 2\nb = 3\nprint(a + b)", "5"), true);
  assert.equal(validate(4, 'grade = int(input("Grade: "))\nif grade >= 60:\n    print("Pass")\nelse:\n    print("Try again")'), true);
});


test("runtime-aware validation rejects failed executions and empty output", () => {
  const validCode = 'a = 2\nb = 3\nprint(a + b)';
  const pythonRun = spawnSync("python3", ["-c", validCode], { encoding: "utf8" });
  assert.equal(pythonRun.status, 0, pythonRun.stderr);
  const actualOutput = pythonRun.stdout.trim();
  assert.equal(actualOutput, "5");

  const failed = window.TaskEngine.evaluate(2, validCode, actualOutput, { ok: false, stdinText: "" });
  assert.equal(failed.passed, false);
  assert.ok(failed.missing.some(item => item.includes("دون أخطاء")));

  const empty = window.TaskEngine.evaluate(2, validCode, "(No output)", { ok: true, stdinText: "" });
  assert.equal(empty.passed, false);
  assert.ok(empty.missing.some(item => item.includes("مخرجات فعلية")));

  const actual = window.TaskEngine.evaluate(2, validCode, actualOutput, { ok: true, stdinText: "" });
  assert.equal(actual.passed, true);

  const inputCode = 'age = int(input("Age: "))\nprint(age + 5)';
  const inputRun = spawnSync("python3", ["-c", inputCode], { input: "15\n", encoding: "utf8" });
  assert.equal(inputRun.status, 0, inputRun.stderr);
  const inputResult = window.TaskEngine.evaluate(3, inputCode, inputRun.stdout.trim(), { ok: true, stdinText: "15\n" });
  assert.equal(inputRun.stdout.trim(), "Age: 20");
  assert.equal(inputResult.passed, true);
});


test("arithmetic tasks require the correct calculated value to be printed", () => {
  const run = (index, code, output) => window.TaskEngine.evaluate(index, code, output, {
    ok: true, stdinText: ""
  });
  assert.equal(run(2, "a = 12\nb = 5\nprint(a + b)", "17").passed, true);
  assert.equal(run(2, "a = 12\nb = 5\nprint(a + b)", "999").passed, false);
  assert.equal(run(2, "left = 12\nright = 5\nresult = left + right\nprint('Total:', result)", "Total: 17").passed, true);
  assert.equal(run(49, "first = 12\nsecond = 5\nanswer = first - second\nprint(answer)", "7").passed, true);
  assert.equal(run(50, "price = 12\nquantity = 5\nprint(price * quantity)", "60").passed, true);
  assert.equal(run(51, "total = 20\ngroups = 4\nprint(total / groups)", "5.0").passed, true);
  assert.equal(run(52, "students = 25\ncapacity = 10\nprint(students // capacity)", "2").passed, true);
  assert.equal(run(53, "students = 25\ncapacity = 10\nprint(students % capacity)", "5").passed, true);
  assert.equal(run(54, "side = 8\narea = side ** 2\nprint(area)", "64").passed, true);
});


test("interactive tasks validate real results against the student's submitted inputs", () => {
  const run = (index, code, output, stdinText) => window.TaskEngine.evaluate(index, code, output, {
    ok: true, stdinText
  });
  const ageProgram = 'name = input("Name: ")\nage = int(input("Age: "))\nheight = float(input("Height: "))\nprint("Hello", name)\nprint("Age after five years:", age + 5)\nprint("Height:", height)';
  assert.equal(run(3, ageProgram, "Hello Ali\nAge after five years: 20\nHeight: 1.6", "Ali\n15\n1.6").passed, true);
  assert.equal(run(3, ageProgram, "Hello Ali\nAge after five years: 19\nHeight: 1.6", "Ali\n15\n1.6").passed, false);

  const gradeProgram = 'passing_score = 60\nscore = int(input("Grade: "))\nif score >= passing_score:\n    print("Passed")\nelse:\n    print("Failed")';
  assert.equal(run(4, gradeProgram, "Passed", "80").passed, true);
  assert.equal(run(4, gradeProgram, "Failed", "80").passed, false);
  assert.equal(run(4, gradeProgram, "Failed", "40").passed, true);
  assert.equal(run(4, gradeProgram, "Passed", "40").passed, false);

  const tableProgram = 'number = int(input("Number: "))\nfor multiplier in range(1, 11):\n    print(number * multiplier)';
  assert.equal(run(6, tableProgram, "4\n8\n12\n16\n20\n24\n28\n32\n36\n40", "4").passed, true);
  assert.equal(run(6, tableProgram, "4\n8\n12\n16\n20\n24\n28\n32\n36", "4").passed, false);

  const evenProgram = 'def even_numbers(limit):\n    value = 0\n    while value <= limit:\n        yield value\n        value += 2\nlimit = int(input("Limit: "))\nfor value in even_numbers(limit):\n    print(value)';
  assert.equal(run(29, evenProgram, "0\n2\n4\n6", "6").passed, true);
  assert.equal(run(29, evenProgram, "0\n2\n6", "6").passed, false);

  const calculator = 'while True:\n    operation = input("Operation: ")\n    if operation == "q":\n        break\n    first = float(input("First: "))\n    second = float(input("Second: "))\n    if operation == "+":\n        print(first + second)\n    elif operation == "-":\n        print(first - second)\n    elif operation == "*":\n        print(first * second)\n    elif operation == "/":\n        if second != 0:\n            print(first / second)\n        else:\n            print("Cannot divide by zero")';
  assert.equal(run(47, calculator, "9", "+\n6\n3\nq").passed, true);
  assert.equal(run(47, calculator, "8", "+\n6\n3\nq").passed, false);
  assert.equal(run(47, calculator, "Cannot divide by zero", "/\n6\n0\nq").passed, true);
});


test("runtime checks confirm stored values, returned areas, statistics, types and logic", () => {
  const run = (index, code, output) => window.TaskEngine.evaluate(index, code, output, {
    ok: true, stdinText: ""
  });
  const variables = 'learner = "Sara"\nmark = 95\ncity = "Yanbu"\nprint(learner)\nprint(mark)\nprint(city)';
  assert.equal(run(1, variables, "Sara\n95\nYanbu").passed, true);
  assert.equal(run(1, variables, "Sara\n95\nJeddah").passed, false);

  const area = 'def calculate_area(length, width):\n    area = length * width\n    return area\nroom_area = calculate_area(5, 4)\nprint(room_area)';
  assert.equal(run(9, area, "20").passed, true);
  assert.equal(run(9, area, "25").passed, false);
  const areaWithVariables = 'length = 5\nwidth = 4\ndef calculate_area(side_a, side_b):\n    return side_a * side_b\nprint(calculate_area(length, width))';
  assert.equal(run(9, areaWithVariables, "20").passed, true);

  const statistics = 'prices = [12, 8, 20, 10, 15]\nhighest = max(prices)\nlowest = min(prices)\ntotal = sum(prices)\ncount = len(prices)\naverage = total / count\nprint(highest, lowest, total, count, round(average, 2))';
  assert.equal(run(12, statistics, "20 8 65 5 13.0").passed, true);
  assert.equal(run(12, statistics, "20 8 64 5 13.0").passed, false);

  const types = 'name = "Ahmed"\nage = 14\nprice = 12.5\nis_open = True\nprint(name)\nprint(age)\nprint(price)\nprint(is_open)';
  assert.equal(run(55, types, "Ahmed\n14\n12.5\nTrue").passed, true);
  assert.equal(run(55, types, "Ahmed\n14\n12.5\nFalse").passed, false);

  const typeFunction = 'name = "Ali"\nage = 25\nprice = 12.5\nprint(type(name))\nprint(type(age))\nprint(type(price))';
  assert.equal(run(56, typeFunction, "<class 'str'>\n<class 'int'>\n<class 'float'>").passed, true);
  assert.equal(run(56, typeFunction, "<class 'str'>\n<class 'str'>\n<class 'str'>").passed, false);

  const comparisons = 'a = 12\nb = 8\nprint(a > b)\nprint(a == b)\nprint(a != b)';
  assert.equal(run(5, comparisons, "True\nFalse\nTrue").passed, true);
  assert.equal(run(5, comparisons, "1\n0\n1").passed, false);

  const logical = 'age = 20\nhas_ticket = True\nis_student = False\nprint(age >= 18 and has_ticket)\nprint(is_student or has_ticket)\nprint(not has_ticket)';
  assert.equal(run(58, logical, "True\nTrue\nFalse").passed, true);
  assert.equal(run(58, logical, "yes\nyes\nno").passed, false);
});


test("guessing games display directionally correct hints for submitted guesses", () => {
  const run = (index, code, output, stdinText) => window.TaskEngine.evaluate(index, code, output, {
    ok: true, stdinText
  });
  const basicGame = 'secret = 7\nguess = 0\nattempts = 0\nwhile guess != secret:\n    guess = int(input("Guess: "))\n    attempts += 1\n    if guess < secret:\n        print("Higher")\n    if guess > secret:\n        print("Lower")\nprint("Correct")';
  assert.equal(run(7, basicGame, "Higher\nLower\nCorrect", "5\n9\n7").passed, true);
  assert.equal(run(7, basicGame, "Lower\nHigher\nCorrect", "5\n9\n7").passed, false);

  const limitedGame = 'secret_number = 7\nattempts = 0\nwhile attempts < 5:\n    guess = int(input("Guess: "))\n    attempts += 1\n    if guess == secret_number:\n        print("Correct")\n        break\n    elif guess < secret_number:\n        print("Higher")\n    else:\n        print("Lower")\nprint("Attempts:", attempts)';
  assert.equal(run(59, limitedGame, "Higher\nLower\nCorrect\nAttempts: 3", "5\n9\n7").passed, true);
  assert.equal(run(59, limitedGame, "Lower\nHigher\nCorrect\nAttempts: 3", "5\n9\n7").passed, false);
});


test("runtime checks validate collection contents, string transformations, CSV and unittest", () => {
  const run = (index, code, output) => window.TaskEngine.evaluate(index, code, output, {
    ok: true, stdinText: ""
  });
  const listCode = 'products = ["pen", "book", "bag", "ruler", "eraser"]\nproducts.append("sharpener")\nfor product in products:\n    print(product)';
  assert.equal(run(8, listCode, "pen\nbook\nbag\nruler\neraser\nsharpener").passed, true);
  assert.equal(run(8, listCode, "pen\nbook\nbag\nruler\neraser").passed, false);

  const nameCode = 'first = "Sara"\nfamily = "Ali"\nfull = first + " " + family\nprint(full)\nprint(full.upper())\nprint(full.lower())';
  assert.equal(run(10, nameCode, "Sara Ali\nSARA ALI\nsara ali").passed, true);
  assert.equal(run(10, nameCode, "Sara Ali\nSara Ali\nSara Ali").passed, false);

  const tupleCode = 'product = ("Notebook", 12.5, 4)\nname, price, quantity = product\nprint(name)\nprint(price)\nprint(quantity)';
  assert.equal(run(38, tupleCode, "Notebook\n12.5\n4").passed, true);

  const setsCode = 'morning = {"Sara", "Ali", "Omar"}\nevening = {"Omar", "Mona", "Khalid"}\nmorning.add("Nora")\nprint(morning)\nprint(morning | evening)\nprint(morning & evening)';
  assert.equal(run(39, setsCode, "{'Sara', 'Ali', 'Omar', 'Nora'}\n{'Sara', 'Ali', 'Omar', 'Nora', 'Mona', 'Khalid'}\n{'Omar'}").passed, true);
  assert.equal(run(39, setsCode, "{'Sara', 'Ali', 'Omar', 'Nora'}\n{'Sara', 'Ali', 'Omar', 'Nora', 'Mona', 'Khalid'}\nset()").passed, false);

  const csvCode = 'import csv\nwith open("students.csv", "w", newline="", encoding="utf-8") as file:\n    writer = csv.writer(file)\n    writer.writerow(["name", "grade"])\n    writer.writerow(["Sara", 95])\n    writer.writerow(["Ali", 88])\nwith open("students.csv", "r", newline="", encoding="utf-8") as file:\n    reader = csv.reader(file)\n    for row in reader:\n        print(row)';
  assert.equal(run(41, csvCode, "['name', 'grade']\n['Sara', '95']\n['Ali', '88']").passed, true);
  assert.equal(run(41, csvCode, "['name', 'grade']\n['Sara', '95']").passed, false);

  const unitTestOutput = '..\n----------------------------------------------------------------------\nRan 2 tests in 0.000s\n\nOK';
  assert.equal(run(35, LESSONS[35].example, unitTestOutput).passed, true);
  assert.equal(run(35, LESSONS[35].example, 'Ran 2 tests\nFAILED').passed, false);
});


test("runtime checks verify list comprehension and map/filter results", () => {
  const run = (index, code, output) => window.TaskEngine.evaluate(index, code, output, {
    ok: true, stdinText: ""
  });
  const comprehensions = 'numbers = [2, 3, 4]\neven = [number for number in numbers if number % 2 == 0]\nsquares = [number ** 2 for number in numbers]\nprint(even)\nprint(squares)';
  assert.equal(run(25, comprehensions, "[2, 4]\n[4, 9, 16]").passed, true);
  assert.equal(run(25, comprehensions, "[2, 4]\n[4, 9]").passed, false);

  const mapFilter = 'prices = [20, 35, 50, 15, 80]\ndouble_price = lambda price: price * 2\ndoubled = list(map(double_price, prices))\nexpensive = list(filter(lambda price: price >= 40, prices))\nprint(doubled)\nprint(expensive)';
  assert.equal(run(26, mapFilter, "[40, 70, 100, 30, 160]\n[50, 80]").passed, true);
  assert.equal(run(26, mapFilter, "[40, 70, 100, 30]\n[50, 80]").passed, false);
});


test("dictionary comprehension output contains only entries that satisfy its condition", () => {
  const code = 'prices = {"Pen": 3, "Book": 12, "Bag": 45, "Ruler": 8}\nexpensive = {\n    name: price\n    for name, price in prices.items()\n    if price >= 10\n}\nprint(prices)\nprint(expensive)';
  const run = output => window.TaskEngine.evaluate(40, code, output, { ok: true, stdinText: "" });
  assert.equal(run("{'Pen': 3, 'Book': 12, 'Bag': 45, 'Ruler': 8}\n{'Book': 12, 'Bag': 45}").passed, true);
  assert.equal(run("{'Pen': 3, 'Book': 12, 'Bag': 45, 'Ruler': 8}\n{'Pen': 3, 'Book': 12, 'Bag': 45}").passed, false);
});


test("file, JSON and SQLite tasks pass only when persisted records are read back", () => {
  const runLesson = index => {
    const directory = mkdtempSync(join(tmpdir(), "python-academy-data-"));
    try {
      const run = spawnSync("python3", ["-c", LESSONS[index].example], {
        cwd: directory, encoding: "utf8", timeout: 8000, maxBuffer: 1024 * 1024
      });
      assert.equal(run.status, 0, "lesson " + (index + 1) + " execution failed: " + run.stderr);
      const output = (run.stdout + run.stderr).trim();
      const result = window.TaskEngine.evaluate(index, LESSONS[index].example, output, {
        ok: true, stdinText: ""
      });
      assert.equal(result.passed, true, "lesson " + (index + 1) + ": " + result.missing.join(", "));
      return output;
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  };
  const report = runLesson(16);
  assert.ok(report.includes("تقرير تعلم Python"));
  const tasks = runLesson(17);
  assert.ok(tasks.includes("مراجعة الأسئلة"));
  const jsonFile = runLesson(18);
  assert.ok(jsonFile.includes("سارة"));
  const books = runLesson(32);
  assert.ok(books.includes("Python Basics") && books.includes("Learning Python"));
  const crud = runLesson(33);
  assert.ok(crud.includes("Study") && crud.includes("Practice") && crud.includes("Review"));
  const api = runLesson(34);
  assert.ok(api.includes("Sara") && api.includes("True") && api.includes("120"));
  const library = runLesson(37);
  assert.ok(library.includes("Python Basics") && library.includes("Learning OOP"));
});


test("runtime validates advanced function patterns and handled errors", () => {
  for (const index of [27, 28, 30, 31, 36, 57]) {
    const directory = mkdtempSync(join(tmpdir(), "python-academy-advanced-"));
    try {
      const run = spawnSync("python3", ["-c", LESSONS[index].example], {
        cwd: directory, encoding: "utf8", timeout: 8000, maxBuffer: 1024 * 1024
      });
      assert.equal(run.status, 0, "lesson " + (index + 1) + " execution failed: " + run.stderr);
      const output = (run.stdout + run.stderr).trim();
      const result = window.TaskEngine.evaluate(index, LESSONS[index].example, output, {
        ok: true, stdinText: ""
      });
      assert.equal(result.passed, true, "lesson " + (index + 1) + ": " + result.missing.join(", "));
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }
});


test("runtime validates dunder methods, formatted invoices, loop control, grading and task menus", () => {
  const run = (index, code, output, stdinText = "") => window.TaskEngine.evaluate(index, code, output, {
    ok: true, stdinText
  });
  const basket = 'class ProductBasket:\n    def __init__(self, products):\n        self.products = products\n    def __str__(self):\n        return "Basket: " + ", ".join(self.products)\n    def __len__(self):\n        return len(self.products)\n    def __add__(self, other):\n        return ProductBasket(self.products + other.products)\nfirst = ProductBasket(["pen", "book"])\nsecond = ProductBasket(["bag"])\ncombined = first + second\nprint(combined)\nprint(len(combined))';
  assert.equal(run(43, basket, "Basket: pen, book, bag\n3").passed, true);
  assert.equal(run(43, basket, "Basket: pen, book, bag\n2").passed, false);

  const invoice = LESSONS[44].example;
  assert.equal(run(44, invoice, "الطالبة: Sara - الدرجة: 95\nسعر القطعة: 12.50 ريال\nالإجمالي: 37.50 ريال").passed, true);

  const loops = LESSONS[45].example;
  assert.equal(run(45, loops, "1\n2\n4\n5\n6\nصف: 1 عمود: 1\nصف: 1 عمود: 2\nصف: 1 عمود: 3\nصف: 2 عمود: 1\nصف: 2 عمود: 2\nصف: 2 عمود: 3").passed, true);
  assert.equal(run(45, loops, "1\n2\n3\n4\n5\n6\nصف: 1 عمود: 1").passed, false);

  const advanced = LESSONS[46].example;
  assert.equal(run(46, advanced, "الدرجة صحيحة\nالتقدير: جيد جداً\nحالة الطالب: ناجح", "87").passed, true);
  assert.equal(run(46, advanced, "الدرجة صحيحة\nالتقدير: ممتاز\nحالة الطالب: ناجح", "87").passed, false);
  assert.equal(run(46, advanced, "الدرجة صحيحة\nالتقدير: ممتاز\nحالة الطالب: ناجح", "95").passed, true);
  assert.equal(run(46, advanced, "الدرجة صحيحة\nالتقدير: جيد\nحالة الطالب: ناجح", "75").passed, true);
  assert.equal(run(46, advanced, "الدرجة صحيحة\nالتقدير: مقبول\nحالة الطالب: ناجح", "65").passed, true);
  assert.equal(run(46, advanced, "الدرجة صحيحة\nالتقدير: راسب\nحالة الطالب: راسب", "40").passed, true);
  assert.equal(run(46, advanced, "الدرجة غير صحيحة\nحالة الطالب: راسب", "105").passed, true);
  assert.equal(run(46, advanced, "الدرجة غير صحيحة\nحالة الطالب: راسب", "-5").passed, true);

  const taskManager = LESSONS[48].example;
  const directory = mkdtempSync(join(tmpdir(), "python-academy-menu-"));
  try {
    const stdinText = "1\nDemo task\n2\n5\n";
    const executed = spawnSync("python3", ["-c", taskManager], {
      cwd: directory, input: stdinText, encoding: "utf8", timeout: 8000
    });
    assert.equal(executed.status, 0, executed.stderr);
    const output = (executed.stdout + executed.stderr).trim();
    assert.equal(run(48, taskManager, output, stdinText).passed, true);
    assert.equal(run(48, taskManager, output.replace("Demo task", "Other task"), stdinText).passed, false);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});


test("runtime validates imported module results, class instances, inheritance and store totals", () => {
  for (const index of [21, 22, 23, 24]) {
    const directory = mkdtempSync(join(tmpdir(), "python-academy-objects-"));
    try {
      const run = spawnSync("python3", ["-c", LESSONS[index].example], {
        cwd: directory, encoding: "utf8", timeout: 8000, maxBuffer: 1024 * 1024
      });
      assert.equal(run.status, 0, "lesson " + (index + 1) + " execution failed: " + run.stderr);
      const output = (run.stdout + run.stderr).trim();
      const result = window.TaskEngine.evaluate(index, LESSONS[index].example, output, {
        ok: true, stdinText: ""
      });
      assert.equal(result.passed, true, "lesson " + (index + 1) + ": " + result.missing.join(", "));
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }
});


test("division task distinguishes text input, division by zero and valid division", () => {
  const code = LESSONS[19].example;
  const run = (stdinText, output) => window.TaskEngine.evaluate(19, code, output, {
    ok: true, stdinText
  });
  assert.equal(run("abc\n2", "خطأ: أدخل أرقاماً وليس حروفاً").passed, true);
  assert.equal(run("10\n0", "خطأ: لا يمكن القسمة على صفر").passed, true);
  assert.equal(run("10\n2", "ناتج القسمة: 5.0").passed, true);
  assert.equal(run("10\n2", "ناتج القسمة: 6.0").passed, false);
});


test("price validation accepts zero and positive values and rejects negative values", () => {
  const code = LESSONS[20].example;
  const run = (program, output) => window.TaskEngine.evaluate(20, program, output, {
    ok: true, stdinText: ""
  });
  assert.equal(run(code, "السعر المعتمد: 25\nانتهى فحص السعر").passed, true);
  const negativeCode = code.replace("validate_price(25)", "validate_price(-25)");
  assert.equal(run(negativeCode, "تعذر اعتماد السعر: السعر لا يمكن أن يكون سالباً\nانتهى فحص السعر").passed, true);
  assert.equal(run(negativeCode, "السعر المعتمد: -25\nانتهى فحص السعر").passed, false);
});


test("quiz score is calculated from the three actual submitted answers", () => {
  const code = LESSONS[11].example;
  const run = (stdinText, score) => window.TaskEngine.evaluate(11, code, "نتيجتك: " + score + " من 3", {
    ok: true, stdinText
  });
  assert.equal(run("12\n15\n13", 3).passed, true);
  assert.equal(run("12\n14\n13", 2).passed, true);
  assert.equal(run("12\n14\n13", 3).passed, false);
  assert.equal(run("12\n 15\n13", 3).passed, false);
});


test("encapsulation and polymorphism display the updated balance and both payment behaviors", () => {
  const index = 42;
  const directory = mkdtempSync(join(tmpdir(), "python-academy-oop-"));
  try {
    const run = spawnSync("python3", ["-c", LESSONS[index].example], {
      cwd: directory, encoding: "utf8", timeout: 8000
    });
    assert.equal(run.status, 0, run.stderr);
    const output = (run.stdout + run.stderr).trim();
    const result = window.TaskEngine.evaluate(index, LESSONS[index].example, output, {
      ok: true, stdinText: ""
    });
    assert.equal(result.passed, true, result.missing.join(", "));
    const wrongOutput = output.replace("750", "500");
    assert.equal(window.TaskEngine.evaluate(index, LESSONS[index].example, wrongOutput, {
      ok: true, stdinText: ""
    }).passed, false);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});


test("grade-classification task explains and enforces every requested condition", () => {
  const lesson = LESSONS[46];
  assert.equal(lesson.taskChecks.length, 6);
  assert.match(lesson.task, /90 إلى 100/);
  assert.match(lesson.task, /الدرجة 0 أو أكثر/);
  assert.match(lesson.task, /التعبير الشرطي المختصر/);
  const run = (input, output, code = lesson.example) => window.TaskEngine.evaluate(46, code, output, { ok: true, stdinText: input });
  assert.equal(run("100", "الدرجة صحيحة\nالتقدير: ممتاز\nحالة الطالب: ناجح").passed, true);
  assert.equal(run("60", "الدرجة صحيحة\nالتقدير: مقبول\nحالة الطالب: ناجح").passed, true);
  assert.equal(run("59", "الدرجة صحيحة\nالتقدير: راسب\nحالة الطالب: راسب").passed, true);
  assert.equal(run("101", "الدرجة غير صحيحة\nحالة الطالب: راسب").passed, true);
  const withoutNested = lesson.example.replace("    if score <= 100:", "    if score < 100:");
  assert.equal(run("87", "الدرجة صحيحة\nالتقدير: جيد جداً\nحالة الطالب: ناجح", withoutNested).passed, false);
  const withoutInput = lesson.example.replace('score = int(input("أدخل درجة الطالب: "))', "score = 87");
  assert.equal(run("87", "الدرجة صحيحة\nالتقدير: جيد جداً\nحالة الطالب: ناجح", withoutInput).passed, false);
});
