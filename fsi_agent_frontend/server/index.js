require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const { connect } = require('./services/mongo');
const { initChangeStream } = require('./services/socket');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/claims', require('./routes/claims'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/fraud', require('./routes/fraud'));
app.use('/api/compliance', require('./routes/compliance'));
app.use('/api/decisions', require('./routes/decisions'));
app.use('/api/portal', require('./routes/portal'));

app.get('/health', (req, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

io.on('connection', socket => {
  console.log('[WS] Client connected:', socket.id);
  socket.on('disconnect', () => console.log('[WS] Client disconnected:', socket.id));
});

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`[Server] Listening on http://localhost:${PORT}`);
});

connect().then(() => {
  try {
    initChangeStream(io);
  } catch (e) {
    console.warn('[WS] Change stream not available (replica set required):', e.message);
  }
  console.log('[Server] MongoDB ready');
}).catch(err => {
  console.error('[Server] MongoDB connection failed:', err.message);
  console.warn('[Server] Running without DB — update MONGODB_URI in .env');
});
