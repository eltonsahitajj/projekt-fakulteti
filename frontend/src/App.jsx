import { useEffect, useState } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import Login from './Login';

const socket = io.connect("http://localhost:5000");

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [notifications, setNotifications] = useState([]);
  const [logs, setLogs] = useState([]);
  const [products, setProducts] = useState([]);
  const [newProduct, setNewProduct] = useState({ name: '', price: '', stock: '', category: 'Tech' });
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(null);

  useEffect(() => {
    if (token) {
      fetchLogs();
      fetchProducts();
      socket.on("receive_notification", (data) => {
        setNotifications((prev) => [data.message, ...prev]);
      });
    }
    return () => socket.off("receive_notification");
  }, [token]);

  const fetchLogs = async () => {
    const res = await axios.get("http://localhost:5000/api/logs");
    setLogs(res.data);
  };

  const fetchProducts = async () => {
    const res = await axios.get("http://localhost:5000/api/products");
    setProducts(res.data);
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    await axios.post("http://localhost:5000/api/products", newProduct);
    setNewProduct({ name: '', price: '', stock: '', category: 'Tech' });
    fetchProducts();
    socket.emit("send_notification", { message: `U shtua produkti i ri: ${newProduct.name}` });
  };

  const handleDeleteProduct = async (id) => {
    await axios.delete(`http://localhost:5000/api/products/${id}`);
    fetchProducts();
  };

  const handleSearch = async (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (val.length > 1) {
      const res = await axios.get(`http://localhost:5000/api/search?query=${val}`);
      setSearchResults(res.data);
    } else {
      setSearchResults(null);
    }
  };

  if (!token) return <Login setToken={setToken} />;

  return (
    <div style={{ padding: '30px', fontFamily: 'sans-serif', backgroundColor: '#f0f2f5', minHeight: '100vh' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', padding: '20px', background: '#222', color: '#fff', borderRadius: '10px' }}>
        <h2>Tech Store Admin Panel</h2>
        <button onClick={() => { localStorage.removeItem("token"); setToken(null); }} style={{ cursor: 'pointer', background: 'red', color: 'white', border: 'none', padding: '10px' }}>Logout</button>
      </header>

      {/* SEARCH SECTION */}
      <div style={{ margin: '20px 0', padding: '20px', background: '#fff', borderRadius: '10px' }}>
        <input type="text" placeholder="Kërko në 5 entitete..." onChange={handleSearch} style={{ width: '100%', padding: '10px' }} />
        {searchResults && <div style={{ marginTop: '10px', fontSize: '12px', color: '#666' }}>Rezultatet: {searchResults.products?.map(p => p.name).join(", ")}</div>}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
        
        {/* PRODUCT MANAGEMENT (CRUD) */}
        <section style={{ background: '#fff', padding: '20px', borderRadius: '10px' }}>
          <h3>📦 Menaxhimi i Produkteve (SQL CRUD)</h3>
          <form onSubmit={handleAddProduct} style={{ marginBottom: '20px', display: 'flex', gap: '10px' }}>
            <input type="text" placeholder="Emri" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} required />
            <input type="number" placeholder="Çmimi" value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} required />
            <input type="number" placeholder="Stoku" value={newProduct.stock} onChange={e => setNewProduct({...newProduct, stock: e.target.value})} required />
            <button type="submit" style={{ background: 'green', color: 'white', padding: '5px 15px' }}>Shto</button>
          </form>

          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#eee' }}>
                <th style={{ padding: '10px' }}>Produkti</th>
                <th>Çmimi</th>
                <th>Stoku</th>
                <th>Veprime</th>
              </tr>
            </thead>
            <tbody>
              {products.map(p => (
                <tr key={p.id} style={{ borderBottom: '1px solid #ddd', textAlign: 'center' }}>
                  <td style={{ padding: '10px' }}>{p.name}</td>
                  <td>${p.price}</td>
                  <td>{p.stock}</td>
                  <td><button onClick={() => handleDeleteProduct(p.id)} style={{ color: 'red', border: 'none', background: 'none', cursor: 'pointer' }}>Fshij</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* LOGS & NOTIFICATIONS */}
        <aside>
          <div style={{ background: '#fff', padding: '20px', borderRadius: '10px', marginBottom: '20px' }}>
            <h4>🔔 Njoftimet (Real-time)</h4>
            <div style={{ maxHeight: '150px', overflowY: 'auto' }}>
              {notifications.map((n, i) => <div key={i} style={{ fontSize: '12px', borderBottom: '1px dotted #ccc' }}>{n}</div>)}
            </div>
          </div>
          <div style={{ background: '#fff', padding: '20px', borderRadius: '10px' }}>
            <h4>📜 Log-et e Sistemit (NoSQL)</h4>
            <div style={{ maxHeight: '200px', overflowY: 'auto' }}>
              {logs.map(l => <div key={l._id} style={{ fontSize: '11px', marginBottom: '5px' }}><strong>{l.action}</strong>: {l.details}</div>)}
            </div>
          </div>
        </aside>

      </div>

      <div style={{ marginTop: '20px', textAlign: 'center' }}>
        <a href="http://localhost:5000/api/export" download><button style={{ padding: '10px 20px', background: '#007bff', color: 'white', borderRadius: '5px' }}>Eksporto të dhënat (JSON)</button></a>
      </div>
    </div>
  );
}

export default App;