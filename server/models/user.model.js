import mongoose from 'mongoose'
import { hashPassword, verifyPassword } from '../helpers/password'
const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    trim: true,
    required: 'Name is required'
  },
  email: {
    type: String,
    trim: true,
    unique: 'Email already exists',
    match: [/.+\@.+\..+/, 'Please fill a valid email address'],
    required: 'Email is required'
  },
  phone: {
    type: String,
    trim: true,
    maxlength: 32
  },
  about: {
    type: String,
    trim: true,
    maxlength: 500
  },
  hashed_password: {
    type: String,
    required: "Password is required"
  },
  salt: String,
  authVersion: {
    type: Number,
    default: 0
  },
  passwordResetTokenHash: String,
  passwordResetExpires: Date,
  passwordResetRequestedAt: Date,
  updated: Date,
  created: {
    type: Date,
    default: Date.now
  },
  educator: {
    type: Boolean,
    default: false
  },
})

UserSchema.index(
  { email: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 }, name: 'email_case_insensitive_unique' }
)

UserSchema.methods.authenticate = function(plainText) {
  return verifyPassword(plainText, this.hashed_password, this.salt)
}

UserSchema.methods.setPassword = async function(plainText) {
  this.hashed_password = await hashPassword(plainText)
  this.salt = undefined
}

export default mongoose.model('User', UserSchema)
