import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    lecturerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
    semester: { type: String, trim: true },
    enrolledStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

courseSchema.methods.toJSON = function () {
  return {
    id: this._id.toString(),
    code: this.code,
    name: this.name,
    lecturerId: this.lecturerId ? this.lecturerId.toString() : null,
    semester: this.semester,
    enrolledStudents: (this.enrolledStudents || []).map((s) => s.toString()),
    createdAt: this.createdAt,
  };
};

export default mongoose.model('Course', courseSchema);
