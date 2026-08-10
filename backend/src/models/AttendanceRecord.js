import mongoose from 'mongoose';

const attendanceRecordSchema = new mongoose.Schema(
  {
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', required: true, index: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    timestamp: { type: Date, required: true },
    status: { type: String, enum: ['present', 'late', 'absent'], required: true, index: true },
    deviceInfo: { type: String, default: '' },
    ipAddress: { type: String, default: '' },
    source: { type: String, enum: ['self', 'manual', 'auto'], default: 'self' },
    editedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

attendanceRecordSchema.index({ sessionId: 1, studentId: 1 }, { unique: true });

attendanceRecordSchema.methods.toJSON = function () {
  return {
    id: this._id.toString(),
    sessionId: this.sessionId.toString(),
    studentId: this.studentId.toString(),
    timestamp: this.timestamp,
    status: this.status,
    deviceInfo: this.deviceInfo,
    ipAddress: this.ipAddress,
    source: this.source,
  };
};

export default mongoose.model('AttendanceRecord', attendanceRecordSchema);
