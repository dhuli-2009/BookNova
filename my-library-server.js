
const express = require("express");
const mysql = require("mysql2");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
    console.log("REQUEST RECEIVED:", req.method, req.url);
    next();
});

const db = mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
        ca: fs.readFileSync(
            path.join(__dirname, "certificates", "ca.pem")
        )
    }
});

const promiseDB = db.promise();

db.connect((err) => {
    if (err) {
        console.log("Database connection failed:", err);
        return;
    }

    console.log("My Library Database Connected!");
});

app.get("/", (req, res) => {
    res.send("My Library Backend is Running!");
});

// GET ALL BOOKS
app.get("/api/books", (req, res) => {
    db.query("SELECT * FROM books", (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }

        res.json(results);
    });
});

// FIND USER BY EMAIL
app.post("/api/user/lookup", (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({
            error: "Email is required"
        });
    }

    db.query(
        "SELECT user_id, full_name, email FROM users WHERE email = ?",
        [email],
        (err, results) => {
            if (err) {
                return res.status(500).json({
                    error: err.message
                });
            }

            if (results.length === 0) {
                return res.status(404).json({
                    error: "User not found"
                });
            }

            res.json(results[0]);
        }
    );
});

// ISSUE BOOK
app.post("/api/my-library/issue", async (req, res) => {
    const { user_id, book_id } = req.body;

    if (!user_id || !book_id) {
        return res.status(400).json({
            error: "User ID and Book ID are required"
        });
    }

    try {
        const [existing] = await promiseDB.query(
            `SELECT issue_id FROM book_issues
             WHERE user_id = ? AND book_id = ?
             AND return_date IS NULL`,
            [user_id, book_id]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                error: "Book is already issued"
            });
        }

        await promiseDB.query(
            `INSERT INTO book_issues
             (user_id, book_id, issue_date, due_date, status)
             VALUES (?, ?, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 14 DAY), 'Issued')`,
            [user_id, book_id]
        );

        res.json({
            success: true,
            message: "Book issued successfully"
        });

    } catch (err) {
        console.log("Issue Book Error:", err.message);

        res.status(500).json({
            error: err.message
        });
    }
});


// ADD BOOK TO FAVOURITES
app.post("/api/my-library/favourite", async (req, res) => {
    const { user_id, book_id } = req.body;

    if (!user_id || !book_id) {
        return res.status(400).json({
            error: "User ID and Book ID are required"
        });
    }

    try {
        const [existing] = await promiseDB.query(
            `SELECT favorite_id FROM favorites
             WHERE user_id = ? AND book_id = ?`,
            [user_id, book_id]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                error: "This book is already in your favourites!"
            });
        }

        await promiseDB.query(
            `INSERT INTO favorites (user_id, book_id)
             VALUES (?, ?)`,
            [user_id, book_id]
        );

        res.json({
            success: true,
            message: "Book added to favourites!"
        });

    } catch (err) {
        console.log("Favourite Error:", err.message);
        res.status(500).json({ error: err.message });
    }
});

// REMOVE BOOK FROM FAVOURITES
app.delete("/api/my-library/favourite", async (req, res) => {
    const { user_id, book_id } = req.body;

    if (!user_id || !book_id) {
        return res.status(400).json({
            error: "User ID and Book ID are required"
        });
    }

    try {
        const [result] = await promiseDB.query(
            `DELETE FROM favorites
             WHERE user_id = ? AND book_id = ?`,
            [user_id, book_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                error: "Favourite book not found"
            });
        }

        res.json({
            success: true,
            message: "Book removed from favourites!"
        });

    } catch (err) {
        console.log("Remove Favourite Error:", err.message);
        res.status(500).json({
            error: err.message
        });
    }
});

 // RESERVE BOOK
app.post("/api/my-library/reserve", async (req, res) => {
    const { user_id, book_id } = req.body;

    if (!user_id || !book_id) {
        return res.status(400).json({
            error: "User ID and Book ID are required"
        });
    }

    try {
        const [existing] = await promiseDB.query(
            `SELECT reservation_id FROM book_reservations
             WHERE user_id = ? AND book_id = ?
             AND status = 'Reserved'`,
            [user_id, book_id]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                error: "This book is already reserved!"
            });
        }

        await promiseDB.query(
            `INSERT INTO book_reservations
             (user_id, book_id, reservation_date, status)
             VALUES (?, ?, CURDATE(), 'Reserved')`,
            [user_id, book_id]
        );

        res.json({
            success: true,
            message: "Book reserved successfully!"
        });

    } catch (err) {
        console.log("Reserve Book Error:", err.message);
        res.status(500).json({ error: err.message });
    }
});

// RETURN BOOK
app.post("/api/my-library/return", async (req, res) => {
    const { user_id, book_id } = req.body;

    if (!user_id || !book_id) {
        return res.status(400).json({
            error: "User ID and Book ID are required"
        });
    }

    try {
        const [result] = await promiseDB.query(
            `UPDATE book_issues
             SET return_date = CURDATE(),
                 status = 'Returned'
             WHERE user_id = ?
             AND book_id = ?
             AND return_date IS NULL`,
            [user_id, book_id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                error: "Issued book not found"
            });
        }

        res.json({
            success: true,
            message: "Book returned successfully!"
        });

    } catch (err) {
        console.log("Return Book Error:", err.message);
        res.status(500).json({ error: err.message });
    }
});



// GET USER'S MY LIBRARY DATA
app.get("/api/my-library/:userId", async (req, res) => {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({
            error: "Invalid User ID"
        });
    }

    try {
        // ISSUED BOOKS
        const [issued] = await promiseDB.query(
            `SELECT b.*, bi.issue_date, bi.due_date,
                    bi.return_date, bi.status AS issue_status
             FROM book_issues bi
             INNER JOIN books b ON bi.book_id = b.book_id
             WHERE bi.user_id = ? AND bi.return_date IS NULL`,
            [userId]
        );

        // RESERVED BOOKS
        const [reserved] = await promiseDB.query(
            `SELECT b.*, br.reservation_date,
                    br.status AS reservation_status
             FROM book_reservations br
             INNER JOIN books b ON br.book_id = b.book_id
             WHERE br.user_id = ?`,
            [userId]
        );

        // READING HISTORY
const [history] = await promiseDB.query(
    `SELECT b.*, bi.return_date AS read_date
     FROM book_issues bi
     INNER JOIN books b ON bi.book_id = b.book_id
     WHERE bi.user_id = ?
     AND bi.return_date IS NOT NULL

     UNION

     SELECT b.*, rh.read_date
     FROM reading_history rh
     INNER JOIN books b ON rh.book_id = b.book_id
     WHERE rh.user_id = ?`,
    [userId, userId]
);
        // FAVOURITE BOOKS
        const [favourites] = await promiseDB.query(
            `SELECT b.*
             FROM favorites f
             INNER JOIN books b ON f.book_id = b.book_id
             WHERE f.user_id = ?`,
            [userId]
        );

        res.json({
            issued,
            reserved,
            history,
            favourites
        });

    } catch (err) {
        console.log("My Library Error:", err.message);

        res.status(500).json({
            error: err.message
        });
    }
});

app.listen(3001, () => {
    console.log("My Library Server running on http://localhost:3001");
});
