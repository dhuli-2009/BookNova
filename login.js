
import { initializeApp } from
"https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

<<<<<<< HEAD

=======
import {
    getAuth,
    GoogleAuthProvider,
    signInWithPopup
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
>>>>>>> f4d87200c4a19a70a8764c52502d17da0b540224
// BookNova Firebase Configuration
const firebaseConfig = {
    apiKey: "AIzaSyB9Fxj1dX1pHNRQbYNI6fIm4aTOC2Qe6hA",
    authDomain: "booknova-b49ae.firebaseapp.com",
    projectId: "booknova-b49ae",
    storageBucket: "booknova-b49ae.firebasestorage.app",
    messagingSenderId: "990019812270",
    appId: "1:990019812270:web:2fab81904454314b63e63f",
    measurementId: "G-QQ3DXZRDD5"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();

<<<<<<< HEAD
// Native Android Google Login Callback
window.bookNovaNativeGoogleLogin = async function(idToken) {
=======
// Google Login
async function googleLogin() {

    if (window.BookNovaAndroid) {
        window.BookNovaAndroid.startGoogleLogin();
        return;
    }

>>>>>>> f4d87200c4a19a70a8764c52502d17da0b540224
    const message = document.getElementById("message");
    const button = document.getElementById("googleBtn");
    try {
        const credential = GoogleAuthProvider.credential(idToken);

        const result = await signInWithCredential(auth, credential);
        const user = result.user;

        sessionStorage.setItem("booknovaUser", JSON.stringify({
            uid: user.uid,
            name: user.displayName,
            email: user.email,
            photo: user.photoURL
        }));

        message.style.color = "green";
        message.textContent = "Google Login Successful!";

        setTimeout(() => {
            window.location.href = "./home.html";
        }, 1000);

    } catch (error) {
        console.error("Native Google Login Error:", error);

        message.style.color = "red";
        message.textContent = "Google Login Failed: " + error.message;

    } finally {
        button.disabled = false;
    }
};

// Google Login
async function googleLogin() {
    async function googleLogin() {

    const message = document.getElementById("message");
    const button = document.getElementById("googleBtn");

    if (
        window.BookNovaAndroid &&
        typeof window.BookNovaAndroid.startGoogleLogin === "function"
    ) {
        button.disabled = true;
        message.style.color = "blue";
        message.textContent = "Connecting to Google...";
        window.BookNovaAndroid.startGoogleLogin();
        return;
    }

    try {
        button.disabled = true;
    try {
        button.disabled = true;
        message.style.color = "blue";
        message.textContent = "Connecting to Google...";

        provider.setCustomParameters({
            prompt: "select_account"
        });

        const result = await signInWithPopup(auth, provider);

        const user = result.user;

        sessionStorage.setItem("booknovaUser", JSON.stringify({
            uid: user.uid,
            name: user.displayName,
            email: user.email,
            photo: user.photoURL
        }));

        message.style.color = "green";
        message.textContent = "Google Login Successful!";

        setTimeout(() => {
            window.location.href = "./home.html";
        }, 1000);

    } catch (error) {
        console.error("Firebase Error Code:", error.code);
        console.error("Firebase Error Message:", error.message);

        message.style.color = "red";

        switch (error.code) {
            case "auth/unauthorized-domain":
                message.textContent =
                    "This website domain is not authorized in Firebase.";
                break;

            case "auth/popup-blocked":
                message.textContent =
                    "Google popup was blocked. Allow popups in your browser.";
                break;

            case "auth/popup-closed-by-user":
                message.textContent =
                    "Google Login was cancelled.";
                break;

            case "auth/operation-not-allowed":
                message.textContent =
                    "Google Login is not enabled in Firebase.";
                break;

            default:
                message.textContent =
                    "Google Login Failed: " + error.message;
        }

    } finally {
        button.disabled = false;
    }
}

// Password visibility
function togglePassword() {
    const password = document.getElementById("password");

    password.type =
        password.type === "password" ? "text" : "password";
}

window.togglePassword = togglePassword;

// Attach Google button
document.getElementById("googleBtn")
    .addEventListener("click", googleLogin);

// Existing email/password login
document.getElementById("loginBtn")
    .addEventListener("click", login);

async function login() {
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("message");

    if (!email || !password) {
        message.style.color = "red";
        message.textContent = "Please enter email and password.";
        return;
    }

    try {
        const response = await fetch(
            "https://booknova.onrender.com/api/login",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, password })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || "Login failed");
        }

        sessionStorage.setItem(
    "booknovaUser",
    JSON.stringify(result.user)
);

if ("Notification" in window &&
    Notification.permission === "granted") {
    new Notification("BookNova", {
        body: "Successfully Logged In! Welcome to BookNova."
    });
}

setTimeout(() => {
    window.location.href = "./home.html";
}, 1500);

    } catch (error) {
        message.style.color = "red";
        message.textContent = error.message;
    }
}
window.bookNovaNativeGoogleLogin = async function(idToken) {

    const message = document.getElementById("message");
    const button = document.getElementById("googleBtn");

    try {
        const credential = GoogleAuthProvider.credential(idToken);

        const result = await signInWithCredential(auth, credential);

        const user = result.user;

        const userData = {
            uid: user.uid,
            name: user.displayName,
            email: user.email,
            photo: user.photoURL
        };

        sessionStorage.setItem("booknovaUser", JSON.stringify(userData));
        localStorage.setItem("booknovaUser", JSON.stringify(userData));

        message.style.color = "green";
        message.textContent = "Google Login Successful!";

        button.disabled = false;

        setTimeout(() => {
            window.location.href = "./home.html";
        }, 1000);

    } catch (error) {

        console.error("Native Google Login Error:", error);

        message.style.color = "red";
        message.textContent = error.message;

        button.disabled = false;
    }
};