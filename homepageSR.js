const baseUrl = 'http://localhost:80/Assignment/php'; // Adjust as needed

// Function to fetch dashboard data
function fetchDashboardData(attempt = 1, maxAttempts = 3) {
    console.log(`Attempt ${attempt}/${maxAttempts} to fetch sales data from: php/dashboard.php`);

    fetch(`php/dashboard.php`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ sql: '1' }),
        signal: AbortSignal.timeout(5000)
    })
    .then(response => {
        console.log(`Sales Data Response status: ${response.status}, Response OK: ${response.ok}`);
        if (!response.ok) {
            if (response.status === 0) {
                throw new Error('Fetch timeout');
            }
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        console.log('Sales Data Response:', data);
        if (data && data.error) {
            console.error('Server returned error for sales data:', data.error);
            data = { total_sales: 0, total_cost: 0, total_profit: 0 };
        } else if (!data || typeof data.total_sales === 'undefined') {
            console.error('Unexpected sales data format received:', data);
            data = { total_sales: 0, total_cost: 0, total_profit: 0 };
        }

        document.querySelector('.insight-card:nth-child(1) .insight-info h1').textContent = `RM ${parseFloat(data.total_sales || 0).toLocaleString()}`;
        document.querySelector('.insight-card:nth-child(2) .insight-info h1').textContent = `RM ${parseFloat(data.total_cost || 0).toLocaleString()}`;
        document.querySelector('.insight-card:nth-child(3) .insight-info h1').textContent = `RM ${parseFloat(data.total_profit || 0).toLocaleString()}`;

        const salesGoal = 100000;
        const costGoal = 100000;
        const profitGoal = 50000;
        const salesPercentage = Math.min(((parseFloat(data.total_sales || 0)) / salesGoal) * 100, 100).toFixed(0);
        const costPercentage = Math.min(((parseFloat(data.total_cost || 0)) / costGoal) * 100, 100).toFixed(0);
        const profitPercentage = Math.min(((parseFloat(data.total_profit || 0)) / profitGoal) * 100, 100).toFixed(0);

        document.querySelector('.insight-card:nth-child(1) .number p').textContent = `${salesPercentage}%`;
        document.querySelector('.insight-card:nth-child(2) .number p').textContent = `${costPercentage}%`;
        document.querySelector('.insight-card:nth-child(3) .number p').textContent = `${profitPercentage}%`;

        const circumference = 226.195;
        document.querySelector('.insight-card:nth-child(1) .progress svg circle').style.strokeDasharray = circumference;
        document.querySelector('.insight-card:nth-child(1) .progress svg circle').style.strokeDashoffset = circumference - (circumference * salesPercentage / 100);
        document.querySelector('.insight-card:nth-child(2) .progress svg circle').style.strokeDasharray = circumference;
        document.querySelector('.insight-card:nth-child(2) .progress svg circle').style.strokeDashoffset = circumference - (circumference * costPercentage / 100);
        document.querySelector('.insight-card:nth-child(3) .progress svg circle').style.strokeDasharray = circumference;
        document.querySelector('.insight-card:nth-child(3) .progress svg circle').style.strokeDashoffset = circumference - (circumference * profitPercentage / 100);
    })
    .catch(error => {
        console.error('Error fetching sales data:', error.message);
        console.error(`Check if MAMP is running and dashboard.php is accessible at: php/dashboard.php`);
        if (attempt < maxAttempts && error.message !== 'Fetch timeout') {
            console.log(`Retrying sales data fetch... Attempt ${attempt + 1}/${maxAttempts}`);
            setTimeout(() => fetchDashboardData(attempt + 1, maxAttempts), 2000);
        } else if (attempt >= maxAttempts) {
            console.error('Max retries reached for sales data fetch.');
            document.querySelector('.insight-card:nth-child(1) .insight-info h1').textContent = `RM 0`;
            document.querySelector('.insight-card:nth-child(2) .insight-info h1').textContent = `RM 0`;
            document.querySelector('.insight-card:nth-child(3) .insight-info h1').textContent = `RM 0`;
            document.querySelector('.insight-card:nth-child(1) .number p').textContent = `0%`;
            document.querySelector('.insight-card:nth-child(2) .number p').textContent = `0%`;
            document.querySelector('.insight-card:nth-child(3) .number p').textContent = `0%`;
        }
    });
}

// Event listener to fetch data when the page loads
document.addEventListener('DOMContentLoaded', () => {
    fetchDashboardData(1, 3);
    fetchNotifications();

    const pollingInterval = 30000;
    setInterval(fetchNotifications, pollingInterval);

    // Listen for new interactions
    document.addEventListener('interactionAdded', fetchNotifications);
});