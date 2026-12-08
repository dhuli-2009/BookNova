
const params = new URLSearchParams(window.location.search);

const book = {
    book_id: params.get("book_id"),
    title: params.get("title") || "Dracula",
    author: params.get("author") || "Bram Stoker",
    category: params.get("category") || "Horror & Fiction",
    icon: params.get("icon") || "🧛",
    file: params.get("pdf") || ""
};
    console.log("Selected Book ID:", book.book_id);
// Display book details

document.getElementById("bookTitle").textContent = book.title;

document.getElementById("bookAuthor").textContent =
    "By " + book.author;

document.getElementById("bookCategory").textContent =
    book.category;

document.getElementById("bookIcon").textContent =
    book.icon;


// Issue Book

async function issueBook() {
    const user = JSON.parse(
        sessionStorage.getItem("booknovaUser") || "{}"
    );

    const userId = user.user_id || user.userId;

    if (!userId) {
        alert("Please login first!");
        return;
    }

    if (!book.book_id) {
        alert("Book ID not found!");
        return;
    }

    try {
        const response = await fetch(
            "http://localhost:3001/api/my-library/issue",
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
            alert(result.error || "Unable to issue book");
            return;
        }

        alert("Book issued successfully! 📚");

    } catch (error) {
        console.error("Issue Book Error:", error);
        alert("Server connection failed!");
    }
}

// Add Favourite

function addFavourite() {

    let favouriteBooks =
        JSON.parse(localStorage.getItem("favouriteBooks")) || [];

    const alreadyFavourite = favouriteBooks.some(
        item => item.title === book.title
    );

    if (alreadyFavourite) {
        alert("This book is already in your favourites!");
        return;
    }

    favouriteBooks.push(book);

    localStorage.setItem(
        "favouriteBooks",
        JSON.stringify(favouriteBooks)
    );

    alert("Added to favourites! ❤️");
}
