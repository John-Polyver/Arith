import { useState } from 'react';
import axios from 'axios';
import './CreatePost.css';

export default function CreatePost({ onClose, onPostCreated }) {
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [category, setCategory] = useState("Idea");
  const [eventDate, setEventDate] = useState(""); 
  const [loading, setLoading] = useState(false);

  // --- LOGIC: Send to Backend ---
  const postToBackend = async (lat = 0, lng = 0) => {
    const user = JSON.parse(localStorage.getItem("user"));
    
    // 1. Construct the data object first
    const postData = {
      title,
      description: desc,
      category,
      createdBy: user._id, 
      username: user.username,
      location: { 
        type: "Point", 
        coordinates: [lng, lat]
      }
    };

    // 2. Only add eventDate if the user actually picked one!
    // (Prevents database crash on empty string)
    if (eventDate) {
      postData.eventDate = eventDate;
    }

    try {
      await axios.post("/api/posts", postData);
      
      onPostCreated(); 
      onClose();       
    } catch (err) {
      console.error(err);
      alert("Error posting: " + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  // --- LOGIC: Handle Click & GPS ---
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!title || !desc) {
      alert("Please fill in the title and description!");
      return;
    }

    setLoading(true);

    if (!navigator.geolocation || !window.isSecureContext) {
      postToBackend(0, 0); 
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        postToBackend(position.coords.latitude, position.coords.longitude);
      },
      (error) => {
        console.log("GPS timed out or failed. Posting anyway.");
        postToBackend(0, 0); 
      },
      { timeout: 1000 }
    );
  };

  return (
    <div className="modal-overlay">
      <div className="modal-sketchbook">
        <button className="close-btn" onClick={onClose}>X</button>
        <h2>New Entry</h2>
        
        <form onSubmit={handleSubmit} className="create-post-form">
          <input 
            className="sketch-input" 
            placeholder="Title (e.g. Hackathon 2025)" 
            value={title}
            onChange={e => setTitle(e.target.value)}
            required
          />
          
          <textarea 
            className="sketch-textarea" 
            placeholder="Sketch out your details..." 
            value={desc}
            onChange={e => setDesc(e.target.value)}
            required
          />
          
          <div style={{display:'flex', gap:'10px'}}>
            <select 
              className="sketch-select" 
              value={category}
              onChange={e => setCategory(e.target.value)}
            >
              <option value="Idea">💡 Idea</option>
              <option value="Coding">💻 Coding</option>
              <option value="Art">🎨 Art</option>
              <option value="Other">📍 Other</option>
            </select>

            <input 
              type="date" 
              className="sketch-input"
              value={eventDate}
              onChange={e => setEventDate(e.target.value)}
              style={{width: '160px'}}
            />
          </div>
          
          <button type="submit" className="post-btn" disabled={loading}>
            {loading ? "Posting..." : "Post It"}
          </button>
        </form>
      </div>
    </div>
  );
}