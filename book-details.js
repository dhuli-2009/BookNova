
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

    if (!user.email) {
        alert("Please login first!");
        return;
    }

    if (!book.book_id) {
        alert("Book ID not found!");
        return;
    }

    try {
        // Get MySQL user ID using email
        const lookupResponse = await fetch(
            "http://localhost:3001/api/user/lookup",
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

        // Issue book
        const response = await fetch(
            "http://localhost:3001/api/my-library/issue",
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


// Add Favourite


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
        // Get MySQL User ID
        const lookupResponse = await fetch(
            "http://localhost:3001/api/user/lookup",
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

        // Add Favourite to Database
        const response = await fetch(
            "http://localhost:3001/api/my-library/favourite",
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
async function reserveBook() {
    try {
        const user = JSON.parse(sessionStorage.getItem("booknovaUser"));

        if (!user || !user.email) {
            alert("Please login first!");
            return;
        }

        if (!book.book_id) {
            alert("Book ID not found!");
            return;
        }

        // Get MySQL User ID
        const userResponse = await fetch("http://localhost:3001/api/user/lookup", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email: user.email })
        });

        const userData = await userResponse.json();

        if (!userResponse.ok) {
            throw new Error(userData.error || "User not found");
        }

        // Reserve Book
        const response = await fetch("http://localhost:3001/api/my-library/reserve", {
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
            throw new Error(result.error || "Reservation failed");
        }

        alert("Book reserved successfully! 📚");

    } catch (error) {
        alert(error.message);
    }
}