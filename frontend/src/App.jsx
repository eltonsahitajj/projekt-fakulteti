import { useEffect, useState } from 'react';
import io from 'socket.io-client';
const socket = io.connect("http://localhost:5000");

function App() {
  const [msg, setMsg] = useState("");
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    socket.on("receive_notification", (data) => {
      setNotifications((prev) => [...prev, data.message]);
    });
  }, []);

  const sendNotif = () => {
    socket.emit("send_notification", { message: "Një veprim i ri ndodhi!" });
  };

  return (
    <div style={{ padding: '20px' }}>
      <h1>Projekti Im Fullstack</h1>
      <button onClick={sendNotif}>Dërgo Njoftim (Real-time)</button>
      <ul>
        {notifications.map((n, i) => <li key={i}>{n}</li>)}
      </ul>
      <hr />
      <a href="http://localhost:5000/api/export">Shkarko Raportin (JSON Export)</a>
    </div>
  );
}
export default App;