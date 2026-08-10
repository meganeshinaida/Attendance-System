import mongoose from 'mongoose';
import Course from '../models/Course.js';
import User from '../models/User.js';

const toId = (v) => new mongoose.Types.ObjectId(String(v));

/**
 * Keeps the User.courses array and Course.enrolledStudents array in sync.
 * `courseIds` is the new full list for the user.
 */
export async function syncUserCourses(userId, courseIds = []) {
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  const prev = (user.courses || []).map(String);
  const next = [...new Set(courseIds.map(String))];

  const added = next.filter((id) => !prev.includes(id));
  const removed = prev.filter((id) => !next.includes(id));

  if (removed.length) {
    await Course.updateMany(
      { _id: { $in: removed.map(toId) } },
      { $pull: { enrolledStudents: user._id } }
    );
  }
  if (added.length) {
    await Course.updateMany(
      { _id: { $in: added.map(toId) } },
      { $addToSet: { enrolledStudents: user._id } }
    );
  }
  user.courses = next.map(toId);
  await user.save();
  return user;
}

/**
 * Sets a course's lecturer, keeping Course.lecturerId and the lecturer's
 * User.courses array in sync.
 */
export async function assignLecturer(courseId, lecturerId) {
  const course = await Course.findById(courseId);
  if (!course) throw new Error('Course not found');

  const prevLecturerId = course.lecturerId ? course.lecturerId.toString() : null;
  const newLecturerId = lecturerId ? String(lecturerId) : null;

  course.lecturerId = newLecturerId ? toId(newLecturerId) : null;
  await course.save();

  if (prevLecturerId && prevLecturerId !== newLecturerId) {
    await User.updateOne(
      { _id: toId(prevLecturerId) },
      { $pull: { courses: course._id } }
    );
  }
  if (newLecturerId && newLecturerId !== prevLecturerId) {
    await User.updateOne(
      { _id: toId(newLecturerId) },
      { $addToSet: { courses: course._id } }
    );
  }
  return course;
}
