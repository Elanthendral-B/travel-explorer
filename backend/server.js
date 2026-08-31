// =====================================================
// TRAVEL EXPLORER - BACKEND SERVER
// =====================================================

const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 5000;


// =====================================================
// MIDDLEWARE
// =====================================================

app.use(cors());
app.use(express.json());


// =====================================================
// MYSQL CONNECTION POOL
// =====================================================

const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,

    ssl: {
        rejectUnauthorized: false
    },

    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});


// =====================================================
// TEST DATABASE CONNECTION
// =====================================================

db.getConnection((err, connection) => {

    if (err) {

        console.error(
            "❌ MySQL connection failed:",
            err.message
        );

        return;
    }

    console.log(
        "✅ MySQL Connected Successfully!"
    );

    connection.release();

    initializeDatabase();

});


// =====================================================
// INITIALIZE DATABASE TABLES
// =====================================================

function initializeDatabase() {

    // =================================================
    // USERS TABLE
    // =================================================

    const createUsersTable = `
        CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            email VARCHAR(150) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `;


    db.query(
        createUsersTable,
        (err) => {

            if (err) {

                console.error(
                    "❌ Users table error:",
                    err.message
                );

                return;
            }

            console.log(
                "✅ Users table ready!"
            );

            createBlogsTable();

        }
    );

}


// =====================================================
// CREATE BLOGS TABLE
// =====================================================

function createBlogsTable() {

    const createBlogsTableSQL = `
        CREATE TABLE IF NOT EXISTS blogs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NULL,
            title VARCHAR(255) NOT NULL,
            author VARCHAR(100) NOT NULL,
            image TEXT NOT NULL,
            category VARCHAR(100) NOT NULL,
            description TEXT NOT NULL,
            likes INT DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `;


    db.query(
        createBlogsTableSQL,
        (err) => {

            if (err) {

                console.error(
                    "❌ Blogs table error:",
                    err.message
                );

                return;
            }


            console.log(
                "✅ Blogs table ready!"
            );


            checkUserIdColumn();

        }
    );

}


// =====================================================
// CHECK USER_ID COLUMN
// =====================================================

function checkUserIdColumn() {

    const sql = `
        SHOW COLUMNS FROM blogs
        LIKE 'user_id'
    `;


    db.query(
        sql,
        (err, result) => {

            if (err) {

                console.error(
                    "❌ User ID check error:",
                    err.message
                );

                return;
            }


            if (result.length === 0) {

                const addColumnSQL = `
                    ALTER TABLE blogs
                    ADD COLUMN user_id INT NULL
                    AFTER id
                `;


                db.query(
                    addColumnSQL,
                    (err) => {

                        if (err) {

                            console.error(
                                "❌ User ID column error:",
                                err.message
                            );

                        } else {

                            console.log(
                                "✅ User ID column added successfully!"
                            );

                        }

                    }
                );

            } else {

                console.log(
                    "✅ User ID column already exists!"
                );

            }


            checkLikesColumn();

        }
    );

}


// =====================================================
// CHECK LIKES COLUMN
// =====================================================

function checkLikesColumn() {

    const sql = `
        SHOW COLUMNS FROM blogs
        LIKE 'likes'
    `;


    db.query(
        sql,
        (err, result) => {

            if (err) {

                console.error(
                    "❌ Likes column check error:",
                    err.message
                );

                return;
            }


            if (result.length === 0) {

                const addColumnSQL = `
                    ALTER TABLE blogs
                    ADD COLUMN likes INT DEFAULT 0
                `;


                db.query(
                    addColumnSQL,
                    (err) => {

                        if (err) {

                            console.error(
                                "❌ Likes column error:",
                                err.message
                            );

                        } else {

                            console.log(
                                "✅ Likes column added successfully!"
                            );

                        }

                    }
                );

            } else {

                console.log(
                    "✅ Likes column already exists!"
                );

            }

        }
    );

}


// =====================================================
// LOGIN TOKENS
// =====================================================

const activeTokens = new Map();


// =====================================================
// HOME ROUTE
// =====================================================

app.get(
    "/",
    (req, res) => {

        res.send(
            "Travel Blog Backend is Running! 🚀"
        );

    }
);


// =====================================================
// AUTHENTICATION MIDDLEWARE
// =====================================================

function authenticateUser(req, res, next) {

    const authHeader =
        req.headers.authorization;


    if (!authHeader) {

        return res.status(401).json({

            error:
                "Please login first."

        });

    }


    const token =
        authHeader.replace(
            "Bearer ",
            ""
        );


    if (
        !token ||
        !activeTokens.has(token)
    ) {

        return res.status(401).json({

            error:
                "Invalid or expired login."

        });

    }


    req.user =
        activeTokens.get(token);


    next();

}


// =====================================================
// GET ALL BLOGS
// PUBLIC
// =====================================================

app.get(
    "/api/blogs",
    (req, res) => {

        const sql = `
            SELECT *
            FROM blogs
            ORDER BY id DESC
        `;


        db.query(
            sql,
            (err, results) => {

                if (err) {

                    console.error(
                        "❌ Get Blogs Error:",
                        err.message
                    );

                    return res.status(500).json({

                        error:
                            "Database error",

                        message:
                            err.message

                    });

                }


                res.json(results);

            }
        );

    }
);


// =====================================================
// GET SINGLE BLOG
// PUBLIC
// =====================================================

app.get(
    "/api/blogs/:id",
    (req, res) => {

        const id =
            req.params.id;


        const sql = `
            SELECT *
            FROM blogs
            WHERE id = ?
        `;


        db.query(
            sql,
            [id],
            (err, results) => {

                if (err) {

                    console.error(
                        "❌ Get Blog Error:",
                        err.message
                    );

                    return res.status(500).json({

                        error:
                            "Database error",

                        message:
                            err.message

                    });

                }


                if (
                    results.length === 0
                ) {

                    return res.status(404).json({

                        error:
                            "Blog not found"

                    });

                }


                res.json(
                    results[0]
                );

            }
        );

    }
);


// =====================================================
// ADD NEW BLOG
// LOGIN REQUIRED
// =====================================================

app.post(
    "/api/blogs",
    authenticateUser,
    (req, res) => {

        const {
            title,
            image,
            category,
            description
        } = req.body;


        if (
            !title ||
            !image ||
            !category ||
            !description
        ) {

            return res.status(400).json({

                error:
                    "All blog fields are required"

            });

        }


        const userId =
            req.user.id;

        const author =
            req.user.name;


        const sql = `
            INSERT INTO blogs
            (
                user_id,
                title,
                author,
                image,
                category,
                description,
                likes
            )
            VALUES (?, ?, ?, ?, ?, ?, 0)
        `;


        db.query(
            sql,
            [
                userId,
                title,
                author,
                image,
                category,
                description
            ],
            (err, result) => {

                if (err) {

                    console.error(
                        "❌ Insert Blog Error:",
                        err.message
                    );

                    return res.status(500).json({

                        error:
                            "Failed to add blog",

                        message:
                            err.message

                    });

                }


                res.status(201).json({

                    message:
                        "Blog added successfully!",

                    id:
                        result.insertId

                });

            }
        );

    }
);


// =====================================================
// EDIT / UPDATE BLOG
// ONLY BLOG OWNER
// =====================================================

app.put(
    "/api/blogs/:id",
    authenticateUser,
    (req, res) => {

        const blogId =
            req.params.id;

        const userId =
            req.user.id;


        const {
            title,
            image,
            category,
            description
        } = req.body;


        if (
            !title ||
            !image ||
            !category ||
            !description
        ) {

            return res.status(400).json({

                error:
                    "All blog fields are required"

            });

        }


        const checkSql = `
            SELECT *
            FROM blogs
            WHERE id = ?
        `;


        db.query(
            checkSql,
            [blogId],
            (err, results) => {

                if (err) {

                    console.error(
                        "❌ Edit Check Error:",
                        err.message
                    );

                    return res.status(500).json({

                        error:
                            "Database error",

                        message:
                            err.message

                    });

                }


                if (
                    results.length === 0
                ) {

                    return res.status(404).json({

                        error:
                            "Blog not found"

                    });

                }


                const blog =
                    results[0];


                if (
                    Number(blog.user_id) !==
                    Number(userId)
                ) {

                    return res.status(403).json({

                        error:
                            "You can edit only your own blog."

                    });

                }


                const updateSql = `
                    UPDATE blogs
                    SET
                        title = ?,
                        image = ?,
                        category = ?,
                        description = ?
                    WHERE id = ?
                    AND user_id = ?
                `;


                db.query(
                    updateSql,
                    [
                        title,
                        image,
                        category,
                        description,
                        blogId,
                        userId
                    ],
                    (err, result) => {

                        if (err) {

                            console.error(
                                "❌ Update Blog Error:",
                                err.message
                            );

                            return res.status(500).json({

                                error:
                                    "Failed to update blog",

                                message:
                                    err.message

                            });

                        }


                        res.json({

                            message:
                                "Blog updated successfully!"

                        });

                    }
                );

            }
        );

    }
);


// =====================================================
// LIKE BLOG
// LOGIN REQUIRED
// =====================================================

app.put(
    "/api/blogs/:id/like",
    authenticateUser,
    (req, res) => {

        const id =
            req.params.id;


        const updateSql = `
            UPDATE blogs
            SET likes = likes + 1
            WHERE id = ?
        `;


        db.query(
            updateSql,
            [id],
            (err, result) => {

                if (err) {

                    console.error(
                        "❌ Like Error:",
                        err.message
                    );

                    return res.status(500).json({

                        error:
                            "Failed to like blog",

                        message:
                            err.message

                    });

                }


                if (
                    result.affectedRows === 0
                ) {

                    return res.status(404).json({

                        error:
                            "Blog not found"

                    });

                }


                const getSql = `
                    SELECT likes
                    FROM blogs
                    WHERE id = ?
                `;


                db.query(
                    getSql,
                    [id],
                    (err, results) => {

                        if (err) {

                            console.error(
                                "❌ Get Like Error:",
                                err.message
                            );

                            return res.status(500).json({

                                error:
                                    "Failed to get like count"

                            });

                        }


                        res.json({

                            message:
                                "Blog liked successfully!",

                            likes:
                                results[0].likes

                        });

                    }
                );

            }
        );

    }
);


// =====================================================
// DELETE BLOG
// ONLY BLOG OWNER
// =====================================================

app.delete(
    "/api/blogs/:id",
    authenticateUser,
    (req, res) => {

        const blogId =
            req.params.id;

        const userId =
            req.user.id;


        const checkSql = `
            SELECT *
            FROM blogs
            WHERE id = ?
        `;


        db.query(
            checkSql,
            [blogId],
            (err, results) => {

                if (err) {

                    console.error(
                        "❌ Delete Check Error:",
                        err.message
                    );

                    return res.status(500).json({

                        error:
                            "Database error",

                        message:
                            err.message

                    });

                }


                if (
                    results.length === 0
                ) {

                    return res.status(404).json({

                        error:
                            "Blog not found"

                    });

                }


                const blog =
                    results[0];


                if (
                    Number(blog.user_id) !==
                    Number(userId)
                ) {

                    return res.status(403).json({

                        error:
                            "You can delete only your own blog."

                    });

                }


                const deleteSql = `
                    DELETE FROM blogs
                    WHERE id = ?
                    AND user_id = ?
                `;


                db.query(
                    deleteSql,
                    [
                        blogId,
                        userId
                    ],
                    (err, result) => {

                        if (err) {

                            console.error(
                                "❌ Delete Blog Error:",
                                err.message
                            );

                            return res.status(500).json({

                                error:
                                    "Failed to delete blog",

                                message:
                                    err.message

                            });

                        }


                        if (
                            result.affectedRows === 0
                        ) {

                            return res.status(403).json({

                                error:
                                    "You can delete only your own blog."

                            });

                        }


                        res.json({

                            message:
                                "Blog deleted successfully!"

                        });

                    }
                );

            }
        );

    }
);


// =====================================================
// REGISTER USER
// =====================================================

app.post(
    "/api/register",
    (req, res) => {

        const {
            name,
            email,
            password
        } = req.body;


        if (
            !name ||
            !email ||
            !password
        ) {

            return res.status(400).json({

                error:
                    "Name, email and password are required."

            });

        }


        if (
            name.length < 2
        ) {

            return res.status(400).json({

                error:
                    "Name must contain at least 2 characters."

            });

        }


        if (
            name.length > 100
        ) {

            return res.status(400).json({

                error:
                    "Name must not exceed 100 characters."

            });

        }


        const emailPattern =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


        if (
            !emailPattern.test(email)
        ) {

            return res.status(400).json({

                error:
                    "Please enter a valid email address."

            });

        }


        if (
            password.length < 6
        ) {

            return res.status(400).json({

                error:
                    "Password must contain at least 6 characters."

            });

        }


        if (
            password.length > 100
        ) {

            return res.status(400).json({

                error:
                    "Password must not exceed 100 characters."

            });

        }


        const checkSql = `
            SELECT id
            FROM users
            WHERE email = ?
        `;


        db.query(
            checkSql,
            [email],
            (err, results) => {

                if (err) {

                    console.error(
                        "❌ Register Check Error:",
                        err.message
                    );

                    return res.status(500).json({

                        error:
                            "Database error."

                    });

                }


                if (
                    results.length > 0
                ) {

                    return res.status(409).json({

                        error:
                            "Email already registered."

                    });

                }


                const insertSql = `
                    INSERT INTO users
                    (
                        name,
                        email,
                        password
                    )
                    VALUES (?, ?, ?)
                `;


                db.query(
                    insertSql,
                    [
                        name,
                        email,
                        password
                    ],
                    (err, result) => {

                        if (err) {

                            console.error(
                                "❌ Register Error:",
                                err.message
                            );

                            return res.status(500).json({

                                error:
                                    "Registration failed."

                            });

                        }


                        res.status(201).json({

                            message:
                                "Registration successful!",

                            userId:
                                result.insertId

                        });

                    }
                );

            }
        );

    }
);


// =====================================================
// LOGIN USER
// =====================================================

app.post(
    "/api/login",
    (req, res) => {

        const {
            email,
            password
        } = req.body;


        if (
            !email ||
            !password
        ) {

            return res.status(400).json({

                error:
                    "Email and password are required."

            });

        }


        const emailPattern =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


        if (
            !emailPattern.test(email)
        ) {

            return res.status(400).json({

                error:
                    "Please enter a valid email address."

            });

        }


        if (
            password.length < 6
        ) {

            return res.status(400).json({

                error:
                    "Password must contain at least 6 characters."

            });

        }


        const sql = `
            SELECT
                id,
                name,
                email
            FROM users
            WHERE email = ?
            AND password = ?
        `;


        db.query(
            sql,
            [
                email,
                password
            ],
            (err, results) => {

                if (err) {

                    console.error(
                        "❌ Login Error:",
                        err.message
                    );

                    return res.status(500).json({

                        error:
                            "Database error."

                    });

                }


                if (
                    results.length === 0
                ) {

                    return res.status(401).json({

                        error:
                            "Invalid email or password."

                    });

                }


                const user =
                    results[0];


                const token =
                    crypto
                        .randomBytes(32)
                        .toString("hex");


                activeTokens.set(
                    token,
                    user
                );


                res.json({

                    message:
                        "Login successful!",

                    token:
                        token,

                    user:
                        user

                });

            }
        );

    }
);


// =====================================================
// LOGOUT
// =====================================================

app.post(
    "/api/logout",
    (req, res) => {

        const authHeader =
            req.headers.authorization;


        if (authHeader) {

            const token =
                authHeader.replace(
                    "Bearer ",
                    ""
                );


            activeTokens.delete(
                token
            );

        }


        res.json({

            message:
                "Logout successful!"

        });

    }
);


// =====================================================
// GLOBAL ERROR HANDLER
// =====================================================

app.use(
    (err, req, res, next) => {

        console.error(
            "❌ Server Error:",
            err
        );


        res.status(500).json({

            error:
                "Something went wrong on the server."

        });

    }
);


// =====================================================
// START SERVER
// =====================================================

app.listen(
    PORT,
    "0.0.0.0",
    () => {

        console.log(
            `🚀 Server running on port ${PORT}`
        );

    }
);