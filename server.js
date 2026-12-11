const fs=require("fs");
const path=require("path");
const express = require("express");
const mysql = require("mysql2");
const bcrypt = require("bcrypt");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.send("BookNova Backend is Running!");
});

const db = mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
    ca: fs.readFileSync(
    fs.existsSync("/etc/secrets/ca.pem")
        ? "/etc/secrets/ca.pem"
        : path.join(__dirname, "ca.pem")
    ),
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

app.get("/api/login-activity", (req, res) => {
    const sql = `
        SELECT users.full_name, login_activity.logged_in_at
        FROM login_activity
        JOIN users ON login_activity.user_id = users.user_id
        ORDER BY login_activity.logged_in_at DESC
    `;

    db.query(sql, (err, results) => {
        if (err) {
            return res.status(500).json({
                message: "Unable to fetch login activity"
            });
        }

        res.json(results);
    });
});

app.get("/api/books", (req, res) => {
    db.query("SELECT * FROM books", (err, results) => {
        if (err) {
            return res.status(500).json({ error: "Unable to fetch books" });
        }
        res.json(results);
    });
});


// GET MY LIBRARY BOOKS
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
            return res.status(500).json({
                error: "Unable to fetch issued books"
            });
        }

        db.query(historySql, [userId], (err, history) => {
            if (err) {
                console.log("History Error:", err.message);
                return res.status(500).json({
                    error: "Unable to fetch history"
                });
            }

            db.query(favouritesSql, [userId], (err, favourites) => {
                if (err) {
                    console.log("Favourites Error:", err.message);
                    return res.status(500).json({
                        error: "Unable to fetch favourites"
                    });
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
            message: "User ID and Book ID are required"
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
                message: "Failed to return book"
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Issued book not found"
            });
        }

        res.json({
            message: "Book returned successfully!"
        });
    });
});

app.post("/api/register", async (req, res) => {
    const { name, email, mobile, password } = req.body;

    if (!name || !email || !mobile || !password) {
        return res.status(400).json({
            message: "All fields are required"
        });
    }

    try {
        const hashedPassword = await bcrypt.hash(password, 10);

        const sql = `INSERT INTO users
        (full_name, email, password_hash, phone, role, created_at)
        VALUES (?, ?, ?, ?, 'user', NOW())`;

        db.query(
            sql,
            [name, email, hashedPassword, mobile],
            (err, result) => {
                if (err) {
                    if (err.code === "ER_DUP_ENTRY") {
                        return res.status(409).json({
                            message: "Email already registered"
                        });
                    }

                    return res.status(500).json({
                        message: "Registration failed"
                    });
                }

                res.status(201).json({
                    message: "Registration successful"
                });
            }
        );
    } catch (error) {
        res.status(500).json({
            message: "Server error"
        });
    }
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
                error: "User lookup failed"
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



const PORT = process.env.PORT||3000;

app.post("/api/login", async(req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            message: "Email and password are required"
        });
    }

    const sql = "SELECT * FROM users WHERE email = ?";

    db.query(sql, [email],async (err, results) => {
        if (err) {
             console.log("Login Database Error:", err.message);

             return res.status(500).json({
                message: "Login failed"
             });
        }

        if (results.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const user = results[0];
        console.log("User found:", results.length);
        console.log("Password hash exists:", !!user.password_hash);
        const isMatch = await bcrypt.compare(password, user.password_hash);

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
            console.log("Login activity error:", err.message);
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
    });
});
// Issue Book API
app.post("/api/issue-book", (req, res) => {
    const { user_id, book_id } = req.body;

    if (!user_id || !book_id) {
        return res.status(400).json({
            message: "User ID and Book ID are required"
        });
    }

    // Check if book is already issued
    const checkSql = `
        SELECT issue_id FROM book_issues
        WHERE user_id = ?
        AND book_id = ?
        AND status = 'issued'
    `;

    db.query(checkSql, [user_id, book_id], (err, result) => {

        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Database error"
            });
        }

        if (result.length > 0) {
            return res.status(400).json({
                message: "Book is already issued"
            });
        }

        // Insert book issue record
        const sql = `
            INSERT INTO book_issues
            (user_id, book_id, issue_date, due_date, status)
            VALUES (
                ?, ?,
                CURDATE(),
                DATE_ADD(CURDATE(), INTERVAL 14 DAY),
                'issued'
            )
        `;

        db.query(sql, [user_id, book_id], (err, result) => {

            if (err) {
                console.error(err);
                return res.status(500).json({
                    message: "Failed to issue book"
                });
            }

            res.json({
                message: "Book issued successfully!"
            });
        });
    });
});

// Get Currently Issued Books for a User
app.get("/api/user/:user_id/issued-books", (req, res) => {
    const { user_id } = req.params;

    if (!user_id) {
        return res.status(400).json({
            message: "User ID is required"
        });
    }

    const sql = `
        SELECT
            bi.issue_id,
            bi.issue_date,
            bi.due_date,
            bi.status,
            b.*
        FROM book_issues bi
        JOIN books b ON bi.book_id = b.book_id
        WHERE bi.user_id = ?
        AND bi.status = 'issued'
        ORDER BY bi.issue_date DESC
    `;

    db.query(sql, [user_id], (err, results) => {
        if (err) {
            console.error("Issued Books Error:", err.message);
            return res.status(500).json({
                message: "Unable to fetch issued books"
            });
        }

        res.json(results);
    });
});
// Add Favourite API
app.post("/api/favourite", (req, res) => {
    const { user_id, book_id } = req.body;

    if (!user_id || !book_id) {
        return res.status(400).json({
            message: "User ID and Book ID are required"
        });
    }

    // Check if book is already favourite
    const checkSql = `
        SELECT favorite_id FROM favorites
        WHERE user_id = ?
        AND book_id = ?
    `;

    db.query(checkSql, [user_id, book_id], (err, result) => {

        if (err) {
            console.error(err);
            return res.status(500).json({
                message: "Database error"
            });
        }

        if (result.length > 0) {
            return res.status(400).json({
                message: "Book is already in favourites"
            });
        }

        // Insert favourite book
        const sql = `
            INSERT INTO favorites (user_id, book_id)
            VALUES (?, ?)
        `;

        db.query(sql, [user_id, book_id], (err, result) => {

            if (err) {
                console.error(err);
                return res.status(500).json({
                    message: "Failed to add favourite"
                });
            }

            res.json({
                message: "Added to favourites successfully! ❤️"
            });
        });
    });
});


app.listen(PORT, () => {
    console.log(`BookNova server running on http://localhost:${PORT}`);
}); 