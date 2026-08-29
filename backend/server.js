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
// MYSQL CONNECTION
// =====================================================

const db = mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: {
        rejectUnauthorized: false
    }
});

// =====================================================
// LOGIN TOKENS
// =====================================================

const activeTokens = new Map();


// =====================================================
// MYSQL CONNECT
// =====================================================

db.connect((err) => {

    if (err) {

        console.log(
            "MySQL connection failed:",
            err.message
        );

        return;
    }

    console.log(
        "MySQL Connected Successfully!"
    );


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

                console.log(
                    "Users table error:",
                    err.message
                );

            } else {

                console.log(
                    "Users table ready!"
                );

            }

        }
    );


    // =================================================
    // BLOGS TABLE
    // =================================================

    const createBlogsTable = `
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
        createBlogsTable,
        (err) => {

            if (err) {

                console.log(
                    "Blogs table error:",
                    err.message
                );

                return;
            }


            console.log(
                "Blogs table ready!"
            );


            // =============================================
            // CHECK USER_ID COLUMN
            // =============================================

            const checkUserIdColumn = `
                SHOW COLUMNS FROM blogs
                LIKE 'user_id'
            `;


            db.query(
                checkUserIdColumn,
                (err, result) => {

                    if (err) {

                        console.log(
                            "User ID check error:",
                            err.message
                        );

                        return;
                    }


                    // Add user_id if missing

                    if (result.length === 0) {

                        const addUserIdColumn = `
                            ALTER TABLE blogs
                            ADD COLUMN user_id INT NULL
                            AFTER id
                        `;


                        db.query(
                            addUserIdColumn,
                            (err) => {

                                if (err) {

                                    console.log(
                                        "User ID column error:",
                                        err.message
                                    );

                                } else {

                                    console.log(
                                        "User ID column added successfully!"
                                    );

                                }

                            }
                        );

                    } else {

                        console.log(
                            "User ID column already exists!"
                        );

                    }

                }
            );


            // =============================================
            // CHECK LIKES COLUMN
            // =============================================

            const checkLikesColumn = `
                SHOW COLUMNS FROM blogs
                LIKE 'likes'
            `;


            db.query(
                checkLikesColumn,
                (err, result) => {

                    if (err) {

                        console.log(
                            "Likes column check error:",
                            err.message
                        );

                        return;
                    }


                    if (result.length === 0) {

                        const addLikesColumn = `
                            ALTER TABLE blogs
                            ADD COLUMN likes INT DEFAULT 0
                        `;


                        db.query(
                            addLikesColumn,
                            (err) => {

                                if (err) {

                                    console.log(
                                        "Likes column error:",
                                        err.message
                                    );

                                } else {

                                    console.log(
                                        "Likes column added successfully!"
                                    );

                                }

                            }
                        );

                    } else {

                        console.log(
                            "Likes column already exists!"
                        );

                    }

                }
            );

        }
    );

});


// =====================================================
// HOME ROUTE
// =====================================================

app.get("/", (req, res) => {

    res.send(
        "Travel Blog Backend is Running!"
    );

});


// =====================================================
// AUTHENTICATION MIDDLEWARE
// =====================================================

function authenticateUser(req, res, next) {

    const authHeader =
        req.headers.authorization;


    // No token

    if (!authHeader) {

        return res.status(401).json({

            error:
                "Please login first."

        });

    }


    // Get token

    const token =
        authHeader.replace(
            "Bearer ",
            ""
        );


    // Check token

    if (
        !token ||
        !activeTokens.has(token)
    ) {

        return res.status(401).json({

            error:
                "Invalid or expired login."

        });

    }


    // Get logged-in user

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

                    console.log(
                        "Database Error:",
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

                    console.log(
                        "Database Error:",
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


        // Validate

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


        // Logged-in user

        const userId =
            req.user.id;

        const author =
            req.user.name;


        // Insert blog with owner user_id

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

                    console.log(
                        "Insert Error:",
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


        // Validate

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


        // Check owner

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

                    console.log(
                        "Edit check error:",
                        err.message
                    );

                    return res.status(500).json({

                        error:
                            "Database error",

                        message:
                            err.message

                    });

                }


                // Blog not found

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


                // User is not owner

                if (
                    blog.user_id !== userId
                ) {

                    return res.status(403).json({

                        error:
                            "You can edit only your own blog."

                    });

                }


                // Update blog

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

                            console.log(
                                "Update Error:",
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

                    console.log(
                        "Like Error:",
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

                            console.log(
                                "Get Like Error:",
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


        // Check blog owner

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

                    console.log(
                        "Delete check error:",
                        err.message
                    );

                    return res.status(500).json({

                        error:
                            "Database error",

                        message:
                            err.message

                    });

                }


                // Blog not found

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


                // User is not owner

                if (
                    blog.user_id !== userId
                ) {

                    return res.status(403).json({

                        error:
                            "You can delete only your own blog."

                    });

                }


                // Delete blog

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

                            console.log(
                                "Delete Error:",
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
// VALIDATION ADDED
// =====================================================

app.post(
    "/api/register",
    (req, res) => {

        const {
            name,
            email,
            password
        } = req.body;


        // =================================================
        // BASIC VALIDATION
        // =================================================

        if (!name || !email || !password) {

            return res.status(400).json({

                error:
                    "Name, email and password are required."

            });

        }


        // =================================================
        // NAME VALIDATION
        // =================================================

        if (name.length < 2) {

            return res.status(400).json({

                error:
                    "Name must contain at least 2 characters."

            });

        }


        if (name.length > 100) {

            return res.status(400).json({

                error:
                    "Name must not exceed 100 characters."

            });

        }


        // =================================================
        // EMAIL VALIDATION
        // =================================================

        const emailPattern =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


        if (!emailPattern.test(email)) {

            return res.status(400).json({

                error:
                    "Please enter a valid email address."

            });

        }


        // =================================================
        // PASSWORD VALIDATION
        // =================================================

        if (password.length < 6) {

            return res.status(400).json({

                error:
                    "Password must contain at least 6 characters."

            });

        }


        if (password.length > 100) {

            return res.status(400).json({

                error:
                    "Password must not exceed 100 characters."

            });

        }


        // =================================================
        // CHECK EXISTING EMAIL
        // =================================================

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

                    console.log(
                        "Register check error:",
                        err.message
                    );

                    return res.status(500).json({

                        error:
                            "Database error."

                    });

                }


                // =================================================
                // EMAIL ALREADY EXISTS
                // =================================================

                if (results.length > 0) {

                    return res.status(409).json({

                        error:
                            "Email already registered."

                    });

                }


                // =================================================
                // INSERT USER
                // =================================================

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

                            console.log(
                                "Register Error:",
                                err.message
                            );

                            return res.status(500).json({

                                error:
                                    "Registration failed."

                            });

                        }


                        // =================================================
                        // SUCCESS
                        // =================================================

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
// VALIDATION ADDED
// =====================================================

app.post(
    "/api/login",
    (req, res) => {

        const {
            email,
            password
        } = req.body;


        // =================================================
        // BASIC VALIDATION
        // =================================================

        if (!email || !password) {

            return res.status(400).json({

                error:
                    "Email and password are required."

            });

        }


        // =================================================
        // EMAIL VALIDATION
        // =================================================

        const emailPattern =
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


        if (!emailPattern.test(email)) {

            return res.status(400).json({

                error:
                    "Please enter a valid email address."

            });

        }


        // =================================================
        // PASSWORD VALIDATION
        // =================================================

        if (password.length < 6) {

            return res.status(400).json({

                error:
                    "Password must contain at least 6 characters."

            });

        }


        // =================================================
        // CHECK USER
        // =================================================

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

                    console.log(
                        "Login Error:",
                        err.message
                    );

                    return res.status(500).json({

                        error:
                            "Database error."

                    });

                }


                // =================================================
                // INVALID LOGIN
                // =================================================

                if (results.length === 0) {

                    return res.status(401).json({

                        error:
                            "Invalid email or password."

                    });

                }


                // =================================================
                // LOGGED-IN USER
                // =================================================

                const user =
                    results[0];


                // =================================================
                // CREATE LOGIN TOKEN
                // =================================================

                const token =
                    crypto
                        .randomBytes(32)
                        .toString("hex");


                // =================================================
                // SAVE TOKEN
                // =================================================

                activeTokens.set(
                    token,
                    user
                );


                // =================================================
                // LOGIN SUCCESS
                // =================================================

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

app.use((err, req, res, next) => {

    console.error("Server Error:", err);

    res.status(500).json({

        error:
            "Something went wrong on the server."

    });

});

// =====================================================
// START SERVER
// =====================================================

app.listen(
    PORT,
    "0.0.0.0",
    () => {

        console.log(
            `Server running on port ${PORT}`
        );

    }
);
