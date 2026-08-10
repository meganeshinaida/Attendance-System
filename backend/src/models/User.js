import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'lecturer', 'student'], required: true, index: true },
    studentIdOrStaffId: { type: String, trim: true },
    department: { type: String, trim: true },
    isActive: { type: Boolean, default: true },
    courses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
  },
  { timestamps: true }
);

userSchema.methods.toSafeObject = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    studentIdOrStaffId: this.studentIdOrStaffId,
    department: this.department,
    isActive: this.isActive,
    courses: (this.courses || []).map((c) => c.toString()),
    createdAt: this.createdAt,
  };
};

export default mongoose.model('User', userSchema);
