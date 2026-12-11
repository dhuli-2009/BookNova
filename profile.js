
const translations = {
    en: {
        user: "User",
        notAvailable: "Not Available",
        notAdded: "Not Added",
        logoutConfirm: "Are you sure you want to logout?",
        logoutSuccess: "Logged out successfully!"
    },
    hi: {
        user: "उपयोगकर्ता",
        notAvailable: "उपलब्ध नहीं",
        notAdded: "जोड़ा नहीं गया",
        logoutConfirm: "क्या आप लॉगआउट करना चाहते हैं?",
        logoutSuccess: "सफलतापूर्वक लॉगआउट हो गया!"
    },
    gu: {
        user: "વપરાશકર્તા",
        notAvailable: "ઉપલબ્ધ નથી",
        notAdded: "ઉમેરાયેલ નથી",
        logoutConfirm: "શું તમે લૉગઆઉટ કરવા માંગો છો?",
        logoutSuccess: "સફળતાપૂર્વક લૉગઆઉટ થયું!"
    }
};

document.addEventListener("DOMContentLoaded", function () {

    // =========================
    // USER DETAILS
    // =========================
    const user = JSON.parse(sessionStorage.getItem("booknovaUser") || "{}");
    const API = "https://booknova-fvbt.onrender.com";

    const userName = document.getElementById("userName");
    const userEmail = document.getElementById("userEmail");
    const userAvatar = document.getElementById("userAvatar");

    // LANGUAGE
    let currentLanguage = localStorage.getItem("booknovaLanguage") || "en";

    if (!translations[currentLanguage]) {
        currentLanguage = "en";
    }

    // =========================
    // PERSONAL DETAILS
    // =========================
    function updatePersonalDetails() {

        const t = translations[currentLanguage];

        const detailName = document.getElementById("detailName");
        const detailUserId = document.getElementById("detailUserId");
        const detailEmail = document.getElementById("detailEmail");
        const detailMobile = document.getElementById("detailMobile");
        const detailRole = document.getElementById("detailRole");

        if (detailName)
            detailName.textContent = user.full_name || user.name || t.notAvailable;

        if (detailUserId)
            detailUserId.textContent = user.user_id || user.uid || t.notAvailable;

        if (detailEmail)
            detailEmail.textContent = user.email || t.notAvailable;

        if (detailMobile)
            detailMobile.textContent = user.phone || user.mobile || t.notAdded;

        if (detailRole)
            detailRole.textContent = user.role || t.user;
    }

    // =========================
    // APPLY LANGUAGE
    // =========================
    function applyLanguage(lang) {

        if (!translations[lang]) lang = "en";

        currentLanguage = lang;
        const t = translations[lang];

        document.querySelectorAll("[data-lang]").forEach(element => {
            const key = element.dataset.lang;

            if (t[key]) {
                element.textContent = t[key];
            }
        });

        document.querySelectorAll("[data-lang-placeholder]").forEach(element => {
            const key = element.dataset.langPlaceholder;

            if (t[key]) {
                element.placeholder = t[key];
            }
        });

        if (userName)
            userName.textContent = user.full_name || user.name || t.user;

        if (userEmail)
            userEmail.textContent = user.email || t.notAvailable;

        updatePersonalDetails();

        document.documentElement.lang = lang;
        localStorage.setItem("booknovaLanguage", lang);
    }

    applyLanguage(currentLanguage);

    // =========================
    // PASSWORD VISIBILITY
    // =========================
    document.querySelectorAll(".toggle-password").forEach(button => {

        button.addEventListener("click", function () {

            const input = document.getElementById(this.dataset.target);

            if (!input) return;

            if (input.type === "password") {
                input.type = "text";
                this.textContent = "🙈";
            } else {
                input.type = "password";
                this.textContent = "👁️";
            }
        });
    });

    // =========================
    // MODALS
    // =========================
    const modalIds = [
        "settingsModal",
        "notificationsModal",
        "darkModeModal",
        "languageModal",
        "personalModal",
        "passwordModal",
        "privacyModal",
        "aboutModal",
        "readingStatisticsModal"
    ];

    function closeModal(id) {

        const modal = document.getElementById(id);

        if (modal) {
            modal.classList.remove("show");
        }
    }

    modalIds.forEach(id => {

        const modal = document.getElementById(id);

        if (modal) {

            modal.addEventListener("click", function (event) {

                if (event.target === modal) {
                    modal.classList.remove("show");
                }
            });
        }
    });

    // =========================
    // READING STATISTICS
    // =========================
    async function loadReadingStatistics(openModal = false) {

        try {

            if (!user.email) {
                console.log("User email not found. Please login.");
                return;
            }

            // GET USER ID
            const userResponse = await fetch(`${API}/api/user/lookup`, {

                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email: user.email
                })
            });

            const userData = await userResponse.json();

            if (!userResponse.ok) {
                throw new Error(userData.error || "User not found");
            }

            // GET MY LIBRARY DATA
            const response = await fetch(
                `${API}/api/my-library/${userData.user_id}`
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to load statistics");
            }

            console.log("MY LIBRARY API DATA:", data);

            // GET ARRAYS
            const history = Array.isArray(data.history) ? data.history : [];
            const issued = Array.isArray(data.issued) ? data.issued : [];
            const favourites = Array.isArray(data.favourites) ? data.favourites : [];

            // ACTUAL DATABASE COUNTS
            const booksRead = history.length;
            const currentlyIssued = issued.length;
            const favouriteBooks = favourites.length;

            const booksIssued = booksRead + currentlyIssued;

            // UPDATE PROFILE CARDS
            const statIssued = document.getElementById("statIssued");
            const statFavourites = document.getElementById("statFavourites");
            const statBooksRead = document.getElementById("statBooksRead");

            if (statIssued)
                statIssued.textContent = currentlyIssued;

            if (statFavourites)
                statFavourites.textContent = favouriteBooks;

            if (statBooksRead)
                statBooksRead.textContent = booksRead;

            // =========================
            // MONTHLY READING GOAL
            // =========================
            const monthlyGoal = 10;
            const today = new Date();

            const booksReadThisMonth = history.filter(book => {

                if (!book.read_date) return false;

                const readDate = new Date(book.read_date);

                return (
                    readDate.getMonth() === today.getMonth() &&
                    readDate.getFullYear() === today.getFullYear()
                );

            }).length;

            const remainingBooks = Math.max(
                0,
                monthlyGoal - booksReadThisMonth
            );

            const monthlyProgress = Math.min(
                100,
                Math.round((booksReadThisMonth / monthlyGoal) * 100)
            );

            const readingGoalText = document.getElementById("readingGoalText");
            const remainingBooksElement = document.getElementById("remainingBooks");
            const monthlyGoalFill = document.getElementById("monthlyGoalFill");

            if (readingGoalText) {
                readingGoalText.textContent =
                    `${booksReadThisMonth} / ${monthlyGoal} Books Completed`;
            }

            if (remainingBooksElement) {
                remainingBooksElement.textContent =
                    `${remainingBooks} Books Remaining`;
            }

            if (monthlyGoalFill) {
                monthlyGoalFill.style.width = monthlyProgress + "%";
            }

            // =========================
            // ACHIEVEMENT
            // =========================
            let achievement = "Start reading to unlock your achievement!";

            if (booksReadThisMonth >= 10) {
                achievement = "🏆 Reading Champion – Monthly Goal Completed!";
            } else if (booksReadThisMonth >= 5) {
                achievement = "🌟 Book Lover – 5 Books Completed!";
            } else if (booksReadThisMonth >= 1) {
                achievement = "📖 Active Reader – Keep it up!";
            }

            const readingAchievement =
                document.getElementById("readingAchievement");

            if (readingAchievement) {
                readingAchievement.textContent = achievement;
            }

            // =========================
            // READING PROGRESS
            // =========================
            const progress = booksIssued > 0
                ? Math.round((booksRead / booksIssued) * 100)
                : 0;

            const totalBooksRead = document.getElementById("totalBooksRead");
            const currentlyReading = document.getElementById("currentlyReading");
            const booksIssuedStats = document.getElementById("booksIssuedStats");
            const readingProgress = document.getElementById("readingProgress");
            const readingProgressFill =
                document.getElementById("readingProgressFill");

            if (totalBooksRead)
                totalBooksRead.textContent = booksRead;

            if (currentlyReading)
                currentlyReading.textContent = currentlyIssued;

            if (booksIssuedStats)
                booksIssuedStats.textContent = booksIssued;

            if (readingProgress)
                readingProgress.textContent = progress + "%";

            if (readingProgressFill)
                readingProgressFill.style.width = progress + "%";

            // OPEN POPUP ONLY WHEN REQUESTED
            if (openModal) {

                const statisticsModal =
                    document.getElementById("readingStatisticsModal");

                if (statisticsModal) {
                    statisticsModal.classList.add("show");
                }
            }

        } catch (error) {

            console.error("Reading Statistics Error:", error);
            alert(error.message);
        }
    }

    // LOAD PROFILE COUNTS AUTOMATICALLY
    loadReadingStatistics();

    // =========================
    // CLOSE BUTTONS
    // =========================
    const closeButtons = {

        closeSettingsModal: "settingsModal",
        closeNotificationsModal: "notificationsModal",
        closeDarkModeModal: "darkModeModal",
        closeLanguageModal: "languageModal",
        closePersonalModal: "personalModal",
        closePasswordModal: "passwordModal",
        closePrivacyModal: "privacyModal",
        closeAboutModal: "aboutModal",
        closeReadingStatisticsModal: "readingStatisticsModal"
    };

    Object.keys(closeButtons).forEach(buttonId => {

        const button = document.getElementById(buttonId);

        if (button) {

            button.addEventListener("click", function () {

                closeModal(closeButtons[buttonId]);

            });
        }
    });

    // =========================
    // NOTIFICATIONS
    // =========================
    const notificationToggle =
        document.getElementById("notificationToggle");

    const savedNotification =
        localStorage.getItem("booknovaNotifications");

    if (notificationToggle && savedNotification !== null) {

        notificationToggle.checked = savedNotification === "true";
    }

    if (notificationToggle) {

        notificationToggle.addEventListener("change", function () {

            localStorage.setItem("booknovaNotifications", this.checked);

        });
    }

    // =========================
    // DARK MODE
    // =========================
    const darkModeToggle =
        document.getElementById("darkModeToggle");

    const savedDarkMode =
        localStorage.getItem("booknovaDarkMode");

    if (savedDarkMode === "true") {

        document.body.classList.add("dark-mode");

        if (darkModeToggle) {
            darkModeToggle.checked = true;
        }
    }

    if (darkModeToggle) {

        darkModeToggle.addEventListener("change", function () {

            document.body.classList.toggle("dark-mode", this.checked);

            localStorage.setItem("booknovaDarkMode", this.checked);

        });
    }

    // =========================
    // LANGUAGE SELECT
    // =========================
    const languageSelect =
        document.getElementById("languageSelect");

    if (languageSelect) {

        languageSelect.value = currentLanguage;

        languageSelect.addEventListener("change", function () {

            applyLanguage(this.value);

        });
    }

    // =========================
    // SETTINGS OPTIONS
    // =========================
    document.querySelectorAll(".settings-option").forEach(option => {

        option.addEventListener("click", function () {

            const setting = this.dataset.setting;

            closeModal("settingsModal");

            const modalMap = {

                notifications: "notificationsModal",
                darkmode: "darkModeModal",
                language: "languageModal",
                privacy: "privacyModal",
                about: "aboutModal"
            };

            if (modalMap[setting]) {

                const targetModal =
                    document.getElementById(modalMap[setting]);

                if (targetModal) {
                    targetModal.classList.add("show");
                }
            }
        });
    });

    // =========================
    // USER PROFILE
    // =========================
    if (userName) {

        userName.textContent =
            user.full_name || user.name || translations[currentLanguage].user;
    }

    if (userEmail) {

        userEmail.textContent =
            user.email || translations[currentLanguage].notAvailable;
    }

    // =========================
    // USER PROFILE AVATAR
    // =========================
    if (userAvatar) {

        const displayName = user.full_name || user.name || "User";

        const firstLetter =
            displayName.trim().charAt(0).toUpperCase() || "U";

        userAvatar.textContent = firstLetter;

        if (user.photo) {

            const img = document.createElement("img");

            img.src = user.photo;
            img.alt = "Profile Photo";
            img.className = "profile-photo";

            img.onerror = function () {

                this.remove();
                userAvatar.textContent = firstLetter;
            };

            userAvatar.innerHTML = "";
            userAvatar.appendChild(img);
        }
    }

    // =========================
    // PROFILE MENU
    // =========================
    document.querySelectorAll(".menu-item").forEach(item => {

        item.addEventListener("click", function () {

            const action = this.dataset.action;
            const t = translations[currentLanguage];

            switch (action) {

                case "personal":

                    updatePersonalDetails();

                    document.getElementById("personalModal").classList.add("show");

                    break;

                case "password":

                    document.getElementById("passwordModal").classList.add("show");

                    break;

                case "statistics":

                    loadReadingStatistics(true);

                    break;

                case "settings":

                    document.getElementById("settingsModal").classList.add("show");

                    break;

                case "logout":

                    if (confirm(t.logoutConfirm)) {

                        sessionStorage.removeItem("booknovaUser");

                        alert(t.logoutSuccess);

                        window.location.href = "index.html";
                    }

                    break;
            }
        });
    });

    // =========================
    // HEADER SETTINGS BUTTON
    // =========================
    const settingsBtn =
        document.getElementById("settingsBtn");

    if (settingsBtn) {

        settingsBtn.addEventListener("click", function () {

            document.getElementById("settingsModal").classList.add("show");

        });
    }

    // =========================
    // AUTO OPEN READING STATISTICS FROM HOME PAGE
    // =========================
    const urlParams =
        new URLSearchParams(window.location.search);

    if (urlParams.get("open") === "readingStatistics") {

        loadReadingStatistics(true);
    }

});
