const functions = require("firebase-functions");
const admin = require("firebase-admin");

admin.initializeApp();

const LESSON_COUNT = 12;
const POINTS_PER_LESSON = 10;

exports.completeLesson = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError("unauthenticated", "يجب تسجيل الدخول أولاً.");
  }

  const lessonIndex = data && data.lessonIndex;
  if (!Number.isInteger(lessonIndex) || lessonIndex < 0 || lessonIndex >= LESSON_COUNT) {
    throw new functions.https.HttpsError("invalid-argument", "رقم الدرس غير صالح.");
  }

  const ref = admin.database().ref("students/" + context.auth.uid);
  let alreadyCompleted = false;
  const result = await ref.transaction((student) => {
    if (!student) return;

    let completed = student.completedLessons || [];
    if (!Array.isArray(completed)) completed = Object.values(completed);
    completed = completed.map(Number).filter(Number.isInteger);

    if (completed.includes(lessonIndex)) { alreadyCompleted = true; return student; }
    if (lessonIndex !== completed.length) return;

    completed.push(lessonIndex);
    student.completedLessons = completed;
    student.points = Number(student.points || 0) + POINTS_PER_LESSON;
    return student;
  });

  const latest = result.snapshot.val();
  if (alreadyCompleted && latest) {
    const completed = latest.completedLessons
      ? (Array.isArray(latest.completedLessons) ? latest.completedLessons : Object.values(latest.completedLessons)).map(Number)
      : [];
    return { points: Number(latest.points || 0), completedLessons: completed, alreadyCompleted: true };
  }

  if (!result.committed && latest) {
    const completed = latest.completedLessons
      ? (Array.isArray(latest.completedLessons) ? latest.completedLessons : Object.values(latest.completedLessons)).map(Number)
      : [];
    if (completed.includes(lessonIndex)) {
      return { points: Number(latest.points || 0), completedLessons: completed, alreadyCompleted: true };
    }
  }

  if (!result.committed || !latest) {
    throw new functions.https.HttpsError("failed-precondition", "أكمل الدروس بالترتيب، درساً بعد درس.");
  }

  const completed = latest.completedLessons || [];
  return {
    points: Number(latest.points || 0),
    completedLessons: Array.isArray(completed) ? completed : Object.values(completed),
    alreadyCompleted: false
  };
});
