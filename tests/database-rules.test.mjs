import { readFileSync } from "node:fs";
import { before, after, beforeEach, test } from "node:test";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds
} from "@firebase/rules-unit-testing";
import { ref, set, get } from "firebase/database";

const projectId = "demo-python-academy";
let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId,
    database: {
      rules: readFileSync(new URL("../database.rules.json", import.meta.url), "utf8")
    }
  });
});

after(async () => {
  await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearDatabase();
});

function studentDb(uid, email = `${uid}@example.com`) {
  return testEnv.authenticatedContext(uid, { email }).database();
}

function profile(uid, email = `${uid}@example.com`) {
  return {
    name: "Test Student",
    email,
    createdAt: Date.now()
  };
}

test("unauthenticated users cannot read student data", async () => {
  await assertFails(get(ref(testEnv.unauthenticatedContext().database(), "students/any")));
});

test("a student can create and read only their own profile", async () => {
  const db = studentDb("student-a");
  await assertSucceeds(set(ref(db, "students/student-a"), profile("student-a")));
  await assertSucceeds(get(ref(db, "students/student-a")));
  await assertFails(get(ref(db, "students/student-b")));
});

test("student profile cannot be edited or deleted after creation", async () => {
  const db = studentDb("student-a");
  await assertSucceeds(set(ref(db, "students/student-a"), profile("student-a")));
  await assertFails(set(ref(db, "students/student-a/name"), "Changed Name"));
  await assertFails(set(ref(db, "students/student-a"), null));
});

test("profile creation rejects an email that differs from the auth token", async () => {
  const db = studentDb("student-a", "student-a@example.com");
  await assertFails(set(ref(db, "students/student-a"), profile("student-a", "other@example.com")));
});

test("a student can record each valid lesson once", async () => {
  const db = studentDb("student-a");
  await assertSucceeds(set(ref(db, "studentProgress/student-a/0"), true));
  await assertSucceeds(set(ref(db, "studentProgress/student-a/11"), true));
  await assertSucceeds(set(ref(db, "studentProgress/student-a/12"), true));
  await assertSucceeds(set(ref(db, "studentProgress/student-a/37"), true));
  await assertSucceeds(set(ref(db, "studentProgress/student-a/38"), true));
  await assertSucceeds(set(ref(db, "studentProgress/student-a/48"), true));
  await assertSucceeds(set(ref(db, "studentProgress/student-a/49"), true));
  await assertSucceeds(set(ref(db, "studentProgress/student-a/54"), true));
  await assertSucceeds(set(ref(db, "studentProgress/student-a/55"), true));
  await assertSucceeds(set(ref(db, "studentProgress/student-a/57"), true));
  await assertSucceeds(set(ref(db, "studentProgress/student-a/58"), true));
  await assertSucceeds(set(ref(db, "studentProgress/student-a/59"), true));
  await assertSucceeds(get(ref(db, "studentProgress/student-a")));
});

test("lesson progress cannot be changed, deleted, or written twice", async () => {
  const db = studentDb("student-a");
  const lesson = ref(db, "studentProgress/student-a/3");
  await assertSucceeds(set(lesson, true));
  await assertFails(set(lesson, false));
  await assertFails(set(lesson, null));
  await assertFails(set(lesson, true));
});

test("students cannot write another student's progress", async () => {
  const db = studentDb("student-a");
  await assertFails(set(ref(db, "studentProgress/student-b/0"), true));
  await assertFails(get(ref(db, "studentProgress/student-b")));
});

test("lesson indexes outside 0 through 62 are rejected", async () => {
  const db = studentDb("student-a");
  await assertSucceeds(set(ref(db, "studentProgress/student-a/62"), true));
  await assertFails(set(ref(db, "studentProgress/student-a/63"), true));
  await assertFails(set(ref(db, "studentProgress/student-a/07"), true));
  await assertFails(set(ref(db, "studentProgress/student-a/-1"), true));
});
