const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http'); 
const { Server } = require('socket.io'); 
require('dotenv').config();

// Models
const Message = require('./models/Message'); 
const User = require('./models/User'); // Import User for verification

const app = express();

app.use(cors({ origin: "*", methods: ["GET", "POST", "PUT", "DELETE"], credentials: false }));
app.use(express.json());

mongoose.connect(process.env.MONGO_URL)
  .then(() => console.log("DB Connection Successful!"))
  .catch((err) => console.error("DB Connection Error:", err));

const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');

// --- NEW ROUTE: Get All Users (For Suggestions) ---
app.get('/api/users/all', async (req, res) => {
  try {
    // Return only usernames, limited to 10 for the "Suggestion" list
    const users = await User.find({}, 'username').limit(10); 
    res.status(200).json(users);
  } catch (err) { res.status(500).json(err); }
});

// --- NEW ROUTE: Verify User Exists ---
app.post('/api/users/verify', async (req, res) => {
  try {
    const user = await User.findOne({ username: req.body.username });
    if (user) res.status(200).json({ exists: true });
    else res.status(404).json({ exists: false });
  } catch (err) { res.status(500).json(err); }
});

app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);

// SOCKET SETUP
const server = http.createServer(app); 
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
  allowEIO3: true 
});

io.on("connection", (socket) => {
  console.log(`User Connected: ${socket.id}`);

  // A. JOIN ROOM (Load History)
  socket.on("join_room", async (room) => {
    socket.join(room); 
    console.log(`User ${socket.id} joined ${room}`);

    // FETCH HISTORY FROM DB
    try {
      const history = await Message.find({ room: room }).sort({ createdAt: 1 });
      socket.emit("load_history", history);
    } catch (err) {
      console.log("Error loading history");
    }
  });

  // B. LAN JOIN
  socket.on("join_lan", () => {
    const lanRoom = "LAN_HOME_PARTY";
    socket.join(lanRoom);
    socket.emit("lan_joined", lanRoom);
  });

  // C. SEND MESSAGE (And Save to DB)
  socket.on("send_message", async (data) => {
    // 1. Send to live users
    socket.to(data.room).emit("receive_message", data);

    // 2. Save to Database (Only if it's a DM or important room)
    if (data.room.startsWith("DM_")) {
      try {
        const newMsg = new Message(data);
        await newMsg.save();
      } catch (err) {
        console.log("Error saving message:", err);
      }
    }
  });

  socket.on("disconnect", () => {
    console.log("User Disconnected", socket.id);
  });
});

x// 5. Start Server
// Use the port Render assigns OR 5001 if on Localhost
const PORT = process.env.PORT || 5001; 

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});