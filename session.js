function updateDropdown(isLoggedIn, username) {
    const accountStatus = document.getElementById('account-status');
    const loginBtn = document.getElementById('login-btn');
    const signinBtn = document.getElementById('signin-btn');
    const logoutBtn = document.getElementById('logout-btn');

    if (!accountStatus || !loginBtn || !logoutBtn) {
        console.error('Dropdown elements not found.');
        return;
    }

    if (isLoggedIn) {
        accountStatus.textContent = `Signed in as ${username}`;
        loginBtn.classList.add('hidden');
        if (signinBtn) signinBtn.classList.add('hidden'); // signinBtn may not exist in all pages
        logoutBtn.classList.remove('hidden');
    } else {
        accountStatus.textContent = 'You are not signed in';
        loginBtn.classList.remove('hidden');
        if (signinBtn) signinBtn.classList.remove('hidden');
        logoutBtn.classList.add('hidden');
    }
}

// Function to handle logout
function handleLogout() {
    fetch('php/log_out.php')
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            if (data.success) {
                updateDropdown(false, null);
                window.location.href = 'login.html'; // Redirect to login page
            } else {
                console.error('Logout failed:', data.message);
            }
        })
        .catch(error => console.error('Error logging out:', error));
}

// Function to check session status
function checkSession() {
    fetch('php/check_session.php')
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            updateDropdown(data.isLoggedIn, data.username);
            if (!data.isLoggedIn) {
                window.location.href = 'login.html'; // Redirect if not logged in
            }
        })
        .catch(error => {
            console.error('Error checking session:', error);
            updateDropdown(false, null);
            window.location.href = 'login.html';
        });
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    checkSession();
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
});