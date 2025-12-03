import { useState } from 'react';
import axios from 'axios';
import './CreatePost.css';

export default function SaveModal({ user, postId, onClose, onUpdateUser }) {
  const [newBookName, setNewBookName] = useState("");
  const [selectedColor, setSelectedColor] = useState("#000000"); // Default Black
  const [creating, setCreating] = useState(false);

  const colors = ["#FF6B6B", "#4D96FF", "#FFD700", "#6BCB77", "#9D4EDD", "#000000"];

  const handleCreateBook = async () => {
    if (!newBookName.trim()) return;
    try {
      const res = await axios.post("/api/posts/sketchbooks/create", {
        userId: user._id,
        name: newBookName,
        color: selectedColor // Send color to backend
      });
      
      const updatedUser = { ...user, sketchbooks: res.data };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      onUpdateUser(updatedUser);
      
      setCreating(false);
      setNewBookName("");
    } catch (err) {
      alert("Error creating sketchbook");
    }
  };

  const handleSaveToBook = async (bookName) => {
    try {
      const res = await axios.put(`/api/posts/${postId}/save-to-book`, {
        userId: user._id,
        bookName: bookName
      });
      const updatedUser = { ...user, sketchbooks: res.data.sketchbooks };
      localStorage.setItem("user", JSON.stringify(updatedUser));
      onUpdateUser(updatedUser);
      onClose();
    } catch (err) { console.log(err); }
  };

  return (
    <div className="modal-overlay" style={{zIndex: 11000}}>
      <div className="modal-sketchbook" style={{width: '400px'}}>
        <button className="close-btn" onClick={onClose}>X</button>
        <h2>Save to...</h2>
        
        <div style={{display:'flex', flexDirection:'column', gap:'10px', marginTop:'10px'}}>
          {/* List Books */}
          {user.sketchbooks?.map((book) => {
            const isSaved = book.posts.includes(postId);
            return (
              <button 
                key={book.name} 
                className="menu-btn"
                style={{
                  justifyContent: 'space-between', 
                  // Use the book's custom color for the border/text
                  borderColor: book.color || 'black',
                  color: isSaved ? 'white' : 'black',
                  backgroundColor: isSaved ? (book.color || 'black') : 'white'
                }}
                onClick={() => handleSaveToBook(book.name)}
              >
                <span>📖 {book.name}</span>
                {isSaved && <span>✅</span>}
              </button>
            );
          })}

          {/* Create New Input */}
          {creating ? (
            <div style={{marginTop:'10px', border:'2px dashed #ccc', padding:'10px', borderRadius:'8px'}}>
              <input 
                className="sketch-input" 
                placeholder="Name (e.g. Hackathons)..." 
                value={newBookName}
                onChange={e => setNewBookName(e.target.value)}
                style={{marginBottom:'10px'}}
                autoFocus
              />
              
              {/* Color Picker Circles */}
              <div style={{display:'flex', gap:'8px', marginBottom:'10px'}}>
                {colors.map(c => (
                  <div 
                    key={c}
                    onClick={() => setSelectedColor(c)}
                    style={{
                      width:'25px', height:'25px', borderRadius:'50%', background: c,
                      border: selectedColor === c ? '3px solid black' : '1px solid #ccc',
                      cursor:'pointer', transform: selectedColor === c ? 'scale(1.2)' : 'scale(1)'
                    }}
                  />
                ))}
              </div>

              <button className="post-btn" style={{width:'100%'}} onClick={handleCreateBook}>Create & Save</button>
            </div>
          ) : (
            <button 
              className="post-btn" 
              style={{marginTop:'10px', background:'white', color:'black', border:'2px dashed black'}} 
              onClick={() => setCreating(true)}
            >
              + Create New Collection
            </button>
          )}
        </div>
      </div>
    </div>
  );
}