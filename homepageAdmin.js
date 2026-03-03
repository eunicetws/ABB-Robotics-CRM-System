document.addEventListener('DOMContentLoaded', async () => {
    if (typeof Chart === 'undefined') {
        console.error('Chart.js is not defined. Please include the Chart.js library in the HTML.');
        alert('Failed to load dashboard: Chart.js library is missing.');
        return;
    }

    // Initialize pie chart
    const pieCtx = document.getElementById('myPieChart')?.getContext('2d');
    if (pieCtx) {
        new Chart(pieCtx, {
            type: 'pie',
            data: {
                labels: ['Employee A', 'Employee B', 'Employee C'],
                datasets: [{
                    label: 'Quota Breakdown',
                    data: [30000, 45000, 25000],
                    backgroundColor: [
                        'rgba(75, 192, 192, 0.2)',
                        'rgba(255, 99, 132, 0.2)',
                        'rgba(54, 162, 235, 0.2)'
                    ],
                    borderColor: [
                        'rgba(75, 192, 192, 1)',
                        'rgba(255, 99, 132, 1)',
                        'rgba(54, 162, 235, 1)'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: { position: 'top' },
                    title: { display: true, text: 'Total Quota Breakdown by Employee' }
                }
            }
        });
        console.log('Pie chart initialized');
    } else {
        console.warn('Pie chart canvas (#myPieChart) not found');
    }

    // Initialize bar chart
    const barCtx = document.getElementById('myBarChart')?.getContext('2d');
    if (barCtx) {
        new Chart(barCtx, {
            type: 'bar',
            data: {
                labels: ['Employee A', 'Employee B', 'Employee C'],
                datasets: [{
                    label: 'Quota Achieved (RM)',
                    data: [20000, 30000, 15000],
                    backgroundColor: 'rgba(75, 192, 192, 0.2)',
                    borderColor: 'rgba(75, 192, 192, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                scales: {
                    y: { beginAtZero: true, title: { display: true, text: 'Quota (RM)' } },
                    x: { title: { display: true, text: 'Employee' } }
                },
                plugins: {
                    legend: { display: false },
                    title: { display: true, text: 'Quota Achieved by Each Employee' }
                }
            }
        });
        console.log('Bar chart initialized');
    } else {
        console.warn('Bar chart canvas (#myBarChart) not found');
    }
    
});