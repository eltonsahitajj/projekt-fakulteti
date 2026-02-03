import { useState } from 'react';
import axios from 'axios';

function Login({ setToken }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post("http://localhost:5000/api/login", { username, password });
      localStorage.setItem("token", res.data.token); // Ruajmë Token-in
      setToken(res.data.token);
      alert("Login me sukses!");
    } catch (err) {
      alert("Gabim: " + (err.response?.data || "Serveri nuk përgjigjet"));
    }
  };

  return (
    <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px', width: '300px', margin: '20px auto' }}>
      <h2>Login</h2>
      <form onSubmit={handleSubmit}>
        <input type="text" placeholder="Username" onChange={(e) => setUsername(e.target.value)} style={{ display: 'block', marginBottom: '10px', width: '100%' }} />
        <input type="password" placeholder="Password" onChange={(e) => setPassword(e.target.value)} style={{ display: 'block', marginBottom: '10px', width: '100%' }} />
        <button type="submit" style={{ width: '100%', padding: '10px', backgroundColor: '#007bff', color: 'white', border: 'none', cursor: 'pointer' }}>Hyr</button>
      </form>
    </div>
  );
}

export default Login;