const mongoose = require('mongoose');

const CompetitionSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  category: { 
    type: String, 
    enum: ['Coding', 'Art', 'Idea', 'Other'], 
    required: true 
  },
  username: { type: String },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  
  location: {
    type: { type: String, default: "Point" },
    coordinates: [Number] 
  },
  
  // --- THIS IS THE MISSING PART! ---
  eventDate: { 
    type: Date 
  },
  // --------------------------------
  
  likes: { type: [String], default: [] },
  comments: [{
    username: String,
    text: String,
    createdAt: { type: Date, default: Date.now }
  }],

  createdAt: { type: Date, default: Date.now }
});

CompetitionSchema.index({ location: "2dsphere" });

module.exports = mongoose.model('Competition', CompetitionSchema);