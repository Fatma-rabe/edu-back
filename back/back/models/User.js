const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6 },
  role: { type: String, enum: ['student', 'instructor', 'admin'], default: 'student' },
  bio: { type: String },
  specialization: { type: String },
  isInstructorApproved: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
});

// Indexes for performance
// UserSchema.index({ email: 1 }); // Unique index for email lookups
UserSchema.index({ role: 1 }); // For filtering by role
UserSchema.index({ isInstructorApproved: 1 }); // For instructor approval queries
UserSchema.index({ createdAt: -1 }); // For sorting by creation date
UserSchema.index({ role: 1, isInstructorApproved: 1 }); // Compound index for instructor queries

// Hash password before save if modified/new
UserSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (err) {
    next(err);
  }
});

// Compare password method
UserSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
