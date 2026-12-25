// Lightweight security headers and in-memory rate limiting (no extra dependencies)

const hits = new Map();

// Prune expired buckets periodically so memory stays bounded
setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
        if (entry.resetAt <= now) hits.delete(key);
    }
}, 5 * 60 * 1000).unref();

exports.securityHeaders = (req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-XSS-Protection', '0');
    res.setHeader('Permissions-Policy', 'camera=(self), geolocation=(self)');
    next();
};

exports.createRateLimiter = ({ windowMs = 15 * 60 * 1000, max = 60, message } = {}) => {
    return (req, res, next) => {
        const ip = req.ip || req.headers['x-forwarded-for']?.split(',')[0]?.trim() || 'unknown';
        const bucketKey = `${ip}:${req.baseUrl || ''}`;
        const now = Date.now();

        let entry = hits.get(bucketKey);
        if (!entry || entry.resetAt <= now) {
            entry = { count: 0, resetAt: now + windowMs };
            hits.set(bucketKey, entry);
        }

        entry.count += 1;

        res.setHeader('X-RateLimit-Limit', String(max));
        res.setHeader('X-RateLimit-Remaining', String(Math.max(0, max - entry.count)));

        if (entry.count > max) {
            return res.status(429).json({
                message: message || 'Too many requests. Please wait a few minutes and try again.',
            });
        }

        next();
    };
};
