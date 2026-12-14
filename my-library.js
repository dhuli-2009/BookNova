
document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    const API = "https://booknova-fvbt.onrender.com";
    const USER_KEY = "booknovaUser";

    const tabs = document.querySelectorAll(".tab-btn");
    const sections = document.querySelectorAll(".tab-content");

    // SAFE TEXT
    function safeText(value) {
        return String(value ?? "")
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;")
            .replaceAll('"', "&quot;")
            .replaceAll("'", "&#039;");
    }

    // FORMAT DATE
    function formatDate(value) {
        if (!value) return "Not available";

        const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);

        const date = match
            ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
            : new Date(value);

        if (Number.isNaN(date.getTime())) return safeText(value);

        return date.toLocaleDateString("en-IN");
    }

    // API RESPONSE
    async function readResponse(response) {
        const text = await response.text();
        let data = {};

        try {
            data = text ? JSON.parse(text) : {};
        } catch {
            throw new Error(`Invalid server response (HTTP ${response.status})`);
        }

        if (!response.ok) {
            throw new Error(
                data.error || data.message || `Request failed (${response.status})`
            );
        }

        return data;
    }

    // API REQUEST
    async function apiRequest(endpoint, options = {}) {
        const response = await fetch(`${API}${endpoint}`, {
            ...options,
            headers: {
                ...(options.headers || {}),
                ...(options.body
                    ? { "Content-Type": "application/json" }
                    : {})
            }
        });

        return readResponse(response);
    }

    // GET LOGGED-IN USER
    function readStoredUser() {
        try {
            return JSON.parse(sessionStorage.getItem(USER_KEY) || "{}");
        } catch {
            return {};
        }
    }

    async function getUserId() {
        const user = readStoredUser();

        if (user.user_id || user.id) {
            return user.user_id || user.id;
        }

        if (!user.email) {
            throw new Error("Please login first.");
        }

        const result = await apiRequest("/api/user/lookup", {
            method: "POST",
            body: JSON.stringify({ email: user.email })
        });

        if (!result.user_id) {
            throw new Error("User ID not found.");
        }

        user.user_id = result.user_id;

        sessionStorage.setItem(USER_KEY, JSON.stringify(user));

        return result.user_id;
    }

    // TAB SWITCHING
    function activateTab(tabName) {
        tabs.forEach(tab => {
            const active = tab.dataset.tab === tabName;

            tab.classList.toggle("active", active);
            tab.setAttribute("aria-selected", active ? "true" : "false");
        });

        sections.forEach(section => {
            section.classList.toggle(
                "active",
                section.id === `${tabName}Section`
            );
        });
    }

    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            activateTab(tab.dataset.tab);
        });
    });

    // AUTO OPEN RESERVED TAB
    const requestedTab = new URLSearchParams(window.location.search).get("tab");

    if (["issued", "reserved", "history", "favourites"].includes(requestedTab)) {
        activateTab(requestedTab);
    }

    // OPEN BOOK PDF
    function openBookPdf(book) {
        const pdfPath = String(book.pdf_path || "").trim();

        if (!pdfPath) {
            alert("PDF file not available!");
            return;
        }

        let pdfUrl;

        if (/^https?:\/\//i.test(pdfPath)) {
            pdfUrl = pdfPath;
        } else {
            const cleanPath = pdfPath
                .replace(/\\/g, "/")
                .replace(/^\/+/, "")
                .split("/")
                .map(part => encodeURIComponent(part))
                .join("/");

            pdfUrl = `${API}/${cleanPath}`;
        }

        const newWindow = window.open(pdfUrl, "_blank");

        if (!newWindow) {
            alert("Please allow pop-ups to open the PDF.");
            return;
        }

        newWindow.opener = null;
    }

    // CREATE BOOK CARD
    function createBookCard(book, type) {
        const card = document.createElement("div");
        card.className = "library-book-card";

        const titleText = book.title || "Untitled Book";
        const title = safeText(titleText);
        const author = safeText(
            book.author || book.author_name || "Not specified"
        );
        const category = safeText(book.category || "General");

        let cover = `<span>📚</span>`;

        if (book.cover_image) {
            const image = document.createElement("img");

            image.src = book.cover_image;
            image.alt = titleText;
            image.loading = "lazy";

            image.onerror = () => {
                image.replaceWith(
                    Object.assign(document.createElement("span"), {
                        textContent: "📚"
                    })
                );
            };

            cover = image.outerHTML;
        }

        let details = "";
        let status = "";
        let actions = "";

        // ISSUED BOOK
        if (type === "issued") {
            details = `
                <p class="date-info">
                    📅 Issue Date: ${formatDate(book.issue_date)}
                </p>

                <p class="date-info">
                    📅 Due Date: ${formatDate(book.due_date)}
                </p>
            `;

            status = `
                <span class="status-badge remaining">
                    Currently Issued
                </span>
            `;

            actions = `
                <button type="button" class="return-book-btn">
                    ↩ Return Book
                </button>
            `;
        }

        // RESERVED BOOK
        if (type === "reserved") {
            details = `
                <p class="date-info">
                    📅 Reserved: ${formatDate(book.reservation_date)}
                </p>

                <p class="date-info">
                    Status: ${safeText(
                        book.status || book.reservation_status || "Reserved"
                    )}
                </p>
            `;
        }

        // HISTORY
        if (type === "history") {
            details = `
                <p class="date-info">
                    📅 Read Date: ${formatDate(
                        book.read_date || book.issue_date
                    )}
                </p>

                <p class="date-info">
                    Status: ${safeText(book.status || "Returned")}
                </p>
            `;
        }

        // FAVOURITES
        if (type === "favourites") {
            details = `
                <p class="date-info">
                    Category: ${category}
                </p>

                <p class="date-info">
                    ❤️ Favourite Book
                </p>
            `;
        }

        card.innerHTML = `
            <div class="book-cover cover-blue">
                ${cover}
            </div>

            <div class="book-info">
                <h3 class="library-book-title">${title}</h3>

                <p class="book-author">
                    By ${author}
                </p>

                ${details}
                ${status}
                ${actions}
            </div>
        `;

        // OPEN PDF ON COVER OR TITLE CLICK
        if (book.pdf_path) {
            const coverElement = card.querySelector(".book-cover");
            const titleElement = card.querySelector(".library-book-title");

            [coverElement, titleElement].forEach(element => {
                element.style.cursor = "pointer";
                element.title = "Click to Read Book";

                element.addEventListener("click", () => {
                    openBookPdf(book);
                });
            });
        }

        // RETURN BOOK
        if (type === "issued") {
            const returnButton = card.querySelector(".return-book-btn");

            returnButton.addEventListener("click", async () => {
                if (!book.book_id) {
                    alert("Book ID not found.");
                    return;
                }

                if (!confirm(`Are you sure you want to return "${titleText}"?`)) {
                    return;
                }

                returnButton.disabled = true;
                returnButton.textContent = "Returning...";

                try {
                    const userId = await getUserId();

                    await apiRequest("/api/my-library/return", {
                        method: "POST",
                        body: JSON.stringify({
                            user_id: userId,
                            book_id: book.book_id
                        })
                    });

                    alert("Book returned successfully!");

                    await loadMyLibrary();

                } catch (error) {
                    alert(error.message);

                    returnButton.disabled = false;
                    returnButton.textContent = "↩ Return Book";
                }
            });
        }

        return card;
    }

    // DISPLAY BOOKS
    function displayBooks(sectionId, books, type, message) {
        const section = document.getElementById(sectionId);

        if (!section) return;

        section.innerHTML = "";

        if (!Array.isArray(books) || books.length === 0) {
            section.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📚</div>
                    <h3>${safeText(message)}</h3>
                    <p>Your books will appear here.</p>
                </div>
            `;

            return;
        }

        books.forEach(book => {
            section.appendChild(createBookCard(book, type));
        });
    }

    // SHOW ERROR
    function showLoadError(message) {
        sections.forEach(section => {
            section.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">⚠️</div>

                    <h3>Unable to Load Books</h3>

                    <p>${safeText(message)}</p>

                    <button type="button" class="retry-library-btn">
                        Try Again
                    </button>
                </div>
            `;

            section.querySelector(".retry-library-btn")
                .addEventListener("click", loadMyLibrary);
        });
    }

    // LOAD MY LIBRARY FROM DATABASE
    async function loadMyLibrary() {
        sections.forEach(section => {
            section.innerHTML = `
                <div class="empty-state">
                    <h3>Loading your library...</h3>
                    <p>Please wait.</p>
                </div>
            `;
        });

        try {
            const userId = await getUserId();

            const data = await apiRequest(
                `/api/my-library/${encodeURIComponent(userId)}`
            );

            displayBooks(
                "issuedSection",
                data.issued,
                "issued",
                "No Issued Books"
            );

            displayBooks(
                "reservedSection",
                data.reserved,
                "reserved",
                "No Reserved Books"
            );

            displayBooks(
                "historySection",
                data.history,
                "history",
                "No Reading History"
            );

            displayBooks(
                "favouritesSection",
                data.favourites,
                "favourites",
                "No Favourite Books"
            );

        } catch (error) {
            console.error("My Library Error:", error);
            showLoadError(error.message || "Unable to load library.");
        }
    }

    // INITIAL LOAD
    loadMyLibrary();

});
