import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import logo from './assets/logo.png'; 
import './Signup.css';

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post("/api/auth/login", { email, password });
      localStorage.setItem("user", JSON.stringify(res.data));
      navigate('/home'); 
    } catch (err) {
      alert("Wrong email or password!");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <img src={logo} alt="Logo" className="auth-logo" />
        <h1>Welcome Back</h1>
        <p>Login to continue your journey.</p>

        <form onSubmit={handleLogin}>
          <div className="input-group">
            <label>Email</label>
            <input type="email" onChange={e => setEmail(e.target.value)} required />
          </div>

          <div className="input-group">
            <label>Password</label>
            <input type="password" onChange={e => setPassword(e.target.value)} required />
          </div>

          <button type="submit" className="cta-btn">Login</button>
        </form>

        {/* THIS IS THE LINK SECTION */}
        <div className="switch-link">
          New here? 
          <Link to="/signup">Create an account</Link>
        </div>
      </div>
    </div>
  );
}