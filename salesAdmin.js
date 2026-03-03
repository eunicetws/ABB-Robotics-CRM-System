document.addEventListener('DOMContentLoaded', () => {
    const salesTable = document.querySelector(".sales table");
    const tableBody = salesTable.querySelector("tbody");
    const searchForm = document.querySelector('.search form');
    const searchInput = searchForm ? searchForm.querySelector('input[name="search"]') : null;

    // Fetch sales data

    async function fetchProducts(search = '') {
        try {
            const response = await axios.post('php/sales.php', { sql: 'search_sales', search });
            const sales = response.data;
            tableBody.innerHTML = ''; // Clear table

            sales.forEach(sale => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${sale.sales_ID}</td>
                    <td>${sale.interaction_ID}</td>
                    <td>${sale.product_ID || '-'}</td>
                    <td>${parseFloat(sale.total_amount).toFixed(2)}</td>
                    <td>${sale.quantity}</td>
                    <td class="action-buttons">
                        <button class="edit-save-button">Edit</button>
                        <button class="delete-button">Delete</button>
                    </td>
                `;
                tableBody.appendChild(row);
            });
            
        } catch (error) {
            console.error('Error fetching products:', {
                message: error.message,
                response: error.response ? error.response.data : null,
                status: error.response ? error.response.status : null
            });
            alert('Failed to load sales. Please check the server and try again.');
        }
    }

    // Initial fetch
    fetchProducts();

    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const searchTerm = searchInput.value.trim();
            fetchProducts(searchTerm);
        });
    }

    // Table sorting
    function sortTableByColumn(table, column, asc = true) {
        const dirModifier = asc ? 1 : -1;
        const tBody = table.tBodies[0];
        const rows = Array.from(tBody.querySelectorAll("tr"));

        const sortedRows = rows.sort((a, b) => {
            const aText = a.cells[column].textContent.trim();
            const bText = b.cells[column].textContent.trim();
            return aText > bText ? (1 * dirModifier) : (-1 * dirModifier);
        });

        tBody.innerHTML = '';
        tBody.append(...sortedRows);

        table.querySelectorAll("th").forEach(th => th.classList.remove("th-sort-asc", "th-sort-desc"));
        const currentHeader = table.querySelector(`th:nth-child(${column + 1})`);
        currentHeader.classList.toggle("th-sort-asc", asc);
        currentHeader.classList.toggle("th-sort-desc", !asc);
    }

    salesTable.querySelectorAll("th").forEach((headerCell, index) => {
        if (index < salesTable.querySelectorAll("th").length - 1) {
            headerCell.addEventListener("click", () => {
                const currentIsAsc = headerCell.classList.contains("th-sort-asc");
                sortTableByColumn(salesTable, index, !currentIsAsc);
            });
        }
    });

    // Edit and delete functionality
    tableBody.addEventListener("click", (event) => {
        const target = event.target;
        const row = target.closest("tr");

        if (!row) return;

        const cells = row.cells;

        if (target.classList.contains("edit-save-button")) {
            if (target.textContent === "Edit") {
                [1, 2, 3, 4].forEach(i => {
                    cells[i].contentEditable = "true";
                    cells[i].classList.add("editable");
                });
                target.textContent = "Save";
                row.querySelector(".delete-button").disabled = true;
                row.querySelector(".delete-button").style.opacity = "0.5";
                cells[1].focus();
            } else {
                [1, 2, 3, 4].forEach(i => {
                    cells[i].contentEditable = "false";
                    cells[i].classList.remove("editable");
                });
                target.textContent = "Edit";
                row.querySelector(".delete-button").disabled = false;
                row.querySelector(".delete-button").style.opacity = "1";

                // Send update to backend
                fetch('php/sales.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        sql: 'update_sale',
                        sales_id: cells[0].textContent.trim(),
                        interaction_id: cells[1].textContent.trim(),
                        product_id: cells[2].textContent.trim(),
                        total_amount: cells[3].textContent.trim(),
                        quantity: cells[4].textContent.trim()
                    })
                })
                .then(response => {
                    if (!response.ok) {
                        throw new Error(`HTTP error! Status: ${response.status}`);
                    }
                    return response.json();
                })
                .then(data => {
                    if (!data.success) console.error('Failed to update sale:', data.error);
                })
                .catch(error => console.error('Error:', error));
            }
        }

        if (target.classList.contains("delete-button")) {
            const salesIdToDelete = cells[0].textContent.trim();
            fetch('php/sales.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    sql: 'delete_sale',
                    sales_id: salesIdToDelete
                })
            })
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! Status: ${response.status}`);
                }
                return response.json();
            })
            .then(data => {
                if (data.success) {
                    row.remove();
                } else {
                    console.error('Failed to delete sale:', data.error);
                }
            })
            .catch(error => console.error('Error:', error));
        }
    });
});