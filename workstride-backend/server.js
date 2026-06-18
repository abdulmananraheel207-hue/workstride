import express from 'express';
import cors from 'cors';
import path from 'path'; // ADD THIS IMPORT
import config from './config.js';
import dashboardRoutes from './src/routes/dashboardRoutes.js';
import authRoutes from './src/routes/authRoutes.js';
import userRoutes from './src/routes/userRoutes.js';
import taskRoutes from './src/routes/taskRoutes.js';
import hierarchyRoutes from './src/routes/hierarchyRoutes.js';
import notesRoutes from './src/routes/notesRoutes.js';
import notificationRoutes from './src/routes/notificationRoutes.js';
import chatRoutes from './src/routes/chatRoutes.js';
import uploadRoutes from './src/routes/uploadRoutes.js';
import announcementRoutes from './src/routes/announcements.js';
import { fileURLToPath } from 'url';
import projectRoutes from './src/routes/projectRoutes.js';
import delegationRoutes from './src/routes/delegationRoutes.js';


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// CORS MUST BE FIRST
app.use(cors({
    origin: true,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));



// Other middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve static files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


// Routes
app.use('/api/upload', uploadRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/hierarchy', hierarchyRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/delegation', delegationRoutes);

// health
app.get('/health', (req, res) => res.json({ status: 'ok', ts: new Date() }));

// global error handler
app.use((err, req, res, next) => {
    console.error('Global error:', err);
    res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

app.listen(config.PORT, async () => {
    console.log(`🚀 Server running on port ${config.PORT}`);
    console.log(`📍 Env: ${config.NODE_ENV}`);
});