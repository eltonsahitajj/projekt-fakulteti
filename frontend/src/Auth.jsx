import { useState } from 'react';
import axios from 'axios';

function Auth({ setToken, setRole, setUsername }) {
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ username: '', password: '' });

  const handleAction = async (e) => {
    e.preventDefault();
    const mode = isLogin ? 'login' : 'register';
    try {
      const res = await axios.post(`http://127.0.0.1:5005/api/${mode}`, form);
      if (isLogin) {
        localStorage.setItem("token", res.data.accessToken);
        localStorage.setItem("role", res.data.role);
        localStorage.setItem("username", res.data.username);
        setRole(res.data.role);
        setUsername(res.data.username);
        setToken(res.data.accessToken);
      } else {
        alert("Llogaria u krijua! Tani mund të hyni.");
        setIsLogin(true);
      }
    } catch (err) {
      alert(err.response?.data || "Dështoi!");
    }
  };

  return (
    <div style={authContainer}>
      <div style={authCard}>
        <h1 style={{ color: '#e94560', marginBottom: '10px' }}>🚀 TECHSTORE</h1>
        <h2 style={{ color: '#fff', marginBottom: '30px' }}>{isLogin ? 'Mirësevini' : 'Krijo Llogari'}</h2>
        
        <form onSubmit={handleAction}>
          <input 
            style={inputStyle} 
            type="text" 
            placeholder="Përdoruesi" 
            onChange={e => setForm({...form, username: e.target.value})} 
            required 
          />
          <input 
            style={inputStyle} 
            type="password" 
            placeholder="Fjalëkalimi" 
            onChange={e => setForm({...form, password: e.target.value})} 
            required 
          />
          <button type="submit" style={btnStyle}>
            {isLogin ? 'Hyr në Sistem' : 'Regjistrohu'}
          </button>
        </form>

        <p onClick={() => setIsLogin(!isLogin)} style={toggleText}>
          {isLogin ? "Nuk keni llogari? Regjistrohu këtu" : "Keni llogari? Hyr këtu"}
        </p>
      </div>
    </div>
  );
}

const authContainer = { height: '100vh', width: '100vw', display: 'flex', justifyContent: 'center', alignItems: 'center', background: '#1a1a2e' };
const authCard = { background: '#16213e', padding: '50px', borderRadius: '20px', width: '450px', textAlign: 'center', boxShadow: '0 10px 30px rgba(0,0,0,0.5)', border: '1px solid #0f3460' };
const inputStyle = { width: '100%', padding: '15px', margin: '12px 0', borderRadius: '10px', border: 'none', background: '#0f3460', color: '#fff', fontSize: '16px' };
const btnStyle = { width: '100%', padding: '15px', background: '#e94560', color: '#fff', border: 'none', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px', marginTop: '10px' };
const toggleText = { color: '#aaa', cursor: 'pointer', marginTop: '25px', fontSize: '14px', textDecoration: 'underline' };

export default Auth;