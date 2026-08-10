import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userName: { type: String, default: '' },
    userRole: { type: String, enum: ['admin', 'lecturer', 'student', ''], default: '' },
    action: { type: String, required: true, index: true },
    target: { type: String, default: '' },
    ipAddress: { type: String, default: '' },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

auditLogSchema.methods.toJSON = function () {
  return {
    id: this._id.toString(),
    userId: this.userId ? this.userId.toString() : null,
    userName: this.userName,
    userRole: this.userRole,
    action: this.action,
    target: this.target,
    ipAddress: this.ipAddress,
    createdAt: this.createdAt,
  };
};

export default mongoose.model('AuditLog', auditLogSchema);
