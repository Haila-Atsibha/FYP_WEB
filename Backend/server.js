process.on('uncaughtException', err => {
    console.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
    console.error(err.name, err.message);
    process.exit(1);
});

require('dotenv').config();
const express = require('express');
const cors = require('cors');

// Import routes
const authRoutes = require('./src/routes/authRoutes');
const adminRoutes = require('./src/routes/adminRoutes');
const providerRoutes = require('./src/routes/providerRoutes');
const serviceRoutes = require('./src/routes/serviceRoutes');
const bookingRoutes = require('./src/routes/bookingRoutes');
const categoriesRoutes = require('./src/routes/categoriesRoutes');
const notificationRoutes = require('./src/routes/notificationRoutes');
const messageRoutes = require('./src/routes/messageRoutes');
const reviewRoutes = require('./src/routes/reviewRoutes');
const availabilityRoutes = require('./src/routes/availabilityRoutes');
const complaintRoutes = require('./src/routes/complaintRoutes');
const paymentRoutes = require('./src/routes/paymentRoutes');
const platformRatingRoutes = require('./src/routes/platformRatingRoutes');
const customerRoutes = require('./src/routes/customerRoutes');

// Import middlewares
const protect = require('./src/middlewares/authMiddleware');
const authorizeRoles = require('./src/middlewares/roleMiddleware');
const globalErrorHandler = require('./src/middlewares/errorMiddleware');
const { securityHeaders, createRateLimiter } = require('./src/middlewares/securityMiddleware');
const AppError = require('./src/utils/AppError');

const app = express();
const PORT = process.env.PORT || 5000;

// Trust proxy headers when hosted behind Render/Vercel
app.set('trust proxy', 1);

// Allowed CORS origins
const defaultOrigins = [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'https://quickservehbm.vercel.app',
];
const envOrigins = (process.env.FRONTEND_URL || '')
    .split(',')
    .map(o => o.trim())
    .filter(Boolean);
const allowedOrigins = new Set([...defaultOrigins, ...envOrigins]);

// Middleware
app.use(securityHeaders);
app.use(cors({
    origin: (origin, callback) => {
        // Allow server-to-server, mobile, curl, and whitelisted browser origins
        if (!origin || allowedOrigins.has(origin) || /^http:\/\/localhost:\d+$/.test(origin)) {
            return callback(null, true);
        }
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
}));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Rate limiter for auth endpoints (login, register, OTP, password reset)
const authLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 40,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

// Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/providers', providerRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/availability', availabilityRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/ratings', platformRatingRoutes);
app.use('/api/customer', customerRoutes);

// Custom protected test routes (from test.rest)
app.get('/api/protected', protect, (req, res) => {
    res.json({ message: "This is a protected route", user: req.user });
});

app.get('/api/admin-only', protect, authorizeRoles('admin'), (req, res) => {
    res.json({ message: "Welcome, Admin!" });
});

app.get('/', (req, res) => {
    res.send('QuickServe Backend API is running...');
});

// Handle unhandled routes
app.use((req, res, next) => {
    next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

// Error handling middleware
app.use(globalErrorHandler);

const server = app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

process.on('unhandledRejection', err => {
    console.error('UNHANDLED REJECTION! 💥 Shutting down...');
    console.error(err.name, err.message);
    server.close(() => {
        process.exit(1);
    });
});
