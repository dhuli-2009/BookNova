
document.addEventListener("DOMContentLoaded", function () {

    const API = "https://booknova-fvbt.onrender.com";

    const tabs = document.querySelectorAll(".tab-btn");
    const sections = document.querySelectorAll(".tab-content");

    // TAB SWITCHING
    tabs.forEach(tab => {
        tab.addEventListener("click", function () {

            tabs.forEach(t => t.classList.remove("active"));
            sections.forEach(s => s.classList.remove("active"));

            this.classList.add("active");

            const section = document.getElementById(
                this.dataset.tab + "Section"
            );

            if (section) {
                section.classList.add("active");
            }
        });
    });

    // AUTO OPEN RESERVED TAB
    const urlParams = new URLSearchParams(window.location.search);

    if (urlParams.get("tab") === "reserved") {

        tabs.forEach(t => t.classList.remove("active"));
        sections.forEach(s => s.classList.remove("active"));

        const reservedTab = document.querySelector(
            '[data-tab="reserved"]'
        );

        const reservedSection = document.getElementById(
            "reservedSection"
        );

        if (reservedTab && reservedSection) {
            reservedTab.classList.add("active");
            reservedSection.classList.add("active");
        }
    }

    // GET LOGGED-IN USER
    async function getUserId() {

        const user = JSON.parse(
            sessionStorage.getItem("booknovaUser") || "{}"
        );

        if (user.user_id) {
            return user.user_id;
        }

        if (!user.email) {
            return null;
        }

        const response = await fetch(`${API}/api/user/lookup`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: user.email
            })
        });

        if (!response.ok) {
            throw new Error("User not found");
        }

        const userData = await response.json();

        user.user_id = userData.user_id;

        sessionStorage.setItem(
            "booknovaUser",
            JSON.stringify(user)
        );

        return userData.user_id;
    }

    // SAFE TEXT
    function safeText(value) {
        const div = document.createElement("div");
        div.textContent = value || "";
        return div.innerHTML;
    }

    // FORMAT DATE
    function formatDate(date) {

        if (!date) {
            return "Not available";
        }

        return new Date(date).toLocaleDateString("en-IN");
    }

    // OPEN BOOK PDF
    function openBookPdf(book) {

        if (!book.pdf_path) {
            alert("PDF file not available!");
            return;
        }

        const path = book.pdf_path
            .replace(/^\/+/, "")
            .split("/")
            .map(part => encodeURIComponent(part))
            .join("/");

        const pdfUrl = new URL(
            "/" + path,
            window.location.origin
        ).href;

        window.open(
            pdfUrl,
            "_blank",
            "noopener,noreferrer"
        );
    }

    // BOOK CARD
    function createBookCard(book, type) {

        const card = document.createElement("div");
        card.className = "library-book-card";

        const title = safeText(book.title);
        const author = safeText(book.author || "Unknown Author");
        const category = safeText(book.category || "General");

        const cover = book.cover_image
            ? `<img src="${safeText(book.cover_image)}" alt="${title}">`
            : `<span>📚</span>`;

        let details = "";
        let status = "";
        let returnButton = "";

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

            returnButton = `
                <button class="return-book-btn">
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
                    Status: ${safeText(book.reservation_status || "Reserved")}
                </p>
            `;
        }

        // HISTORY
        if (type === "history") {

            details = `
                <p class="date-info">
                    📅 Read Date: ${formatDate(book.read_date)}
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

                <h3>${title}</h3>

                <p class="book-author">
                    By ${author}
                </p>

                ${details}

                ${status}

                ${returnButton}

            </div>
        `;

        // OPEN PDF ON COVER OR TITLE CLICK
        if (type === "issued") {

            const coverElement = card.querySelector(".book-cover");
            const titleElement = card.querySelector("h3");

            coverElement.style.cursor = "pointer";
            titleElement.style.cursor = "pointer";

            coverElement.title = "Click to Read Book";
            titleElement.title = "Click to Read Book";

            coverElement.addEventListener("click", function () {
                openBookPdf(book);
            });

            titleElement.addEventListener("click", function () {
                openBookPdf(book);
            });
        }

        // RETURN BOOK BUTTON
        if (type === "issued") {

            const returnBtn = card.querySelector(".return-book-btn");

            returnBtn.addEventListener("click", async function () {

                if (!confirm("Are you sure you want to return this book?")) {
                    return;
                }

                try {

                    const userId = await getUserId();

                    const response = await fetch(
                        `${API}/api/my-library/return`,
                        {
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify({
                                user_id: userId,
                                book_id: book.book_id
                            })
                        }
                    );

                    const result = await response.json();

                    if (!response.ok) {
                        throw new Error(
                            result.error || "Return failed"
                        );
                    }

                    alert("Book returned successfully! 📚");

                    loadMyLibrary();

                } catch (error) {

                    alert(error.message);
                }
            });
        }

        return card;
    }

    // DISPLAY BOOKS
    function displayBooks(sectionId, books, type, message) {

        const section = document.getElementById(sectionId);

        if (!section) {
            return;
        }

        section.innerHTML = "";

        if (!books || books.length === 0) {

            section.innerHTML = `
                <div class="empty-state">

                    <div class="empty-icon">📚</div>

                    <h3>${message}</h3>

                    <p>Your books will appear here.</p>

                </div>
            `;

            return;
        }

        books.forEach(book => {

            section.appendChild(
                createBookCard(book, type)
            );
        });
    }

    // LOAD MY LIBRARY
    async function loadMyLibrary() {

        try {

            const userId = await getUserId();

            if (!userId) {
                throw new Error("Please login first");
            }

            const response = await fetch(
                `${API}/api/my-library/${userId}`
            );

            if (!response.ok) {
                throw new Error("Unable to load library");
            }

            const data = await response.json();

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

            document.querySelectorAll(".tab-content").forEach(section => {

                section.innerHTML = `
                    <div class="empty-state">

                        <h3>Unable to Load Books</h3>

                        <p>${safeText(error.message)}</p>

                    </div>
                `;
            });
        }
    }

    // LOAD LIBRARY
    loadMyLibrary();

});
