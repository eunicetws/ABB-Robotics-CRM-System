// admin.js
document.addEventListener('DOMContentLoaded', () => {
  console.log('admin.js loaded'); // Debug: Confirm script execution

  const role = document.body.getAttribute('data-role');
  const userId = document.body.getAttribute('data-user-id');
  const errorMessage = document.getElementById('error-message');

  if (!role || !userId) {
      showError('Role or user ID not set');
      return;
  }

  // Initialize Pie Chart
  const pieChartCtx = document.getElementById('myPieChart')?.getContext('2d');
  let myPieChart;

  if (pieChartCtx) {
      myPieChart = new Chart(pieChartCtx, {
          type: 'pie',
          data: {
              labels: [],
              datasets: [{
                  data: [],
                  backgroundColor: ['#ff6384', '#36a2eb', '#ffce56']
              }]
          },
          options: {
              responsive: true,
              plugins: { legend: { position: 'top' } }
          }
      });
  }

  // Error Display Function
  function showError(message) {
      if (errorMessage) {
          errorMessage.textContent = message;
          errorMessage.style.display = 'block';
      }
      console.error(message);
  }

  // Generic Fetch Wrapper with Timeout
  async function fetchWithTimeout(url, options, timeout = 5000) {
      const controller = new AbortController();
      const id = setTimeout(() => controller.abort(), timeout);
      try {
          const response = await fetch(url, { ...options, signal: controller.signal });
          clearTimeout(id);
          if (!response.ok) throw new Error(`HTTP error ${response.status}`);
          return await response.json();
      } catch (error) {
          if (error.name === 'AbortError') {
              throw new Error('Request timed out');
          }
          throw error;
      }
  }

  // Fetch Insights (Total Sales, Cost, Profit)
  fetchWithTimeout('dashboard.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql: '1' })
  })
  .then(data => {
      console.log('Insights response:', data); // Debug
      if (data.error) {
          showError(data.error);
          return;
      }
      document.querySelector('.sales-amount').textContent = `RM ${parseFloat(data.total_sales).toFixed(2)}`;
      document.querySelector('.cost-amount').textContent = `RM ${parseFloat(data.total_cost).toFixed(2)}`;
      document.querySelector('.profit-amount').textContent = `RM ${parseFloat(data.total_profit).toFixed(2)}`;
  })
  .catch(error => showError(`Error fetching insights: ${error.message}`));

  // Fetch Total Quota (Admin Only)
  if (role === 'admin') {
      fetchWithTimeout('dashboard.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sql: '2' })
      })
      .then(data => {
          console.log('Quota response:', data); // Debug
          if (data.error) {
              showError(data.error);
              return;
          }
          document.querySelector('.quota-amount').textContent = `RM ${parseFloat(data.total_quota).toFixed(2)}`;
      })
      .catch(error => showError(`Error fetching quota: ${error.message}`));
  }

  // Fetch Random Users Data (Admin Only)
  if (role === 'admin' && myPieChart) {
      fetchWithTimeout('dashboard.php', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sql: '3' })
      })
      .then(data => {
          console.log('Random users response:', data); // Debug
          if (data.error) {
              showError(data.error);
              return;
          }
          myPieChart.data.labels = data.map(user => user[0].username);
          myPieChart.data.datasets[0].data = data.map(user => user[0].total_sales);
          myPieChart.update();
      })
      .catch(error => showError(`Error fetching random users: ${error.message}`));
  }

});