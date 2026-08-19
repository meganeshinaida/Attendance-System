import mongoose from 'mongoose';
import crypto from 'crypto';

const sessionSchema = new mongoose.Schema(
  {
    courseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true, index: true },
    lecturerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    presentWindowMinutes: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['active', 'closed'], default: 'active', index: true },
    allowedIpRange: { type: String, default: '' },
    endedAt: { type: Date },
    qrToken: { type: String },
    qrExpiresAt: { type: Date },
  },
  { timestamps: true }
);

sessionSchema.methods.generateQrToken = function (ttlSeconds = 15) {
  this.qrToken = crypto.randomBytes(24).toString('base64url');
  this.qrExpiresAt = new Date(Date.now() + ttlSeconds * 1000);
  return { token: this.qrToken, expiresAt: this.qrExpiresAt };
};

sessionSchema.methods.toJSON = function () {
  return {
    id: this._id.toString(),
    courseId: this.courseId.toString(),
    lecturerId: this.lecturerId.toString(),
    startTime: this.startTime,
    endTime: this.endTime,
    presentWindowMinutes: this.presentWindowMinutes,
    status: this.status,
    allowedIpRange: this.allowedIpRange,
    endedAt: this.endedAt,
    createdAt: this.createdAt,
  };
};

export default mongoose.model('Session', sessionSchema);
