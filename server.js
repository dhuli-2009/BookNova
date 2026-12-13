
const fs = require("fs");
const path = require("path");
const express = require("express");
const mysql = require("mysql2");
const bcrypt = require("bcrypt");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// HOME API
app.get("/", (req, res) => {
    res.send("BookNova Backend is Running!");
});

// DATABASE CONNECTION
const caPath = fs.existsSync("/etc/secrets/ca.pem")
    ? "/etc/secrets/ca.pem"
    : path.join(__dirname, "ca.pem");

const db = mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
        ca: fs.readFileSync(caPath),
        rejectUnauthorized: true
    }
});

db.connect((err) => {
    if (err) {
        console.log("Database connection failed:", err.message);
        return;
    }
    console.log("MySQL Database Connected!");
});

// LOGIN ACTIVITY
app.get("/api/login-activity", (req, res) => {
    const sql = `
        SELECT users.full_name, login_activity.logged_in_at
        FROM login_activity
        JOIN users ON login_activity.user_id = users.user_id
        ORDER BY login_activity.logged_in_at DESC
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.log("Login Activity Error:", err.message);
            return res.status(500).json({ error: err.message });
        }

        res.json(results);
    });
});

// GET ALL BOOKS
app.get("/api/books", (req, res) => {
    db.query("SELECT * FROM books", (err, results) => {
        if (err) {
            console.log("Books Error:", err.message);
            return res.status(500).json({ error: err.message });
        }

        res.json(results);
    });
});

// USER REGISTRATION
app.post("/api/register", async (req, res) => {
    const { name, email, mobile, password } = req.body;

    if (!name || !email || !mobile || !password) {
        return res.status(400).json({
            message: "All fields are required"
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        const sql = `
            INSERT INTO users
            (full_name, email, password_hash, phone, role, created_at)
            VALUES (?, ?, ?, ?, 'user', NOW())
        `;

        db.query(sql, [name, email, hashedPassword, mobile], (err) => {
            if (err) {
                console.log("Registration Error:", err.message);

                if (err.code === "ER_DUP_ENTRY") {
                    return res.status(409).json({
                        message: "Email already registered"
                    });
                }

                return res.status(500).json({
                    message: err.message
                });
            }

            res.status(201).json({
                message: "Registration successful"
            });
        });

    } catch (error) {
        console.log("Registration Server Error:", error.message);
        res.status(500).json({ message: error.message });
    }
});

// USER LOGIN
app.post("/api/login", async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            message: "Email and password are required"
        });
    }

    const sql = "SELECT * FROM users WHERE email = ?";

    db.query(sql, [email], async (err, results) => {
        if (err) {
            console.log("Login Database Error:", err.message);
            return res.status(500).json({
                message: err.message
            });
        }

        if (results.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        try {
            const user = results[0];
            const isMatch = await bcrypt.compare(
                password,
                user.password_hash
            );

            if (!isMatch) {
                return res.status(401).json({
                    message: "Invalid email or password"
                });
            }

            db.query(
                "INSERT INTO login_activity (user_id) VALUES (?)",
                [user.user_id],
                (err) => {
                    if (err) {
                        console.log("Login Activity Insert Error:", err.message);
                    }
                }
            );

            res.json({
                message: "Login successful",
                user: {
                    user_id: user.user_id,
                    full_name: user.full_name,
                    email: user.email,
                    role: user.role
                }
            });

        } catch (error) {
            console.log("Login Server Error:", error.message);
            res.status(500).json({ message: error.message });
        }
    });
});

// GET USER ID BY EMAIL
app.post("/api/user/lookup", (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({
            error: "Email is required"
        });
    }

    const sql = "SELECT user_id FROM users WHERE email = ?";

    db.query(sql, [email], (err, results) => {
        if (err) {
            console.log("User Lookup Error:", err.message);
            return res.status(500).json({
                error: err.message
            });
        }

        if (results.length === 0) {
            return res.status(404).json({
                error: "User not found"
            });
        }

        res.json({
            user_id: results[0].user_id
        });
    });
});

// ISSUE BOOK API
app.post("/api/issue-book", (req, res) => {
    const { user_id, book_id } = req.body;

    if (!user_id || !book_id) {
        return res.status(400).json({
            error: "User ID and Book ID are required"
        });
    }

    const checkSql = `
        SELECT issue_id
        FROM book_issues
        WHERE user_id = ?
        AND book_id = ?
        AND status = 'issued'
    `;

    db.query(checkSql, [user_id, book_id], (err, results) => {
        if (err) {
            console.log("Issue Check Error:", err.message);
            return res.status(500).json({
                error: err.message
            });
        }

        if (results.length > 0) {
            return res.status(400).json({
                error: "Book is already issued"
            });
        }

        const insertSql = `
            INSERT INTO book_issues
            (user_id, book_id, issue_date, due_date, status)
            VALUES (?, ?, CURDATE(),
            DATE_ADD(CURDATE(), INTERVAL 14 DAY), 'issued')
        `;

        db.query(insertSql, [user_id, book_id], (err, result) => {
            if (err) {
                console.log("Issue Book Database Error:", err);
                return res.status(500).json({
                    error: err.message
                });
            }

            res.json({
                message: "Book issued successfully!",
                issue_id: result.insertId
            });
        });
    });
});

// GET CURRENTLY ISSUED BOOKS
app.get("/api/user/:user_id/issued-books", (req, res) => {
    const user_id = req.params.user_id;

    const sql = `
        SELECT bi.issue_id, bi.issue_date, bi.due_date,
               bi.status, b.*
        FROM book_issues bi
        JOIN books b ON bi.book_id = b.book_id
        WHERE bi.user_id = ?
        AND bi.status = 'issued'
        ORDER BY bi.issue_date DESC
    `;

    db.query(sql, [user_id], (err, results) => {
        if (err) {
            console.log("Issued Books Error:", err.message);
            return res.status(500).json({
                error: err.message
            });
        }

        res.json(results);
    });
});
<<<<<<< HEAD
// Add Favourite API

app.post("/api/user/lookup", (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ error: "Email is required" });
    }

    db.query(
        "SELECT user_id FROM users WHERE email = ?",
        [email],
        (err, results) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ error: "Database error" });
            }

            if (results.length === 0) {
                return res.status(404).json({ error: "User not found" });
            }

            res.json({ user_id: results[0].user_id });
        }
    );
});

app.post("/api/my-library/favourite", (req, res) => {
    const { user_id, book_id } = req.body;

    if (!user_id || !book_id) {
        return res.status(400).json({ error: "Missing user_id or book_id" });
    }

    db.query(
        "INSERT INTO favorites (user_id, book_id) VALUES (?, ?)",
        [user_id, book_id],
        (err) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ error: "Failed to add favourite" });
            }

            res.json({ message: "Added to favourites successfully!" });
        }
    );
});

app.delete("/api/my-library/favourite", (req, res) => {
    const { user_id, book_id } = req.body;

    if (!user_id || !book_id) {
        return res.status(400).json({ error: "Missing user_id or book_id" });
    }

    db.query(
        "DELETE FROM favorites WHERE user_id = ? AND book_id = ?",
        [user_id, book_id],
        (err) => {
            if (err) {
                console.error(err);
                return res.status(500).json({ error: "Failed to remove favourite" });
            }

            res.json({ message: "Favourite removed successfully!" });
        }
    );
=======

// ADD FAVOURITE API
app.post("/api/favourite", (req, res) => {
    const { user_id, book_id } = req.body;

    if (!user_id || !book_id) {
        return res.status(400).json({
            error: "User ID and Book ID are required"
        });
    }

    const checkSql = `
        SELECT favorite_id
        FROM favorites
        WHERE user_id = ?
        AND book_id = ?
    `;

    db.query(checkSql, [user_id, book_id], (err, results) => {
        if (err) {
            console.log("Favourite Check Error:", err.message);
            return res.status(500).json({
                error: err.message
            });
        }

        if (results.length > 0) {
            return res.status(400).json({
                error: "Book is already in favourites"
            });
        }

        const insertSql = `
            INSERT INTO favorites (user_id, book_id)
            VALUES (?, ?)
        `;

        db.query(insertSql, [user_id, book_id], (err) => {
            if (err) {
                console.log("Favourite Insert Error:", err);
                return res.status(500).json({
                    error: err.message
                });
            }

            res.json({
                message: "Added to favourites successfully!"
            });
        });
    });
});

// GET MY LIBRARY
app.get("/api/my-library/:userId", (req, res) => {
    const userId = req.params.userId;

    const issuedSql = `
        SELECT bi.issue_id, bi.issue_date, bi.due_date,
               bi.status, b.*
        FROM book_issues bi
        JOIN books b ON bi.book_id = b.book_id
        WHERE bi.user_id = ?
        AND bi.status = 'issued'
        ORDER BY bi.issue_date DESC
    `;

    const historySql = `
        SELECT bi.issue_id, bi.issue_date AS read_date,
               bi.due_date, bi.status, b.*
        FROM book_issues bi
        JOIN books b ON bi.book_id = b.book_id
        WHERE bi.user_id = ?
        AND bi.status = 'returned'
        ORDER BY bi.issue_date DESC
    `;

    const favouritesSql = `
        SELECT b.*
        FROM favorites f
        JOIN books b ON f.book_id = b.book_id
        WHERE f.user_id = ?
    `;

    db.query(issuedSql, [userId], (err, issued) => {
        if (err) {
            console.log("Issued Books Error:", err.message);
            return res.status(500).json({ error: err.message });
        }

        db.query(historySql, [userId], (err, history) => {
            if (err) {
                console.log("History Error:", err.message);
                return res.status(500).json({ error: err.message });
            }

            db.query(favouritesSql, [userId], (err, favourites) => {
                if (err) {
                    console.log("Favourites Error:", err.message);
                    return res.status(500).json({ error: err.message });
                }

                res.json({
                    issued: issued,
                    reserved: [],
                    history: history,
                    favourites: favourites
                });
            });
        });
    });
});

// RETURN BOOK API
app.post("/api/my-library/return", (req, res) => {
    const { user_id, book_id } = req.body;

    if (!user_id || !book_id) {
        return res.status(400).json({
            error: "User ID and Book ID are required"
        });
    }

    const sql = `
        UPDATE book_issues
        SET status = 'returned'
        WHERE user_id = ?
        AND book_id = ?
        AND status = 'issued'
    `;

    db.query(sql, [user_id, book_id], (err, result) => {
        if (err) {
            console.log("Return Book Error:", err.message);
            return res.status(500).json({
                error: err.message
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                error: "Issued book not found"
            });
        }

        res.json({
            message: "Book returned successfully!"
        });
    });
});


// RESERVE BOOK API
app.post("/api/reserve-book", (req, res) => {
    const { user_id, book_id } = req.body;

    if (!user_id || !book_id) {
        return res.status(400).json({
            error: "User ID and Book ID are required"
        });
    }

    // Check existing reservation
    const checkSql = `
        SELECT reservation_id
        FROM book_reservations
        WHERE user_id = ?
        AND book_id = ?
        AND status = 'Reserved'
    `;

    db.query(checkSql, [user_id, book_id], (err, results) => {
        if (err) {
            console.log("Reservation Check Error:", err.message);
            return res.status(500).json({
                error: err.message
            });
        }

        if (results.length > 0) {
            return res.status(400).json({
                error: "Book is already reserved!"
            });
        }

        // Insert reservation
        const insertSql = `
            INSERT INTO book_reservations
            (user_id, book_id, status)
            VALUES (?, ?, 'Reserved')
        `;

        db.query(insertSql, [user_id, book_id], (err, result) => {
            if (err) {
                console.log("Reservation Insert Error:", err.message);
                return res.status(500).json({
                    error: err.message
                });
            }

            res.json({
                message: "Book reserved successfully!",
                reservation_id: result.insertId
            });
        });
    });
>>>>>>> 4016689e3bdb47125b307e7fc1a10b431d34356d
});


// START SERVER
app.listen(PORT, () => {
    console.log(`BookNova server running on port ${PORT}`);
});
