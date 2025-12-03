const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
  room: String,        // "DM_Alex_Bob"
  author: String,      // "Alex"
  message: String,     // "Hello"
  time: String,        // "10:30 PM"
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Message', MessageSchema);