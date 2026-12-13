
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>My Library - BookNova</title>
    <link rel="stylesheet" href="my-library.css">
</head>
<body>

    <!-- Header -->
    <header class="library-header">
        <a href="home.html" class="back-btn">‹</a>
        <h2>My Library</h2>
        <span class="header-space"></span>
    </header>

    <!-- Main Container -->
    <main class="library-container">

        <!-- Library Tabs -->
        <div class="library-tabs">
            <button class="tab-btn active" data-tab="issued">Issued</button>
            <button class="tab-btn" data-tab="reserved">Reserved</button>
            <button class="tab-btn" data-tab="history">History</button>
            <button class="tab-btn" data-tab="favourites">Favourites</button>
        </div>

        <!-- Issued Books -->
        <section class="tab-content active" id="issuedSection">
        </section>

        <!-- Reserved Books -->
        <section class="tab-content" id="reservedSection">
        </section>

        <!-- Reading History -->
        <section class="tab-content" id="historySection">
        </section>

        <!-- Favourite Books -->
        <section class="tab-content" id="favouritesSection">
        </section>

    </main>

    <!-- Bottom Navigation -->
    <nav class="bottom-nav">

        <a href="home.html" class="nav-item">
            <span>⌂</span>
            <small>Home</small>
        </a>

        <a href="book-search.html" class="nav-item">
            <span>⌕</span>
            <small>Search</small>
        </a>

        <a href="my-library.html" class="nav-item active">
            <span>📖</span>
            <small>My Library</small>
        </a>

        <a href="profile.html" class="nav-item">
            <span>♙</span>
            <small>Profile</small>
        </a>

    </nav>

    <script src="my-library.js"></script>

</body>
</html>
