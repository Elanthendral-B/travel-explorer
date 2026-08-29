// =====================================================
// TRAVEL EXPLORER - FRONTEND JAVASCRIPT
// =====================================================

console.log("SCRIPT.JS WORKING");

const API_URL = "https://travel-explorer-51t7.onrender.com/api";
// =====================================================
// PAGE LOAD
// =====================================================

document.addEventListener("DOMContentLoaded", () => {

    console.log("Travel Explorer loaded");

    loadBlogs();

    checkUserStatus();


    // REGISTER FORM
    const registerForm =
        document.getElementById("registerForm");

    if (registerForm) {
        registerForm.addEventListener(
            "submit",
            registerUser
        );
    }


    // LOGIN FORM
    const loginForm =
        document.getElementById("loginForm");

    if (loginForm) {
        loginForm.addEventListener(
            "submit",
            loginUser
        );
    }


    // BLOG FORM
    const blogForm =
        document.getElementById("blogForm");

    if (blogForm) {
        blogForm.addEventListener(
            "submit",
            addBlog
        );
    }

});


// =====================================================
// LOAD BLOGS
// PUBLIC
// =====================================================

async function loadBlogs() {

    const container =
        document.getElementById("blog-container");

    if (!container) {

        console.error(
            "blog-container not found"
        );

        return;
    }


    container.innerHTML =
        "<p>Loading blogs...</p>";


    try {

        const response =
            await fetch(`${API_URL}/blogs`);


        if (!response.ok) {

            throw new Error(
                `Server returned ${response.status}`
            );

        }


        const blogs =
            await response.json();


        console.log(
            "Blogs from MySQL:",
            blogs
        );


        container.innerHTML = "";


        // =================================================
        // CURRENT LOGGED-IN USER
        // =================================================

        let currentUser = null;

        const userData =
            localStorage.getItem("travelUser");


        if (userData) {

            try {

                currentUser =
                    JSON.parse(userData);

            } catch (error) {

                currentUser = null;

            }

        }


        // =================================================
        // NO BLOGS
        // =================================================

        if (
            !blogs ||
            blogs.length === 0
        ) {

            container.innerHTML = `
                <p style="
                    text-align:center;
                    padding:20px;
                ">
                    No blogs available.
                </p>
            `;

            return;
        }


        // =================================================
        // DISPLAY BLOGS
        // =================================================

        blogs.forEach(blog => {

            const article =
                document.createElement("article");


            article.className =
                "blog";


            article.setAttribute(
                "data-blog-id",
                blog.id
            );


            article.setAttribute(
                "data-category",
                (blog.category || "")
                    .toLowerCase()
            );


            // =================================================
            // CHECK BLOG OWNER
            // =================================================

            let isOwner = false;


            if (
                currentUser &&
                blog.author &&
                currentUser.name
            ) {

                isOwner =
                    blog.author ===
                    currentUser.name;

            }


            // =================================================
            // OWNER BUTTONS
            // =================================================

            let ownerButtons = "";


            if (isOwner) {

                ownerButtons = `

                    <div style="
                        margin-top:15px;
                        display:flex;
                        gap:10px;
                        flex-wrap:wrap;
                    ">

                        <button
                            class="edit-btn"
                            onclick="editBlog(${blog.id})"
                        >
                            ✏️ Edit
                        </button>


                        <button
                            class="delete-btn"
                            onclick="deleteBlog(${blog.id})"
                        >
                            🗑️ Delete
                        </button>

                    </div>

                `;

            }


            // =================================================
            // BLOG HTML
            // =================================================

            article.innerHTML = `

                <img
                    src="${escapeHTML(
                        blog.image ||
                        "https://images.unsplash.com/photo-1500534623283-312aade485b7"
                    )}"
                    alt="${escapeHTML(
                        blog.title
                    )}"
                    onerror="
                        this.src='https://images.unsplash.com/photo-1500534623283-312aade485b7'
                    "
                >


                <div class="blog-content">


                    <span class="category">

                        ${escapeHTML(
                            blog.category ||
                            "Travel"
                        )}

                    </span>


                    <h3>

                        ${escapeHTML(
                            blog.title
                        )}

                    </h3>


                    <p>

                        ${escapeHTML(
                            blog.description ||
                            ""
                        )}

                    </p>


                    <p class="author">

                        ✍️ By

                        ${escapeHTML(
                            blog.author ||
                            "Admin"
                        )}

                    </p>


                    <!-- LIKE -->

                    <button
                        onclick="likeBlog(this, ${blog.id})"
                    >

                        ❤️ Like

                        <span>

                            ${blog.likes || 0}

                        </span>

                    </button>


                    <!-- READ MORE -->

                    <button
                        onclick="readMore(${blog.id})"
                    >

                        📖 Read More

                    </button>


                    <!-- OWNER BUTTONS -->

                    ${ownerButtons}


                </div>

            `;


            container.appendChild(
                article
            );

        });


        console.log(
            "Blogs displayed successfully!"
        );


    } catch (error) {

        console.error(
            "Blog loading error:",
            error
        );


        container.innerHTML = `

            <p style="
                color:red;
                text-align:center;
                padding:20px;
            ">

                Failed to load blogs.

                <br>

                Please make sure the backend server is running.

            </p>

        `;

    }

}


// =====================================================
// ADD NEW BLOG
// LOGIN REQUIRED
// =====================================================

async function addBlog(event) {

    event.preventDefault();


    const token =
        localStorage.getItem(
            "travelToken"
        );


    if (!token) {

        alert(
            "Please login before publishing a blog."
        );

        return;
    }


    const userData =
        localStorage.getItem(
            "travelUser"
        );


    if (!userData) {

        alert(
            "Please login again."
        );

        return;
    }


    let user;


    try {

        user =
            JSON.parse(userData);

    } catch (error) {

        alert(
            "Please login again."
        );

        return;
    }


    const title =
        document
            .getElementById("blogTitle")
            .value
            .trim();


    const image =
        document
            .getElementById("blogImage")
            .value
            .trim();


    const category =
        document
            .getElementById("blogCategory")
            .value;


    const description =
        document
            .getElementById("blogDescription")
            .value
            .trim();


    if (
        !title ||
        !image ||
        !category ||
        !description
    ) {

        alert(
            "Please fill all blog fields."
        );

        return;
    }


    const blogData = {

        title: title,

        image: image,

        category: category,

        description: description

    };


    try {

        const response =
            await fetch(
                `${API_URL}/blogs`,
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json",

                        "Authorization":
                            `Bearer ${token}`

                    },

                    body:
                        JSON.stringify(
                            blogData
                        )

                }
            );


        const data =
            await response.json();


        if (
            response.status === 401
        ) {

            localStorage.removeItem(
                "travelToken"
            );

            localStorage.removeItem(
                "travelUser"
            );

            alert(
                "Login expired. Please login again."
            );

            checkUserStatus();

            return;
        }


        if (
            !response.ok ||
            data.error
        ) {

            alert(
                data.error ||
                "Unable to publish blog."
            );

            return;
        }


        alert(
            "Blog published successfully! 🎉"
        );


        const blogForm =
            document.getElementById(
                "blogForm"
            );


        if (blogForm) {

            blogForm.reset();

        }


        await loadBlogs();


        const blogsSection =
            document.getElementById(
                "blogs"
            );


        if (blogsSection) {

            blogsSection.scrollIntoView({
                behavior: "smooth"
            });

        }


    } catch (error) {

        console.error(
            "Error adding blog:",
            error
        );


        alert(
            "Unable to add blog. Please check backend server."
        );

    }

}


// =====================================================
// EDIT BLOG
// LOGIN REQUIRED
// OWNER ONLY
// =====================================================

async function editBlog(blogId) {

    const token =
        localStorage.getItem(
            "travelToken"
        );


    if (!token) {

        alert(
            "Please login to edit your blog."
        );

        return;
    }


    const blogCard =
        document.querySelector(
            `[data-blog-id="${blogId}"]`
        );


    try {

        // =================================================
        // GET BLOG
        // =================================================

        const response =
            await fetch(
                `${API_URL}/blogs/${blogId}`
            );


        const blog =
            await response.json();


        if (
            !response.ok ||
            blog.error
        ) {

            alert(
                blog.error ||
                "Unable to load blog."
            );

            return;
        }


        // =================================================
        // CHECK CURRENT USER
        // =================================================

        const userData =
            localStorage.getItem(
                "travelUser"
            );


        if (!userData) {

            alert(
                "Please login again."
            );

            return;
        }


        const user =
            JSON.parse(userData);


        // =================================================
        // OWNER CHECK
        // =================================================

        if (
            blog.author !==
            user.name
        ) {

            alert(
                "You can edit only your own blog."
            );

            return;
        }


        // =================================================
        // SAVE BLOG POSITION
        // =================================================

        if (blogCard) {

            blogCard.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

        }


        // =================================================
        // CREATE EDIT FORM
        // =================================================

        let editSection =
            document.getElementById(
                "editBlogSection"
            );


        if (editSection) {

            editSection.remove();

        }


        editSection =
            document.createElement(
                "section"
            );


        editSection.id =
            "editBlogSection";


        editSection.style.maxWidth =
            "800px";


        editSection.style.margin =
            "30px auto";


        editSection.style.padding =
            "25px";


        editSection.style.background =
            "#ffffff";


        editSection.style.borderRadius =
            "15px";


        editSection.style.boxShadow =
            "0 4px 15px rgba(0,0,0,0.15)";


        editSection.innerHTML = `

            <div style="
                display:flex;
                justify-content:space-between;
                align-items:center;
                margin-bottom:20px;
            ">

                <h2>
                    ✏️ Edit Your Blog
                </h2>


                <button
                    onclick="closeEditBlog(${blogId})"
                    style="
                        padding:8px 14px;
                        border:none;
                        border-radius:8px;
                        cursor:pointer;
                    "
                >
                    ✖ Close
                </button>

            </div>


            <form id="editBlogForm">


                <input
                    type="text"
                    id="editBlogTitle"
                    value="${escapeHTML(blog.title)}"
                    placeholder="Blog Title"
                    required
                    style="
                        width:100%;
                        padding:12px;
                        margin-bottom:15px;
                    "
                >


                <input
                    type="url"
                    id="editBlogImage"
                    value="${escapeHTML(blog.image)}"
                    placeholder="Image URL"
                    required
                    style="
                        width:100%;
                        padding:12px;
                        margin-bottom:15px;
                    "
                >


                <select
                    id="editBlogCategory"
                    required
                    style="
                        width:100%;
                        padding:12px;
                        margin-bottom:15px;
                    "
                >

                    <option value="beach">
                        Beach
                    </option>

                    <option value="mountain">
                        Mountain
                    </option>

                    <option value="city">
                        City
                    </option>

                    <option value="adventure">
                        Adventure
                    </option>

                    <option value="temple">
                        Temple
                    </option>

                    <option value="travel">
                        Travel
                    </option>

                </select>


                <textarea
                    id="editBlogDescription"
                    placeholder="Description"
                    rows="7"
                    required
                    style="
                        width:100%;
                        padding:12px;
                        margin-bottom:15px;
                    "
                >${escapeHTML(blog.description)}</textarea>


                <button
                    type="submit"
                    style="
                        padding:12px 20px;
                        border:none;
                        border-radius:8px;
                        cursor:pointer;
                    "
                >
                    💾 Save Changes
                </button>


                <button
                    type="button"
                    onclick="closeEditBlog(${blogId})"
                    style="
                        padding:12px 20px;
                        border:none;
                        border-radius:8px;
                        cursor:pointer;
                        margin-left:10px;
                    "
                >
                    Cancel
                </button>


            </form>

        `;


        // =================================================
        // SET CATEGORY
        // =================================================

        document.body.appendChild(
            editSection
        );


        const categorySelect =
            document.getElementById(
                "editBlogCategory"
            );


        categorySelect.value =
            (blog.category || "")
                .toLowerCase();


        // =================================================
        // SCROLL TO EDIT FORM
        // =================================================

        editSection.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });


        // =================================================
        // SUBMIT EDIT FORM
        // =================================================

        const editForm =
            document.getElementById(
                "editBlogForm"
            );


        editForm.addEventListener(
            "submit",
            async function(event) {

                event.preventDefault();


                const updatedData = {

                    title:
                        document
                            .getElementById(
                                "editBlogTitle"
                            )
                            .value
                            .trim(),

                    image:
                        document
                            .getElementById(
                                "editBlogImage"
                            )
                            .value
                            .trim(),

                    category:
                        document
                            .getElementById(
                                "editBlogCategory"
                            )
                            .value,

                    description:
                        document
                            .getElementById(
                                "editBlogDescription"
                            )
                            .value
                            .trim()

                };


                if (
                    !updatedData.title ||
                    !updatedData.image ||
                    !updatedData.category ||
                    !updatedData.description
                ) {

                    alert(
                        "Please fill all fields."
                    );

                    return;
                }


                try {

                    const updateResponse =
                        await fetch(
                            `${API_URL}/blogs/${blogId}`,
                            {

                                method: "PUT",

                                headers: {

                                    "Content-Type":
                                        "application/json",

                                    "Authorization":
                                        `Bearer ${token}`

                                },

                                body:
                                    JSON.stringify(
                                        updatedData
                                    )

                            }
                        );


                    const updateData =
                        await updateResponse.json();


                    if (
                        updateResponse.status === 401
                    ) {

                        localStorage.removeItem(
                            "travelToken"
                        );

                        localStorage.removeItem(
                            "travelUser"
                        );

                        alert(
                            "Login expired. Please login again."
                        );

                        checkUserStatus();

                        return;
                    }


                    if (
                        !updateResponse.ok ||
                        updateData.error
                    ) {

                        alert(
                            updateData.error ||
                            "Unable to update blog."
                        );

                        return;
                    }


                    alert(
                        "Blog updated successfully! 🎉"
                    );


                    // REMOVE EDIT FORM

                    editSection.remove();


                    // RELOAD BLOGS

                    await loadBlogs();


                    // =================================================
                    // RETURN TO SAME BLOG
                    // =================================================

                    const updatedBlog =
                        document.querySelector(
                            `[data-blog-id="${blogId}"]`
                        );


                    if (updatedBlog) {

                        updatedBlog.scrollIntoView({
                            behavior: "smooth",
                            block: "center"
                        });

                    }


                } catch (error) {

                    console.error(
                        "Edit error:",
                        error
                    );


                    alert(
                        "Unable to update blog. Please check backend server."
                    );

                }

            }
        );


    } catch (error) {

        console.error(
            "Edit blog error:",
            error
        );


        alert(
            "Unable to edit blog."
        );

    }

}


// =====================================================
// CLOSE EDIT BLOG
// RETURNS TO SAME BLOG
// =====================================================

function closeEditBlog(blogId) {

    const editSection =
        document.getElementById(
            "editBlogSection"
        );


    if (editSection) {

        editSection.remove();

    }


    // Reload blogs

    loadBlogs().then(() => {

        const blogCard =
            document.querySelector(
                `[data-blog-id="${blogId}"]`
            );


        if (blogCard) {

            blogCard.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

        }

    });

}


// =====================================================
// DELETE BLOG
// LOGIN REQUIRED
// OWNER ONLY
// =====================================================

async function deleteBlog(id) {

    const token =
        localStorage.getItem(
            "travelToken"
        );


    if (!token) {

        alert(
            "Please login to delete a blog."
        );

        return;
    }


    const userData =
        localStorage.getItem(
            "travelUser"
        );


    if (!userData) {

        alert(
            "Please login again."
        );

        return;
    }


    try {

        const user =
            JSON.parse(userData);


        // =================================================
        // GET BLOG FIRST
        // =================================================

        const blogResponse =
            await fetch(
                `${API_URL}/blogs/${id}`
            );


        const blog =
            await blogResponse.json();


        if (
            !blogResponse.ok ||
            blog.error
        ) {

            alert(
                blog.error ||
                "Blog not found."
            );

            return;
        }


        // =================================================
        // OWNER CHECK
        // =================================================

        if (
            blog.author !==
            user.name
        ) {

            alert(
                "You can delete only your own blog."
            );

            return;
        }


        // =================================================
        // CONFIRM
        // =================================================

        const confirmDelete =
            confirm(
                "Are you sure you want to delete your blog?"
            );


        if (!confirmDelete) {

            return;

        }


        // =================================================
        // DELETE
        // =================================================

        const response =
            await fetch(
                `${API_URL}/blogs/${id}`,
                {

                    method: "DELETE",

                    headers: {

                        "Authorization":
                            `Bearer ${token}`

                    }

                }
            );


        const data =
            await response.json();


        if (
            response.status === 401
        ) {

            localStorage.removeItem(
                "travelToken"
            );

            localStorage.removeItem(
                "travelUser"
            );


            alert(
                "Login expired. Please login again."
            );


            checkUserStatus();

            return;
        }


        if (
            !response.ok ||
            data.error
        ) {

            alert(
                data.error ||
                "Unable to delete blog."
            );

            return;
        }


        alert(
            "Blog deleted successfully! 🗑️"
        );


        await loadBlogs();


    } catch (error) {

        console.error(
            "Delete error:",
            error
        );


        alert(
            "Unable to delete blog."
        );

    }

}


// =====================================================
// LIKE BLOG
// LOGIN REQUIRED
// =====================================================

async function likeBlog(button, blogId) {

    const token =
        localStorage.getItem(
            "travelToken"
        );


    if (!token) {

        alert(
            "Please login to like a blog."
        );

        return;
    }


    button.disabled = true;


    try {

        const response =
            await fetch(
                `${API_URL}/blogs/${blogId}/like`,
                {

                    method: "PUT",

                    headers: {

                        "Authorization":
                            `Bearer ${token}`

                    }

                }
            );


        const data =
            await response.json();


        if (
            response.status === 401
        ) {

            localStorage.removeItem(
                "travelToken"
            );

            localStorage.removeItem(
                "travelUser"
            );


            alert(
                "Login expired. Please login again."
            );


            checkUserStatus();

            return;
        }


        if (
            !response.ok ||
            data.error
        ) {

            alert(
                data.error ||
                "Unable to like blog."
            );

            return;
        }


        const countSpan =
            button.querySelector("span");


        if (countSpan) {

            countSpan.innerText =
                data.likes;

        }


    } catch (error) {

        console.error(
            "Like error:",
            error
        );


        alert(
            "Unable to like blog."
        );


    } finally {

        button.disabled = false;

    }

}


// =====================================================
// READ MORE
// =====================================================

async function readMore(blogId) {

    try {

        const response =
            await fetch(
                `${API_URL}/blogs/${blogId}`
            );


        const blog =
            await response.json();


        if (
            !response.ok ||
            blog.error
        ) {

            alert(
                blog.error ||
                "Unable to load blog details."
            );

            return;
        }


        let detailsSection =
            document.getElementById(
                "blogDetails"
            );


        if (!detailsSection) {

            detailsSection =
                document.createElement(
                    "section"
                );


            detailsSection.id =
                "blogDetails";


            detailsSection.style.padding =
                "40px 20px";


            detailsSection.style.maxWidth =
                "900px";


            detailsSection.style.margin =
                "40px auto";


            detailsSection.style.background =
                "#ffffff";


            detailsSection.style.borderRadius =
                "15px";


            detailsSection.style.boxShadow =
                "0 4px 15px rgba(0,0,0,0.15)";


            document.body.appendChild(
                detailsSection
            );

        }


        detailsSection.innerHTML = `

            <div style="
                text-align:right;
                margin-bottom:10px;
            ">

                <button
                    onclick="closeBlogDetails(${blogId})"
                >
                    ✖ Close
                </button>

            </div>


            <img
                src="${escapeHTML(blog.image)}"
                alt="${escapeHTML(blog.title)}"
                style="
                    width:100%;
                    max-height:450px;
                    object-fit:cover;
                    border-radius:12px;
                "
                onerror="
                    this.src='https://images.unsplash.com/photo-1500534623283-312aade485b7'
                "
            >


            <span style="
                display:inline-block;
                margin-top:20px;
                padding:7px 14px;
                background:#eee;
                border-radius:20px;
            ">

                ${escapeHTML(
                    blog.category ||
                    "Travel"
                )}

            </span>


            <h1 style="
                margin-top:15px;
            ">

                ${escapeHTML(
                    blog.title
                )}

            </h1>


            <p>

                ✍️ <strong>By:</strong>

                ${escapeHTML(
                    blog.author ||
                    "Admin"
                )}

            </p>


            <p>

                ❤️ <strong>Likes:</strong>

                ${blog.likes || 0}

            </p>


            <hr>


            <p style="
                line-height:1.8;
                font-size:17px;
                margin-top:20px;
            ">

                ${escapeHTML(
                    blog.description ||
                    ""
                )}

            </p>

        `;


        detailsSection.scrollIntoView({
            behavior: "smooth"
        });


    } catch (error) {

        console.error(
            "Read More error:",
            error
        );


        alert(
            "Unable to load blog details."
        );

    }

}


// =====================================================
// CLOSE BLOG DETAILS
// RETURN TO SAME BLOG
// =====================================================

function closeBlogDetails(blogId) {

    const detailsSection =
        document.getElementById(
            "blogDetails"
        );


    if (detailsSection) {

        detailsSection.remove();

    }


    const blogCard =
        document.querySelector(
            `[data-blog-id="${blogId}"]`
        );


    if (blogCard) {

        blogCard.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    } else {

        const blogsSection =
            document.getElementById(
                "blogs"
            );


        if (blogsSection) {

            blogsSection.scrollIntoView({
                behavior: "smooth"
            });

        }

    }

}


// =====================================================
// SEARCH BLOGS
// =====================================================

function searchBlogs() {

    const searchInput =
        document.getElementById(
            "searchInput"
        );


    if (!searchInput) {

        return;

    }


    const searchText =
        searchInput.value
            .toLowerCase()
            .trim();


    const blogs =
        document.querySelectorAll(
            "#blog-container .blog"
        );


    blogs.forEach(blog => {

        const title =
            blog
                .querySelector("h3")
                ?.innerText
                .toLowerCase() || "";


        const description =
            blog
                .querySelector(
                    ".blog-content p"
                )
                ?.innerText
                .toLowerCase() || "";


        const author =
            blog
                .querySelector(".author")
                ?.innerText
                .toLowerCase() || "";


        if (
            title.includes(searchText) ||
            description.includes(searchText) ||
            author.includes(searchText)
        ) {

            blog.style.display = "";

        } else {

            blog.style.display = "none";

        }

    });

}


// =====================================================
// FILTER BLOGS
// =====================================================

function filterBlogs() {

    const categoryFilter =
        document.getElementById(
            "categoryFilter"
        );


    if (!categoryFilter) {

        return;

    }


    const filter =
        categoryFilter.value
            .toLowerCase();


    const blogs =
        document.querySelectorAll(
            "#blog-container .blog"
        );


    blogs.forEach(blog => {

        const category =
            blog
                .getAttribute(
                    "data-category"
                )
                ?.toLowerCase() || "";


        if (
            filter === "all" ||
            category === filter
        ) {

            blog.style.display = "";

        } else {

            blog.style.display = "none";

        }

    });

}


// =====================================================
// REGISTER USER
// =====================================================

async function registerUser(event) {

    event.preventDefault();


    const name =
        document
            .getElementById(
                "registerName"
            )
            .value
            .trim();


    const email =
        document
            .getElementById(
                "registerEmail"
            )
            .value
            .trim();


    const password =
        document
            .getElementById(
                "registerPassword"
            )
            .value;


    if (
        !name ||
        !email ||
        !password
    ) {

        alert(
            "Please fill all registration fields."
        );

        return;
    }


    try {

        const response =
            await fetch(
                `${API_URL}/register`,
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:
                        JSON.stringify({

                            name:
                                name,

                            email:
                                email,

                            password:
                                password

                        })

                }
            );


        const data =
            await response.json();


        if (
            !response.ok ||
            data.error
        ) {

            alert(
                data.error ||
                "Registration failed."
            );

            return;
        }


        alert(
            "Registration successful! You can now login. 🎉"
        );


        const registerForm =
            document.getElementById(
                "registerForm"
            );


        if (registerForm) {

            registerForm.reset();

        }


    } catch (error) {

        console.error(
            "Registration error:",
            error
        );


        alert(
            "Registration failed. Please check backend server."
        );

    }

}


// =====================================================
// LOGIN USER
// =====================================================

async function loginUser(event) {

    event.preventDefault();


    const email =
        document
            .getElementById(
                "loginEmail"
            )
            .value
            .trim();


    const password =
        document
            .getElementById(
                "loginPassword"
            )
            .value;


    if (
        !email ||
        !password
    ) {

        alert(
            "Please enter email and password."
        );

        return;
    }


    try {

        const response =
            await fetch(
                `${API_URL}/login`,
                {

                    method: "POST",

                    headers: {

                        "Content-Type":
                            "application/json"

                    },

                    body:
                        JSON.stringify({

                            email:
                                email,

                            password:
                                password

                        })

                }
            );


        const data =
            await response.json();


        if (
            !response.ok ||
            data.error
        ) {

            alert(
                data.error ||
                "Login failed."
            );

            return;
        }


        localStorage.setItem(
            "travelUser",
            JSON.stringify(
                data.user
            )
        );


        localStorage.setItem(
            "travelToken",
            data.token
        );


        alert(
            `Welcome ${data.user.name}! Login successful. 🎉`
        );


        const loginForm =
            document.getElementById(
                "loginForm"
            );


        if (loginForm) {

            loginForm.reset();

        }


        checkUserStatus();


        // Reload blogs so owner buttons appear

        await loadBlogs();


    } catch (error) {

        console.error(
            "Login error:",
            error
        );


        alert(
            "Login failed. Please check the backend server."
        );

    }

}


// =====================================================
// CHECK USER LOGIN STATUS
// =====================================================

function checkUserStatus() {

    const status =
        document.getElementById(
            "userStatus"
        );


    if (!status) {

        return;

    }


    const userData =
        localStorage.getItem(
            "travelUser"
        );


    const token =
        localStorage.getItem(
            "travelToken"
        );


    if (
        !userData ||
        !token
    ) {

        status.innerHTML = "";

        return;

    }


    try {

        const user =
            JSON.parse(
                userData
            );


        status.innerHTML = `

            <div style="
                padding:10px;
                text-align:center;
            ">

                👋 Welcome,

                <strong>

                    ${escapeHTML(
                        user.name
                    )}

                </strong>


                <button
                    onclick="logoutUser()"
                    style="
                        margin-left:10px;
                    "
                >

                    Logout

                </button>

            </div>

        `;


    } catch (error) {

        localStorage.removeItem(
            "travelUser"
        );

        localStorage.removeItem(
            "travelToken"
        );

    }

}


// =====================================================
// LOGOUT
// =====================================================

async function logoutUser() {

    const token =
        localStorage.getItem(
            "travelToken"
        );


    try {

        if (token) {

            await fetch(
                `${API_URL}/logout`,
                {

                    method: "POST",

                    headers: {

                        "Authorization":
                            `Bearer ${token}`

                    }

                }
            );

        }

    } catch (error) {

        console.error(
            "Logout error:",
            error
        );

    }


    localStorage.removeItem(
        "travelUser"
    );


    localStorage.removeItem(
        "travelToken"
    );


    alert(
        "Logged out successfully!"
    );


    checkUserStatus();


    // Reload blogs so Edit/Delete disappear

    await loadBlogs();

}


// =====================================================
// ESCAPE HTML
// =====================================================

function escapeHTML(value) {

    if (
        value === null ||
        value === undefined
    ) {

        return "";

    }


    return String(value)

        .replace(
            /&/g,
            "&amp;"
        )

        .replace(
            /</g,
            "&lt;"
        )

        .replace(
            />/g,
            "&gt;"
        )

        .replace(
            /"/g,
            "&quot;"
        )

        .replace(
            /'/g,
            "&#039;"
        );

}
