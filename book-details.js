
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


const API = "https://booknova-fvbt.onrender.com";
// ISSUE BOOK
async function issueBook() {
    const user = JSON.parse(
        sessionStorage.getItem("booknovaUser") || "{}"
    );

    if (!user.email) {
        alert("Please login first!");
        return;
    }

    if (!book.book_id) {
        alert("Book ID not found!");
        return;
    }

    try {
        // Get MySQL User ID
        const lookupResponse = await fetch(
            `${API}/api/user/lookup`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: user.email
                })
            }
        );

        const userData = await lookupResponse.json();

        if (!lookupResponse.ok || !userData.user_id) {
            alert("User not found in database!");
            return;
        }

        // Issue Book
        const response = await fetch(
            `${API}/api/issue-book`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    user_id: userData.user_id,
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


// ADD FAVOURITE
async function addFavourite() {
    const user = JSON.parse(
        sessionStorage.getItem("booknovaUser") || "{}"
    );

    if (!user.email) {
        alert("Please login first!");
        return;
    }

    if (!book.book_id) {
        alert("Book ID not found!");
        return;
    }

    try {
        const lookupResponse = await fetch(
            `${API}/api/user/lookup`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email: user.email
                })
            }
        );

        const userData = await lookupResponse.json();

        if (!lookupResponse.ok || !userData.user_id) {
            alert("User not found in database!");
            return;
        }

        const response = await fetch(
            `${API}/api/favourite`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    user_id: userData.user_id,
                    book_id: book.book_id
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            alert(result.error || "Unable to add favourite");
            return;
        }

        alert("Added to favourites! ❤️");

    } catch (error) {
        console.error("Favourite Error:", error);
        alert("Server connection failed!");
    }
}


// RESERVE BOOK
// Reservation backend is not implemented yet.

async function reserveBook() {
    const user = JSON.parse(
        sessionStorage.getItem("booknovaUser") || "{}"
    );

    if (!user.email) {
        alert("Please login first!");
        return;
    }

    if (!book.book_id) {
        alert("Book ID not found!");
        return;
    }

    try {
        // Get User ID
        const lookupResponse = await fetch(`${API}/api/user/lookup`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: user.email
            })
        });

        const userData = await lookupResponse.json();

        if (!lookupResponse.ok || !userData.user_id) {
            alert(userData.error || "User not found!");
            return;
        }

        // Reserve Book
        const response = await fetch(`${API}/api/reserve-book`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                user_id: userData.user_id,
                book_id: book.book_id
            })
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.error || "Unable to reserve book");
            return;
        }

        alert("Book reserved successfully! 📚");

    } catch (error) {
        console.error("Reserve Book Error:", error);
        alert("Server connection failed!");
    }
}
