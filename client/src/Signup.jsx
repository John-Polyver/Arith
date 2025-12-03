import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import logo from './assets/logo.png'; 
import './Signup.css';

export default function Signup() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSignup = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post("/api/auth/register", {
        username,
        email,
        password,
        interests: { mainFields: [], subFields: [] },
        location: { type: "Point", coordinates: [0, 0] }
      });
      localStorage.setItem("user", JSON.stringify(res.data));
      navigate('/onboarding');
    } catch (err) {
      alert("Error: " + (err.response?.data?.message || "Check details"));
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <img src={logo} alt="Logo" className="auth-logo" />
        <h1>Create Account</h1>
        <p>Let's get you set up.</p>

        <form onSubmit={handleSignup}>
          <div className="input-group">
            <label>Username</label>
            <input type="text" onChange={e => setUsername(e.target.value)} required />
          </div>
          
          <div className="input-group">
            <label>Email</label>
            <input type="email" onChange={e => setEmail(e.target.value)} required />
          </div>

          <div className="input-group">
            <label>Password</label>
            <input type="password" onChange={e => setPassword(e.target.value)} required />
          </div>

          <button type="submit" className="cta-btn">Sign Up</button>
        </form>

        {/* THIS IS THE LINK SECTION */}
        <div className="switch-link">
          Already a member? 
          <Link to="/login">Login here</Link>
      </div>
      </div>
    </div>
  );
}