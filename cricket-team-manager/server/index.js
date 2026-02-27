const dotenv = require('dotenv');
dotenv.config(); // ⚠️ MUST be first

const http = require('http');
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const connectDB = require('./config/db');
const app = require('./app');
const Message = require('./models/Message');
const User = require('./models/User');

/* ─── HTTP Server ────────────────────────────────── */
const httpServer = http.createServer(app);

/* ─── Socket.io ──────────────────────────────────── */
const socketOrigins = [
    'http://localhost:5173',
    'http://localhost:5174',
    'http://localhost:5175',
    'http://localhost:3000',    'http://13.236.167.92',
    'https://13.236.167.92',    ...(process.env.ALLOWED_ORIGINS
        ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
        : []),
];

const io = new Server(httpServer, {
    cors: {
        origin: socketOrigins,
        credentials: true,
    },
});

/* ── JWT auth middleware for every socket connection ─ */
io.use(async (socket, next) => {
    try {
        const token =
            socket.handshake.auth?.token ||
            socket.handshake.headers?.authorization?.split(' ')[1];

        if (!token) return next(new Error('No token'));

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.id).select('-password').lean();
        if (!user) return next(new Error('User not found'));

        socket.user = user; // attach to socket
        next();
    } catch {
        next(new Error('Invalid token'));
    }
});

/* ── Connection handler ──────────────────────────── */
io.on('connection', (socket) => {
    const { _id, username, role, team } = socket.user;

    console.log(`🔌 ${username} (${role}) connected`);

    /* --- Join rooms --- */
    socket.on('join_room', (room) => {
        // Basic room access control
        if (room === 'global') {
            socket.join('global');
            console.log(`  ↳ joined global`);
            return;
        }

        // Team room: "team:<teamId>"
        if (room.startsWith('team:')) {
            const roomTeamId = room.split(':')[1];
            const userTeamId = team?.toString() || '';

            // Only own team or admin can join a team room
            if (role === 'admin' || userTeamId === roomTeamId) {
                socket.join(room);
                console.log(`  ↳ joined ${room}`);
            } else {
                socket.emit('error', { message: 'Not your team' });
            }
            return;
        }

        socket.emit('error', { message: 'Unknown room' });
    });

    /* --- Send message --- */
    socket.on('send_message', async ({ room, content }) => {
        try {
            if (!room || !content?.trim()) return;

            // Save to DB
            const msg = await Message.create({
                sender: _id,
                room,
                content: content.trim(),
            });

            // Populate sender for broadcast
            const populated = await Message.findById(msg._id)
                .populate('sender', 'username role')
                .lean();

            // Broadcast to everyone in that room (including sender)
            io.to(room).emit('receive_message', populated);
        } catch (err) {
            console.error('send_message error:', err.message);
            socket.emit('error', { message: 'Failed to send message' });
        }
    });

    /* --- Disconnect --- */
    socket.on('disconnect', () => {
        console.log(`❌ ${username} disconnected`);
    });
});

/* ─── Database + Start ───────────────────────────── */
const PORT = process.env.PORT || 5050;

connectDB().then(() => {
    httpServer.listen(PORT, () => {
        console.log(`🚀 Server + Socket.io running at http://localhost:${PORT}`);
    });
}).catch((err) => {
    console.error('❌ Failed to connect to MongoDB. Server not started.', err.message);
    process.exit(1);
});
