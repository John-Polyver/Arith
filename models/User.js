const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  
  // --- NEW FIELDS ---
  bio: { type: String, default: "Just another sketcher." },
  profileColor: { type: String, default: "#000000" }, // Default Black

  savedPosts: {
    type: [String], // Stores Post IDs
    default: []
  },
  sketchbooks: {
    type: [{
      name: String,
      color: { type: String, default: "#000000" }, // --- NEW: Stores the color ---
      posts: [String],
      createdAt: { type: Date, default: Date.now }
    }],
    default: [{ name: "All Saves", color: "#FFD700", posts: [] }] // Default Yellow
  },
  // ------------------

  location: {
    type: { type: String, default: "Point" },
    coordinates: [Number] 
  },
  interests: {
    mainFields: [String], 
    subFields: [String]   
  },
  createdAt: { type: Date, default: Date.now }
});

UserSchema.index({ location: "2dsphere" });

module.exports = mongoose.model('User', UserSchema);