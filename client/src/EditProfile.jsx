import { useState } from "react";
import axios from "axios";
import "./CreatePost.css"; // Reuse the Modal CSS (Sketch Style)

export default function EditProfile({ user, onClose, onUpdate }) {
  const [bio, setBio] = useState(user.bio || "");
  const [color, setColor] = useState(user.profileColor || "#000000");
  const [interests, setInterests] = useState(user.interests?.mainFields || []);
  const [loading, setLoading] = useState(false);

  const availableInterests = ["Coding", "Art", "Idea", "Music", "Science", "Business"];
  const colors = ["#000000", "#FFD700", "#FF6B6B", "#4D96FF", "#28a745", "#6f42c1"];

  const toggleInterest = (topic) => {
    if (interests.includes(topic)) {
      setInterests(interests.filter((i) => i !== topic));
    } else {
      setInterests([...interests, topic]);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const res = await axios.put(`/api/auth/update/${user._id}`, {
        bio,
        profileColor: color,
        interests: { mainFields: interests, subFields: [] }
      });

      // Update Local Storage with new Data
      localStorage.setItem("user", JSON.stringify(res.data));
      
      onUpdate(res.data); // Update Parent State
      onClose();
    } catch (err) {
      alert("Failed to update profile.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-sketchbook">
        <button className="close-btn" onClick={onClose}>X</button>
        <h2>Edit Profile</h2>

        <div className="create-post-form">
          {/* 1. BIO INPUT */}
          <label style={{fontWeight:'bold'}}>Your Bio:</label>
          <textarea 
            className="sketch-textarea" 
            value={bio} 
            onChange={(e) => setBio(e.target.value)}
            style={{height: '80px'}}
          />

          {/* 2. COLOR PICKER */}
          <label style={{fontWeight:'bold', marginTop:'10px'}}>Avatar Color:</label>
          <div style={{display: 'flex', gap: '10px', marginBottom: '15px'}}>
            {colors.map((c) => (
              <div 
                key={c}
                onClick={() => setColor(c)}
                style={{
                  width: '30px', height: '30px', 
                  backgroundColor: c, 
                  borderRadius: '50%', 
                  border: color === c ? '3px solid black' : '1px solid #ccc',
                  cursor: 'pointer',
                  transform: color === c ? 'scale(1.2)' : 'scale(1)'
                }}
              />
            ))}
          </div>

          {/* 3. INTERESTS SELECTOR */}
          <label style={{fontWeight:'bold'}}>Interests (AI Feed):</label>
          <div style={{display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px'}}>
            {availableInterests.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => toggleInterest(topic)}
                style={{
                  padding: '5px 10px',
                  borderRadius: '15px',
                  border: '2px solid black',
                  background: interests.includes(topic) ? 'black' : 'white',
                  color: interests.includes(topic) ? 'white' : 'black',
                  fontFamily: 'Patrick Hand',
                  cursor: 'pointer'
                }}
              >
                {topic}
              </button>
            ))}
          </div>

          <button className="post-btn" onClick={handleSave} disabled={loading}>
            {loading ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}