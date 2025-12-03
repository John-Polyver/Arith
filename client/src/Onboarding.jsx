import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './Onboarding.css';

export default function Onboarding() {
  const navigate = useNavigate();
  // We track which ones are selected
  const [selected, setSelected] = useState([]);
  
  const options = ["Coding", "Art", "Writing", "Music", "Science", "Business"];

  const toggleInterest = (interest) => {
    if (selected.includes(interest)) {
      setSelected(selected.filter(item => item !== interest)); // Remove it
    } else {
      setSelected([...selected, interest]); // Add it
    }
  };

  const handleFinish = async () => {
    const user = JSON.parse(localStorage.getItem("user"));
    
    try {
      // Save to Database
      const res = await axios.put("/api/auth/update-interests", {
        email: user.email,
        interests: { mainFields: selected, subFields: [] }
      });

      // Update Local Storage with new data
      localStorage.setItem("user", JSON.stringify(res.data));
      
      // Go to Home!
      navigate('/home');
    } catch (err) {
      alert("Something went wrong saving your interests.");
    }
  };

  return (
    <div className="onboarding-container">
      <h1>What are you into?</h1>
      <p>Pick a few things to get started.</p>

      <div className="options-grid">
        {options.map((option) => (
          <div 
            key={option}
            className={`option-card ${selected.includes(option) ? "picked" : ""}`}
            onClick={() => toggleInterest(option)}
          >
            {option}
          </div>
        ))}
      </div>

      <button className="finish-btn" onClick={handleFinish}>
        Let's Go ->
      </button>
    </div>
  );
}