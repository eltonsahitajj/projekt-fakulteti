import { useEffect, useState } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import Auth from './Auth';

const socket = io("http://localhost:5005", { transports: ["websocket", "polling"] });

function App() {
  // --- AUTH STATES ---
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [role, setRole] = useState(localStorage.getItem("role"));
  const [username, setUsername] = useState(localStorage.getItem("username"));
  const [activeTab, setActiveTab] = useState('shop');
  
  // --- DATA STATES ---
  const [products, setProducts] = useState([]);
  const [logs, setLogs] = useState([]);
  const [orders, setOrders] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [cart, setCart] = useState([]);
  
  // --- FILTER & SEARCH STATES ---
  const [categoryFilter, setCategoryFilter] = useState('Gjitha');
  const [searchTerm, setSearchTerm] = useState('');

  // --- ADMIN FORM STATES ---
  const [newProduct, setNewProduct] = useState({ name: '', price: '', stock: '', category: 'Tech', image: '' });
  const [newSupplier, setNewSupplier] = useState({ name: '', contact: '' });
  const [newOrder, setNewOrder] = useState({ product_id: '', quantity: 1 });

  // --- UPDATE STATE (SHTIMI I RI) ---
  const [editItem, setEditItem] = useState(null);

  // --- PAYMENT STATES ---
  const [showPayment, setShowPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('cash');

  // --- EFFECTS ---
  useEffect(() => {
    if (token) {
      fetchData();
      socket.on("receive_notification", (data) => {
        setNotifications(prev => [data.message, ...prev]);
        setTimeout(() => setNotifications(prev => prev.slice(0, -1)), 5000);
      });
    }
    return () => socket.off("receive_notification");
  }, [token]);

  const fetchData = async () => {
    const api = "http://localhost:5005/api";
    try {
      const [p, l, o, s] = await Promise.all([
        axios.get(`${api}/products`),
        axios.get(`${api}/logs`),
        axios.get(`${api}/orders`),
        axios.get(`${api}/suppliers`)
      ]);
      setProducts(p.data); 
      setLogs(l.data); 
      setOrders(o.data); 
      setSuppliers(s.data);
    } catch (e) { 
      console.error("Gabim në ngarkimin e të dhënave"); 
    }
  };

  // --- HANDLERS ---
  const addToCart = (product) => {
    setCart(prev => [...prev, product]);
    setNotifications(prev => [`${product.name} u shtua në shportë!`, ...prev]);
  };

  const handleCheckoutClick = () => {
    if (cart.length === 0) return alert("Shporta është bosh!");
    setShowPayment(true);
  };

  const processFinalOrder = async () => {
    try {
      for (const item of cart) {
        await axios.post("http://localhost:5005/api/orders", { product_id: item.id, quantity: 1 });
      }
      setCart([]);
      setShowPayment(false);
      setActiveTab('shop');
      alert(paymentMethod === 'cash' ? "Porosia u krye! Paguani kur të vijë korrieri." : "Pagesa me kartë u krye me sukses!");
      fetchData();
    } catch (e) { alert("Dështoi procesimi"); }
  };

  const handleAddProduct = async () => {
    if(!newProduct.name || !newProduct.price) return alert("Plotëso emrin dhe çmimin!");
    try {
      await axios.post("http://localhost:5005/api/products", newProduct);
      setNewProduct({ name: '', price: '', stock: '', category: 'Tech', image: '' });
      fetchData();
    } catch (e) { alert("Gabim gjatë shtimit"); }
  };

  const handleAddSupplier = async () => {
    if(!newSupplier.name || !newSupplier.contact) return alert("Plotëso emrin dhe kontaktin!");
    try {
      await axios.post("http://localhost:5005/api/suppliers", newSupplier);
      setNewSupplier({ name: '', contact: '' });
      fetchData();
    } catch (e) { alert("Gabim gjatë shtimit të furnitorit"); }
  };

  const handleAdminAddOrder = async () => {
    if(!newOrder.product_id) return alert("Zgjidh ID e produktit!");
    try {
      await axios.post("http://localhost:5005/api/orders", { ...newOrder, user_id: 1 });
      setNewOrder({ product_id: '', quantity: 1 });
      fetchData();
    } catch (e) { alert("Gabim gjatë krijimit të porosisë"); }
  };

  const handleDelete = async (type, item) => {
    if(window.confirm("A jeni i sigurt që dëshironi ta fshini?")) {
      try {
        const targetId = type === 'logs' ? item._id : item.id;
        await axios.delete(`http://localhost:5005/api/${type}/${targetId}`);
        fetchData();
      } catch (e) { alert("Gabim gjatë fshirjes"); }
    }
  };

  // FUNKSIONI I RI PER UPDATE
  const handleUpdate = async () => {
    try {
      const type = activeTab;
      const targetId = editItem.id;
      await axios.put(`http://localhost:5005/api/${type}/${targetId}`, editItem);
      setEditItem(null);
      fetchData();
      alert("Përditësimi u krye me sukses!");
    } catch (e) { alert("Gabim gjatë përditësimit!"); }
  };

  if (!token) return <Auth setToken={setToken} setRole={setRole} setUsername={setUsername} />;

  const filteredProducts = products.filter(p => {
    const matchesCategory = categoryFilter === 'Gjitha' || p.category === categoryFilter;
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const generatePDFReport = () => {
    const reportWindow = window.open('', '_blank');
    const totalValue = products.reduce((a, b) => a + (b.price * (b.stock || 0)), 0);
    const totalSales = orders.length;

    reportWindow.document.write(`
        <html>
            <head>
                <title>TECHSTORE - Raporti Gjeneral</title>
                <style>
                    body { font-family: sans-serif; padding: 40px; color: #333; }
                    h1 { color: #e94560; border-bottom: 2px solid #eee; padding-bottom: 10px; }
                    .stats { display: flex; gap: 20px; margin: 30px 0; }
                    .stat-box { border: 1px solid #ddd; padding: 20px; flex: 1; border-radius: 8px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                    th, td { border: 1px solid #eee; padding: 12px; text-align: left; }
                    th { background: #f9f9f9; }
                    .footer { margin-top: 50px; font-size: 12px; color: #888; }
                </style>
            </head>
            <body>
                <h1>Raporti i Biznesit - TECHSTORE</h1>
                <p>Data e gjenerimit: ${new Date().toLocaleString()}</p>
                
                <div class="stats">
                    <div class="stat-box"><h3>Vlera e Inventarit</h3><p>$${totalValue.toFixed(2)}</p></div>
                    <div class="stat-box"><h3>Gjithsej Porosi</h3><p>${totalSales}</p></div>
                    <div class="stat-box"><h3>Gjithsej Produkte</h3><p>${products.length}</p></div>
                </div>

                <h3>Lista e Produkteve (Stoku)</h3>
                <table>
                    <thead>
                        <tr><th>Produkti</th><th>Kategoria</th><th>Çmimi</th><th>Stoku</th></tr>
                    </thead>
                    <tbody>
                        ${products.map(p => `
                            <tr>
                                td>${p.name}</td>
                                <td>${p.category}</td>
                                <td>$${p.price}</td>
                                <td>${p.stock || 0} copë</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>

                <div class="footer">
                    <p>Ky raport u gjenerua automatikisht nga sistemi TECHSTORE V2.5.</p>
                </div>
                <script>window.print();</script>
            </body>
        </html>
    `);
    reportWindow.document.close();
};

  return (
    <div style={containerStyle}>
      {/* --- SIDEBAR --- */}
      <nav style={sidebarStyle}>
        <div style={{ padding: '30px 20px' }}>
          <h2 style={{ color: '#e94560', margin: 0 }}>TECHSTORE</h2>
          <span style={{ fontSize: '10px', color: '#555' }}>V2.5 PREMIUM (SQL & NOSQL)</span>
        </div>
        
        <div style={menuContainer}>
          <button onClick={() => setActiveTab('shop')} style={activeTab === 'shop' ? activeSideBtn : sideBtn}>🏠 Dyqani</button>
          <button onClick={() => setActiveTab('cart')} style={activeTab === 'cart' ? activeSideBtn : sideBtn}>🛒 Shporta ({cart.length})</button>
          <button onClick={() => setActiveTab('profile')} style={activeTab === 'profile' ? activeSideBtn : sideBtn}>👤 Profili</button>
          <button onClick={() => setActiveTab('about')} style={activeTab === 'about' ? activeSideBtn : sideBtn}>ℹ️ Rreth Nesh</button>
          <button onClick={() => setActiveTab('contact')} style={activeTab === 'contact' ? activeSideBtn : sideBtn}>📞 Kontakt</button>
          <button onClick={generatePDFReport} style={{...sideBtn, color: '#f1c40f', border: '1px dashed #f1c40f', marginTop: '10px'}}>📊 Gjenero Raportin (PDF)</button>
          
          {role === 'admin' && (
            <>
              <div style={labelStyle}>ADMIN PANEL</div>
              <button onClick={() => setActiveTab('products')} style={activeTab === 'products' ? activeSideBtn : sideBtn}>📦 Produktet</button>
              <button onClick={() => setActiveTab('orders')} style={activeTab === 'orders' ? activeSideBtn : sideBtn}>📝 Porositë</button>
              <button onClick={() => setActiveTab('suppliers')} style={activeTab === 'suppliers' ? activeSideBtn : sideBtn}>🚛 Furnitorët</button>
              <button onClick={() => setActiveTab('logs')} style={activeTab === 'logs' ? activeSideBtn : sideBtn}>📜 Logjet</button>
            </>
          )}
        </div>
        <button onClick={() => { localStorage.clear(); window.location.reload(); }} style={logoutBtn}>🚪 Dil</button>
      </nav>

      {/* --- MAIN CONTENT --- */}
      <div style={mainView}>
        <header style={headerStyle}>
          <div style={{ flex: 1 }}>
            {activeTab === 'shop' ? (
              <input 
                type="text" 
                placeholder="Kërko produkte..." 
                style={searchBarStyles} 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            ) : <h1>{activeTab.toUpperCase()}</h1>}
          </div>
          <div style={userCard}>
              <div style={avatar}>{username[0].toUpperCase()}</div>
              <div style={{fontWeight: 'bold'}}>{username} <br/><span style={{color: '#e94560', fontSize: '11px'}}>{role}</span></div>
          </div>
        </header>

        {/* --- SHOP VIEW --- */}
        {activeTab === 'shop' && (
          <div style={{ display: 'flex', gap: '30px' }}>
            <div style={filterSidebar}>
              <h4 style={{marginTop: 0, color: '#e94560'}}>Kategoritë</h4>
              {['Gjitha', 'Laptops', 'Phones', 'Accessories', 'Gaming'].map(cat => (
                <label key={cat} style={filterLabel}>
                  <input 
                    type="radio" 
                    name="cat" 
                    checked={categoryFilter === cat} 
                    onChange={() => setCategoryFilter(cat)} 
                  /> {cat}
                </label>
              ))}
            </div>

            <div style={productGrid}>
              {filteredProducts.map(p => (
                <div key={p.id} style={productCard}>
                  <div style={{ ...imgBox, backgroundImage: `url(${p.image || 'https://via.placeholder.com/300?text=No+Image'})` }}>
                      <div style={categoryBadge}>{p.category}</div>
                  </div>
                  <div style={{ padding: '15px' }}>
                    <h3 style={{ margin: '0 0 10px 0', fontSize: '16px' }}>{p.name}</h3>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={priceTag}>${p.price}</span>
                      <button style={buyBtn} onClick={() => addToCart(p)}>Shto</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* --- CART VIEW --- */}
        {activeTab === 'cart' && (
          <div style={glassPanel}>
            <h2>Shporta Juaj</h2>
            {cart.length === 0 ? <p>Shporta është bosh.</p> : (
              <>
                {cart.map((item, i) => (
                  <div key={i} style={cartItem}>
                    <span>{item.name}</span>
                    <b>${item.price}</b>
                  </div>
                ))}
                <div style={{textAlign: 'right', marginTop: '20px'}}>
                  <h3>Total: ${cart.reduce((a, b) => a + b.price, 0).toFixed(2)}</h3>
                  <button style={addMainBtn} onClick={handleCheckoutClick}>Vazhdo te Pagesa</button>
                </div>
              </>
            )}
          </div>
        )}

        {/* --- PROFILE VIEW --- */}
        {activeTab === 'profile' && (
            <div style={glassPanel}>
              <h2>Mirësevini, {username}</h2>
              <p>Roli: <span style={{color: '#e94560'}}>{role}</span></p>
              <hr style={{borderColor: '#333', margin: '20px 0'}}/>
              <h4>Statistikat</h4>
              <div style={{display: 'flex', gap: '20px'}}>
                  <div style={statBox}>Porosi: {orders.length}</div>
                  <div style={statBox}>Shporta: {cart.length} artikuj</div>
              </div>
            </div>
        )}

        {/* --- ABOUT VIEW --- */}
        {activeTab === 'about' && (
          <div style={glassPanel}>
            <h2 style={{ color: '#e94560' }}>Rreth TECHSTORE</h2>
            <p style={{ lineHeight: '1.6', color: '#ccc' }}>
              Mirësevini në TECHSTORE, destinacioni juaj i besuar për teknologjinë më të fundit. 
              Ne jemi të apasionuar pas pajisjeve që ndryshojnë mënyrën se si jetojmë dhe punojmë.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '20px' }}>
              <div style={statBox}>
                <h3 style={{ margin: 0 }}>10k+</h3>
                <p style={{ fontSize: '12px', color: '#888' }}>Klientë të Kënaqur</p>
              </div>
              <div style={statBox}>
                <h3 style={{ margin: 0 }}>24/7</h3>
                <p style={{ fontSize: '12px', color: '#888' }}>Mbështetje Teknike</p>
              </div>
            </div>
          </div>
        )}

        {/* --- CONTACT VIEW --- */}
        {activeTab === 'contact' && (
          <div style={glassPanel}>
            <h2 style={{ color: '#e94560' }}>Na Kontaktoni</h2>
            <p style={{ color: '#aaa', marginBottom: '20px' }}>Keni një pyetje? Na shkruani dhe do t'ju përgjigjemi sa më shpejt.</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <input style={smallInput} placeholder="Subjekti" />
              <textarea 
                style={{ ...smallInput, height: '120px', resize: 'none', fontFamily: 'inherit' }} 
                placeholder="Mesazhi juaj këtu..."
              ></textarea>
              <button style={addMainBtn} onClick={() => alert("Mesazhi u dërgua!")}>Dërgo Mesazhin</button>
            </div>
            <div style={{ marginTop: '30px', borderTop: '1px solid #333', paddingTop: '20px' }}>
              <p>📍 Adresa: Rruga e Teknologjisë, nr. 10, Prishtinë</p>
              <p>📧 Email: support@techstore.com</p>
            </div>
          </div>
        )}

        {/* --- ADMIN TABLES --- */}
        {(activeTab === 'products' || activeTab === 'orders' || activeTab === 'suppliers' || activeTab === 'logs') && (
            <div style={glassPanel}>
              {role === 'admin' && (
                <div style={adminForm}>
                  {activeTab === 'products' && (
                    <>
                      <input style={smallInput} placeholder="Emri" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} />
                      <input style={smallInput} type="number" placeholder="Çmimi" value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} />
                      <input style={smallInput} placeholder="Kategoria" value={newProduct.category} onChange={e => setNewProduct({...newProduct, category: e.target.value})} />
                      <input style={smallInput} placeholder="URL Imazhi" value={newProduct.image} onChange={e => setNewProduct({...newProduct, image: e.target.value})} />
                      <button style={addMainBtn} onClick={handleAddProduct}>+ Shto Produkt</button>
                    </>
                  )}
                  {activeTab === 'suppliers' && (
                    <>
                      <input style={smallInput} placeholder="Emri Furnitorit" value={newSupplier.name} onChange={e => setNewSupplier({...newSupplier, name: e.target.value})} />
                      <input style={smallInput} placeholder="Kontakt (Email/Tel)" value={newSupplier.contact} onChange={e => setNewSupplier({...newSupplier, contact: e.target.value})} />
                      <button style={addMainBtn} onClick={handleAddSupplier}>+ Shto Furnitor</button>
                    </>
                  )}
                  {activeTab === 'orders' && (
                    <>
                      <input style={smallInput} type="number" placeholder="ID e Produktit" value={newOrder.product_id} onChange={e => setNewOrder({...newOrder, product_id: e.target.value})} />
                      <input style={smallInput} type="number" placeholder="Sasia" value={newOrder.quantity} onChange={e => setNewOrder({...newOrder, quantity: e.target.value})} />
                      <button style={addMainBtn} onClick={handleAdminAddOrder}>+ Krijo Porosi</button>
                    </>
                  )}
                </div>
              )}

              <table style={tableStyle}>
                <thead>
                  <tr>
                    <th style={thStyle}>ID</th>
                    <th style={thStyle}>{activeTab === 'logs' ? 'VEPRIMI / LOG' : 'EMRI / PRODUKTI'}</th>
                    <th style={thStyle}>{activeTab === 'logs' ? 'KOHA / DETAJE' : 'ÇMIMI / KONTAKT'}</th>
                    <th style={thStyle}>VEPRIMI</th>
                  </tr>
                </thead>
                <tbody>
                  {(activeTab === 'products' ? products : activeTab === 'orders' ? orders : activeTab === 'suppliers' ? suppliers : logs).map((item, i) => (
                    <tr key={i} style={trStyle}>
                      <td style={tdStyle}>#{item.id || (item._id ? item._id.slice(-4) : i + 1)}</td>
                      <td style={tdStyle}>
                        {activeTab === 'logs' ? (item.action || "Action") : (item.name || `Porosia #${item.id}`)}
                      </td>
                      <td style={tdStyle}>
                        {activeTab === 'logs' ? (item.details || item.time) : (item.price ? `$${item.price}` : (item.contact || item.order_date || 'N/A'))}
                      </td>
                      <td style={tdStyle}>
                        {role === 'admin' && (
                          <div style={{display: 'flex', gap: '10px'}}>
                            {activeTab !== 'logs' && (
                               <button style={{color: '#3498db', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px'}} onClick={() => setEditItem(item)}>Edito</button>
                            )}
                            <button style={delBtn} onClick={() => handleDelete(activeTab, item)}>Fshij</button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
        )}

        {/* --- MODAL I PAGESAVE --- */}
        {showPayment && (
          <div style={modalOverlay}>
            <div style={modalContent}>
              <h2 style={{marginTop: 0, color: '#e94560'}}>Metoda e Pagesës</h2>
              <p style={{color: '#aaa', marginBottom: '20px'}}>Total për të paguar: <b>${cart.reduce((a, b) => a + b.price, 0).toFixed(2)}</b></p>
              
              <div style={{display: 'flex', gap: '10px', marginBottom: '20px'}}>
                <button style={paymentMethod === 'cash' ? activePayBtn : payBtn} onClick={() => setPaymentMethod('cash')}>💵 Cash</button>
                <button style={paymentMethod === 'card' ? activePayBtn : payBtn} onClick={() => setPaymentMethod('card')}>💳 Kartë</button>
              </div>

              {paymentMethod === 'card' && (
                <div style={{display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px'}}>
                  <input style={smallInput} placeholder="Numri i Kartës" maxLength="16" />
                  <div style={{display: 'flex', gap: '10px'}}>
                    <input style={smallInput} placeholder="MM/YY" maxLength="5" />
                    <input style={smallInput} placeholder="CVV" maxLength="3" />
                  </div>
                </div>
              )}

              <div style={{display: 'flex', gap: '10px'}}>
                <button style={{...addMainBtn, flex: 2}} onClick={processFinalOrder}>Konfirmo Pagesën</button>
                <button style={{...delBtn, background: '#222', padding: '10px', borderRadius: '8px', flex: 1}} onClick={() => setShowPayment(false)}>Mbyll</button>
              </div>
            </div>
          </div>
        )}

        {/* --- MODAL I UPDATE (SHTIMI I RI) --- */}
        {editItem && (
          <div style={modalOverlay}>
            <div style={modalContent}>
              <h2 style={{marginTop: 0, color: '#3498db'}}>Edito Shënimin</h2>
              <div style={{display: 'flex', flexDirection: 'column', gap: '15px'}}>
                {activeTab === 'products' && (
                  <>
                    <input style={smallInput} placeholder="Emri" value={editItem.name} onChange={e => setEditItem({...editItem, name: e.target.value})} />
                    <input style={smallInput} type="number" placeholder="Çmimi" value={editItem.price} onChange={e => setEditItem({...editItem, price: e.target.value})} />
                    <input style={smallInput} placeholder="Kategoria" value={editItem.category} onChange={e => setEditItem({...editItem, category: e.target.value})} />
                  </>
                )}
                {activeTab === 'suppliers' && (
                  <>
                    <input style={smallInput} placeholder="Emri" value={editItem.name} onChange={e => setEditItem({...editItem, name: e.target.value})} />
                    <input style={smallInput} placeholder="Kontakt" value={editItem.contact} onChange={e => setEditItem({...editItem, contact: e.target.value})} />
                  </>
                )}
                {activeTab === 'orders' && (
                   <input style={smallInput} type="number" placeholder="Sasia" value={editItem.quantity} onChange={e => setEditItem({...editItem, quantity: e.target.value})} />
                )}
                <div style={{display: 'flex', gap: '10px', marginTop: '10px'}}>
                  <button style={{...addMainBtn, background: '#3498db', flex: 2}} onClick={handleUpdate}>Ruaj</button>
                  <button style={{...delBtn, background: '#222', padding: '10px', borderRadius: '8px', flex: 1}} onClick={() => setEditItem(null)}>Anulo</button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div style={notificationArea}>
        {notifications.map((n, idx) => <div key={idx} style={toast}>🔔 {n}</div>)}
      </div>
    </div>
  );
}

// --- STYLES (PAPREKUR) ---
const containerStyle = { display: 'flex', width: '100vw', height: '100vh', background: '#000', color: '#fff', fontFamily: 'Segoe UI', overflow: 'hidden' };
const sidebarStyle = { width: '260px', background: '#0a0a0a', borderRight: '1px solid #222', display: 'flex', flexDirection: 'column' };
const menuContainer = { padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 };
const sideBtn = { padding: '12px 15px', background: 'none', border: 'none', color: '#aaa', textAlign: 'left', cursor: 'pointer', borderRadius: '10px', fontSize: '14px', transition: '0.3s' };
const activeSideBtn = { ...sideBtn, background: '#e94560', color: '#fff' };
const labelStyle = { fontSize: '11px', color: '#555', marginTop: '20px', fontWeight: 'bold', marginLeft: '10px' };
const logoutBtn = { ...sideBtn, margin: '20px', color: '#ff4d4d', border: '1px solid #ff4d4d' };
const mainView = { flex: 1, padding: '40px', overflowY: 'auto', background: '#050505' };
const headerStyle = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', gap: '20px' };
const searchBarStyles = { flex: 1, maxWidth: '500px', padding: '12px 20px', background: '#111', border: '1px solid #333', borderRadius: '12px', color: '#fff', outline: 'none' };
const userCard = { display: 'flex', alignItems: 'center', gap: '12px', background: '#111', padding: '8px 15px', borderRadius: '12px', border: '1px solid #222' };
const avatar = { width: '35px', height: '35px', background: '#e94560', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' };
const productGrid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '20px', flex: 1 };
const productCard = { background: '#111', borderRadius: '15px', border: '1px solid #222', overflow: 'hidden', transition: '0.3s' };
const imgBox = { height: '160px', backgroundSize: 'cover', backgroundPosition: 'center', position: 'relative' };
const categoryBadge = { position: 'absolute', top: '10px', left: '10px', background: '#e94560', padding: '3px 8px', borderRadius: '5px', fontSize: '10px', fontWeight: 'bold' };
const priceTag = { fontSize: '18px', fontWeight: 'bold', color: '#e94560' };
const buyBtn = { background: '#fff', color: '#000', border: 'none', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '12px' };
const glassPanel = { background: '#111', padding: '30px', borderRadius: '20px', border: '1px solid #222' };
const cartItem = { display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderBottom: '1px solid #333' };
const tableStyle = { width: '100%', borderCollapse: 'collapse' };
const thStyle = { textAlign: 'left', color: '#777', padding: '12px', fontSize: '13px' };
const trStyle = { borderBottom: '1px solid #222' };
const tdStyle = { padding: '12px', fontSize: '14px' };
const delBtn = { color: '#ff4d4d', background: 'none', border: 'none', cursor: 'pointer', fontSize: '13px' };
const addMainBtn = { background: '#27ae60', color: '#fff', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' };
const smallInput = { background: '#1a1a1a', border: '1px solid #333', color: '#fff', padding: '10px', borderRadius: '8px', flex: 1, marginBottom: '5px' };
const adminForm = { display: 'flex', gap: '10px', marginBottom: '25px', flexWrap: 'wrap' };
const filterSidebar = { width: '180px', display: 'flex', flexDirection: 'column', gap: '10px' };
const filterLabel = { display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', cursor: 'pointer', color: '#ccc' };
const statBox = { background: '#1a1a1a', padding: '15px 25px', borderRadius: '12px', border: '1px solid #333' };
const notificationArea = { position: 'fixed', bottom: '20px', right: '20px', display: 'flex', flexDirection: 'column', gap: '10px', zIndex: 1000 };
const toast = { background: '#27ae60', padding: '12px 20px', borderRadius: '10px', boxShadow: '0 5px 15px rgba(0,0,0,0.3)' };
const modalOverlay = { position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 3000 };
const modalContent = { background: '#111', padding: '30px', borderRadius: '20px', width: '400px', border: '1px solid #333', boxShadow: '0 10px 40px rgba(0,0,0,0.5)' };
const payBtn = { flex: 1, padding: '15px', background: '#1a1a1a', border: '1px solid #333', color: '#fff', borderRadius: '10px', cursor: 'pointer', transition: '0.2s' };
const activePayBtn = { ...payBtn, borderColor: '#e94560', background: 'rgba(233, 69, 96, 0.1)', color: '#fff' };

export default App;