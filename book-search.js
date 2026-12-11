
const searchInput = document.getElementById("searchInput");
const clearSearch = document.getElementById("clearSearch");
const categoryButtons = document.getElementById("categoryButtons");
const bookGrid = document.getElementById("bookGrid");
const bookCount = document.getElementById("bookCount");
const noBooks = document.getElementById("noBooks");
const viewAllBtn = document.getElementById("viewAllBtn");

// LOAD LOGGED-IN USER PROFILE
const profileAvatar = document.getElementById("profileAvatar");

function loadUserProfile() {

    const user = JSON.parse(
        sessionStorage.getItem("booknovaUser") || "null"
    );

    if (!user || !profileAvatar) return;

    const name = user.name || user.email || "Reader";

    if (user.photo) {

        const img = document.createElement("img");

        img.src = user.photo;
        img.alt = "Profile Photo";

        img.style.width = "100%";
        img.style.height = "100%";
        img.style.borderRadius = "50%";
        img.style.objectFit = "cover";

        profileAvatar.replaceChildren(img);

    } else {

        profileAvatar.textContent =
            name.charAt(0).toUpperCase();

    }
}

loadUserProfile();

let allBooks = [];
let selectedCategory = "All Books";

const API = "https://booknova-fvbt.onrender.com";

const categoryEmojis = {
    "Food & Drinks": "🍹",
    "Love Story": "❤️",
    "Birds & Nature": "🐦",
    "Psychology": "🧠",
    "Horror": "👻"
};

// LOAD BOOKS
async function loadBooks() {
    try {
        const response = await fetch(`${API}/api/books`);

        if (!response.ok) {
            throw new Error("Failed to load books");
        }

        const books = await response.json();

        allBooks = books.map(book => ({
            ...book,
            pdf: book.pdf_path || "",
            book_id: book.book_id
        }));

        console.log("Books Loaded:", allBooks);

        displayBooks();

    } catch (error) {
        console.error("Load Books Error:", error);
    }
}

// CATEGORY FILTER
categoryButtons.addEventListener("click", function(event) {
    const button = event.target.closest("button[data-category]");

    if (!button) return;

    selectedCategory = button.dataset.category;

    document.querySelectorAll(".category-buttons button").forEach(btn => {
        btn.classList.toggle("active", btn === button);
    });

    displayBooks();
});

// DISPLAY BOOKS
function displayBooks() {

    const searchText = searchInput.value.toLowerCase().trim();

    const filteredBooks = allBooks.filter(book => {

        const categoryMatch =
            selectedCategory === "All Books" ||
            book.category === selectedCategory;

        const searchMatch =
            (book.title || "").toLowerCase().includes(searchText) ||
            (book.category || "").toLowerCase().includes(searchText);

        return categoryMatch && searchMatch;
    });

    bookGrid.innerHTML = "";

    bookCount.textContent = `${filteredBooks.length} books shown`;

    noBooks.style.display =
        filteredBooks.length === 0 ? "block" : "none";

    filteredBooks.forEach(book => {

        const card = document.createElement("article");
        card.className = "book-card";

        // OPEN BOOK DETAILS
        card.addEventListener("click", (event) => {

            if (event.target.closest("button, a")) {
                return;
            }

            const params = new URLSearchParams({
                book_id: book.book_id,
                title: book.title,
                author: book.author || "Unknown Author",
                category: book.category,
                pdf: book.pdf,
                icon: categoryEmojis[book.category] || "📘"
            });

            window.location.href =
                "./book-details.html?" + params.toString();
        });

        // BOOK COVER
        const cover = document.createElement("div");
        cover.className = "book-cover";

        const emoji = document.createElement("div");
        emoji.className = "book-emoji";
        emoji.textContent = categoryEmojis[book.category] || "📘";

        const coverTitle = document.createElement("h3");
        coverTitle.textContent = book.title;

        const coverCategory = document.createElement("p");
        coverCategory.textContent = book.category;

        cover.append(emoji, coverTitle, coverCategory);

        // BOOK DETAILS
        const details = document.createElement("div");
        details.className = "book-details";

        const title = document.createElement("h3");
        title.textContent = book.title;

        const description = document.createElement("p");
        description.textContent = "By Open PDF for book details";

        const category = document.createElement("p");
        category.textContent = "Category: " + book.category;

        details.append(title, description, category);

        // ACTIONS
        const actions = document.createElement("div");
        actions.className = "book-actions";

        const available = document.createElement("span");
        available.className = "available";
        available.textContent = "✓ Available";

        const actionButtons = document.createElement("div");
        actionButtons.className = "action-buttons";

        // FAVOURITE BUTTON
        const favorite = document.createElement("button");
        favorite.className = "favorite-btn";
        favorite.type = "button";
        favorite.textContent = "♡";
        favorite.title = "Add to My Library Favourites";

        // CHECK OLD LOCAL FAVOURITES
        const favorites = JSON.parse(
            localStorage.getItem("bookNovaFavorites") || "[]"
        );

        if (favorites.includes(book.pdf)) {
            favorite.classList.add("active");
            favorite.textContent = "♥";
        }

        // ADD TO DATABASE FAVOURITES
        favorite.addEventListener("click", async function(event) {
    event.stopPropagation();

    try {
        const user = JSON.parse(sessionStorage.getItem("booknovaUser"));

        if (!user || !user.email) {
            alert("Please login first!");
            return;
        }

        const userResponse = await fetch(`${API}/api/user/lookup`, {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({email: user.email})
        });

        const userData = await userResponse.json();

        if (!userResponse.ok) {
            throw new Error(userData.error || "User not found");
        }

        const isFavourite = favorite.classList.contains("active");

        const response = await fetch(`${API}/api/my-library/favourite`, {
            method: isFavourite ? "DELETE" : "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                user_id: userData.user_id,
                book_id: book.book_id
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Favourite action failed");
        }

        if (isFavourite) {
            favorite.classList.remove("active");
            favorite.textContent = "♡";
            alert("Book removed from Favourites!");
        } else {
            favorite.classList.add("active");
            favorite.textContent = "♥";
            alert("Book added to Favourites! ❤️");
        }

    } catch (error) {
        alert(error.message);
    }
});
        // OPEN PDF BUTTON
        const openPDF = document.createElement("a");
        openPDF.className = "open-pdf";
        openPDF.textContent = "Open PDF";
        openPDF.href = book.pdf;
        openPDF.target = "_blank";
        openPDF.rel = "noopener";

        // ADD ELEMENTS
        actionButtons.append(favorite, openPDF);
        actions.append(available, actionButtons);

        card.append(cover, details, actions);
        bookGrid.appendChild(card);
    });
}

// SEARCH
searchInput.addEventListener("input", displayBooks);

// CLEAR SEARCH
clearSearch.addEventListener("click", () => {
    searchInput.value = "";
    displayBooks();
});

// VIEW ALL BOOKS
viewAllBtn.addEventListener("click", () => {

    selectedCategory = "All Books";

    document.querySelectorAll(".category-buttons button").forEach(btn => {
        btn.classList.toggle(
            "active",
            btn.dataset.category === "All Books"
        );
    });

    searchInput.value = "";
    displayBooks();
});

// START
document.addEventListener("DOMContentLoaded", () => {
    loadBooks();
});
