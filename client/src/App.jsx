import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Signup from "./Signup";
import Login from "./Login";
import Home from "./home";
import Onboarding from "./Onboarding";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Default: Go to Login */}
        <Route path="/" element={<Navigate to="/login" />} />
        
        {/* The Pages */}
        <Route path="/signup" element={<Signup />} />
        <Route path="/login" element={<Login />} />
        <Route path="/home" element={<Home />} />
        <Route path="/onboarding" element={<Onboarding />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;