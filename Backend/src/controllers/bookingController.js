const pool = require('../db');
const { createNotification } = require('./notificationController');

// customers place bookings, providers manage them

// create a booking (customer only)
exports.createBooking = async (req, res) => {
    try {
        const userId = req.user.id; // customer id
        const { service_id, description, scheduled_date, scheduled_time } = req.body;

        if (!service_id) {
            return res.status(400).json({ message: "service_id is required" });
        }

        // fetch service
        const svcRes = await pool.query(
            "SELECT * FROM services WHERE id = $1",
            [service_id]
        );
        if (svcRes.rows.length === 0) {
            return res.status(404).json({ message: "Service not found" });
        }

        const service = svcRes.rows[0];
        const providerId = service.provider_id;
        const totalPrice = service.price;

        // Validate optional preferred date against provider unavailability
        let targetDate = null;
        if (scheduled_date && /^\d{4}-\d{2}-\d{2}$/.test(String(scheduled_date))) {
            targetDate = String(scheduled_date);
            try {
                const unavailCheck = await pool.query(
                    "SELECT 1 FROM provider_unavailability WHERE provider_id = $1 AND date::date = $2::date LIMIT 1",
                    [providerId, targetDate]
                );
                if (unavailCheck.rows.length > 0) {
                    return res.status(409).json({
                        message: "Provider is unavailable on the selected date. Please pick another date.",
                    });
                }
            } catch (e) {
                console.warn("Unavailability check skipped:", e.message);
            }
        }

        const targetTime =
            scheduled_time && /^\d{2}:\d{2}(:\d{2})?$/.test(String(scheduled_time))
                ? String(scheduled_time).length === 5
                    ? `${scheduled_time}:00`
                    : String(scheduled_time)
                : '00:00:00';

        const ins = await pool.query(
            `INSERT INTO bookings
             (service_id, provider_id, customer_id, total_price, status, description, booking_date, scheduled_date, scheduled_time)
             VALUES ($1,$2,$3,$4,'pending',$5, CURRENT_DATE, COALESCE($6::date, CURRENT_DATE), $7) RETURNING *`,
            [service_id, providerId, userId, totalPrice, description || "No description provided", targetDate, targetTime]
        );

        // Get provider's user_id for notification
        const provUserRes = await pool.query("SELECT user_id FROM provider_profiles WHERE id = $1", [providerId]);
        const providerUserId = provUserRes.rows[0].user_id;

        await createNotification(
            providerUserId,
            "New Booking Request",
            `You have a new booking request for "${service.title}"`,
            'booking',
            '/provider/bookings'
        );

        res.status(201).json({
            message: "Booking created",
            booking: ins.rows[0]
        });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// get bookings for customer
exports.getMyBookings = async (req, res) => {
    try {
        const userId = req.user.id;

        const bookings = await pool.query(
            `SELECT b.*, s.title, s.price, u.name as provider_name, u.id as provider_user_id,
                    (SELECT COUNT(*) FROM reviews r WHERE r.booking_id = b.id)::int > 0 as is_reviewed
             FROM bookings b
             JOIN services s ON b.service_id = s.id
             JOIN provider_profiles pp ON b.provider_id = pp.id
             JOIN users u ON pp.user_id = u.id
             WHERE b.customer_id = $1
             ORDER BY b.created_at DESC`,
            [userId]
        );

        res.json(bookings.rows);
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

// get bookings for provider (uses provider profile id)
exports.getProviderBookings = async (req, res) => {
    try {
        const userId = req.user.id;

        const profileRes = await pool.query(
            "SELECT id FROM provider_profiles WHERE user_id = $1",
            [userId]
        );

        if (profileRes.rows.length === 0) {
            console.warn(`DEBUG: No provider profile for user ${userId}`);
            return res.json([]); // Return empty list instead of 404 to avoid dashboard crash
        }

        const providerId = profileRes.rows[0].id;
        const { status } = req.query;

        let query = `
            SELECT b.*, s.title, s.price, u.name AS customer_name, u.email AS customer_email,
                   r.rating AS review_rating, r.comment AS review_comment
            FROM bookings b
            JOIN services s ON b.service_id = s.id
            JOIN users u ON b.customer_id = u.id
            LEFT JOIN reviews r ON r.booking_id = b.id
            WHERE b.provider_id = $1
        `;
        const params = [providerId];

        if (status) {
            query += " AND b.status = $2";
            params.push(status);
        }

        query += " ORDER BY b.created_at DESC";

        const bookings = await pool.query(query, params);

        res.json(bookings.rows);
    } catch (error) {
        console.error("DEBUG: getProviderBookings Error:", error.message, error.stack);
        res.status(500).json({
            message: "Server error in bookings",
            error: error.message,
            stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
        });
    }
};

// update booking status with transition rules
exports.updateBookingStatus = async (req, res) => {
    try {
        const userId = req.user.id;
        const { id } = req.params;
        const { status } = req.body;

        if (!status) {
            return res.status(400).json({ message: "status is required" });
        }

        const bookingRes = await pool.query(
            "SELECT b.*, s.title FROM bookings b JOIN services s ON b.service_id = s.id WHERE b.id = $1",
            [id]
        );
        if (bookingRes.rows.length === 0) {
            return res.status(404).json({ message: "Booking not found" });
        }
        const booking = bookingRes.rows[0];
        const current = booking.status;

        // helper to persist change
        const persist = async newStatus => {
            const upd = await pool.query(
                "UPDATE bookings SET status = $1 WHERE id = $2 RETURNING *",
                [newStatus, id]
            );
            res.json({ message: "Status updated", booking: upd.rows[0] });
        };

        if (req.user.role === 'provider') {
            // provider ownership
            const profileRes = await pool.query(
                "SELECT id FROM provider_profiles WHERE user_id = $1",
                [userId]
            );
            if (profileRes.rows.length === 0) {
                return res.status(404).json({ message: "Provider profile not found" });
            }
            const providerId = profileRes.rows[0].id;
            if (booking.provider_id !== providerId) {
                return res.status(403).json({ message: "Forbidden" });
            }

            // allowable transitions for provider
            if (status === 'accepted') {
                if (current !== 'pending') {
                    return res.status(400).json({ message: "Can only accept pending bookings" });
                }
                await createNotification(
                    booking.customer_id,
                    "Booking Accepted",
                    `Your booking for "${booking.title}" has been accepted.`,
                    'booking',
                    '/customer/bookings'
                );
                return persist('accepted');
            }
            if (status === 'rejected') {
                if (current !== 'pending') {
                    return res.status(400).json({ message: "Can only reject pending bookings" });
                }
                await createNotification(
                    booking.customer_id,
                    "Booking Rejected",
                    `Your booking for "${booking.title}" has been rejected.`,
                    'booking',
                    '/customer/bookings'
                );
                return persist('rejected');
            }
            if (status === 'completed') {
                if (current !== 'accepted') {
                    return res.status(400).json({ message: "Can only complete accepted bookings" });
                }
                
                await pool.query("UPDATE bookings SET provider_completed = true WHERE id = $1", [id]);

                if (booking.customer_completed) {
                    await createNotification(
                        booking.customer_id,
                        "Booking Completed",
                        `Your service for "${booking.title}" has been marked as completed by both parties.`,
                        'booking',
                        '/customer/bookings'
                    );
                    return persist('completed');
                } else {
                    const upd = await pool.query("SELECT * FROM bookings WHERE id = $1", [id]);
                    return res.json({ message: "Status updated (waiting for customer)", booking: upd.rows[0] });
                }
            }

            return res.status(400).json({ message: "Invalid status transition for provider" });
        }

        if (req.user.role === 'customer') {
            if (booking.customer_id !== userId) {
                return res.status(403).json({ message: "Forbidden" });
            }
            if (status === 'completed') {
                if (current !== 'accepted') {
                    return res.status(400).json({ message: "Can only complete accepted bookings" });
                }
                
                // If customer marks it as completed, we bypass mutual confirmation and instantly complete it
                await pool.query("UPDATE bookings SET customer_completed = true, provider_completed = true WHERE id = $1", [id]);
                
                const provUserRes = await pool.query("SELECT user_id FROM provider_profiles WHERE id = $1", [booking.provider_id]);
                const providerUserId = provUserRes.rows[0].user_id;
                await createNotification(
                    providerUserId,
                    "Booking Completed",
                    `The customer marked "${booking.title}" as completed. The booking is now fully completed.`,
                    'booking',
                    '/provider/bookings'
                );
                return persist('completed');
            }
            if (status === 'cancelled') {
                if (current !== 'pending') {
                    return res.status(400).json({ message: "Can only cancel pending bookings" });
                }
                // Get provider's user_id for notification
                const provUserRes = await pool.query("SELECT user_id FROM provider_profiles WHERE id = $1", [booking.provider_id]);
                const providerUserId = provUserRes.rows[0].user_id;

                await createNotification(
                    providerUserId,
                    "Booking Cancelled",
                    `The customer has cancelled the booking for "${booking.title}"`,
                    'booking',
                    '/provider/bookings'
                );
                return persist('cancelled');
            }
            return res.status(400).json({ message: "Invalid status transition for customer" });
        }

        res.status(403).json({ message: "Unauthorized role" });
    } catch (error) {
        res.status(500).json({ message: "Server error", error });
    }
};

exports.getBookingById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const bookingRes = await pool.query(
            `SELECT b.*, s.title, u_prov.name AS provider_name, u_cust.name AS customer_name
             FROM bookings b
             JOIN services s ON b.service_id = s.id
             JOIN provider_profiles pp ON b.provider_id = pp.id
             JOIN users u_prov ON pp.user_id = u_prov.id
             JOIN users u_cust ON b.customer_id = u_cust.id
             WHERE b.id = $1`,
            [id]
        );

        if (bookingRes.rows.length === 0) {
            return res.status(404).json({ message: "Booking not found" });
        }

        const booking = bookingRes.rows[0];

        // Security: only customer or provider
        const profileRes = await pool.query("SELECT id FROM provider_profiles WHERE user_id = $1", [userId]);
        const isProvider = profileRes.rows.length > 0 && profileRes.rows[0].id === booking.provider_id;
        const isCustomer = booking.customer_id === userId;

        if (!isProvider && !isCustomer) {
            return res.status(403).json({ message: "Forbidden" });
        }

        res.json(booking);
    } catch (error) {
        console.error("Get Booking Error:", error);
        res.status(500).json({ message: "Server error", error: error.message });
    }
};