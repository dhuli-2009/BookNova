document.addEventListener("DOMContentLoaded", () => {

    // Sample Dashboard Data
    const dashboardData = {
        totalBooks: 350,
        totalStudents: 120,
        issuedBooks: 45,
        fineCollected: 5600
    };

    // Display Dashboard Statistics
    document.getElementById("totalBooks").textContent =
        dashboardData.totalBooks;

    document.getElementById("totalStudents").textContent =
        dashboardData.totalStudents;

    document.getElementById("issuedBooks").textContent =
        dashboardData.issuedBooks;

    document.getElementById("fineCollected").textContent =
        "₹" + dashboardData.fineCollected.toLocaleString("en-IN");


    // Logout Button
    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            const confirmLogout = confirm("Are you sure you want to logout?");

            if (confirmLogout) {
                window.location.href = "login.html";
            }
        });
    }

});