document.addEventListener('DOMContentLoaded', () => {
    const toggleFormBtn = document.getElementById("toggleFormBtn");
    const formContainer = document.getElementById("salesForm");
    const addSalesForm = document.getElementById("addSalesForm");
    const salesTable = document.querySelector(".sales table");
    const tableBody = salesTable.querySelector("tbody");

    // Fetch sales data
    fetch('php/sales.php')
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! Status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            data.forEach(sale => {
                const newRow = document.createElement("tr");
                newRow.innerHTML = `
                    <td><a href="#">${sale.sales_ID}</a></td>
                    <td>${sale.interaction_ID}</td>
                    <td>${sale.product_ID}</td>
                    <td>${sale.total_amount}</td>
                    <td>${sale.quantity}</td>
                    <td class="action-buttons">
                        <button class="edit-save-button">Edit</button>
                        <button class="delete-button">Delete</button>
                    </td>
                `;
                tableBody.appendChild(newRow);
            });
        })
        .catch(error => console.error('Error fetching sales:', error));

    toggleFormBtn.addEventListener("click", () => {
        formContainer.classList.toggle("hidden");
        toggleFormBtn.textContent = formContainer.classList.contains('hidden') ? 'Add New Sale' : 'Hide Form';
    });

    addSalesForm.addEventListener("submit", function (e) {
        e.preventDefault();

        const interactionId = document.getElementById("interactionId").value;
        const productId = document.getElementById("productId").value;
        const totalAmount = document.getElementById("totalAmount").value;
        const quantity = document.getElementById("quantity").value;

        // Client-side validation
        if (!/^\d+$/.test(interactionId) || !/^\d+$/.test(productId) || 
            !/^\d+(\.\d{1,2})?$/.test(totalAmount) || !/^\d+$/.test(quantity)) {
            alert("Please enter valid numeric values.");
            return;
        }

        fetch('php/sales.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                sql: 'insert_sale',
                interaction_id: interactionId,
                product_id: productId,
                total_amount: totalAmount,
                quantity: quantity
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
                const salesId = 'New'; // Adjust if backend returns new ID
                const newRow = document.createElement("tr");
                newRow.innerHTML = `
                    <td><a href="#">${salesId}</a></td>
                    <td>${interactionId}</td>
                    <td>${productId}</td>
                    <td>${totalAmount}</td>
                    <td>${quantity}</td>
                    <td class="action-buttons">
                        <button class="edit-save-button">Edit</button>
                        <button class="delete-button">Delete</button>
                    </td>
                `;
                tableBody.appendChild(newRow);
                e.target.reset();
                formContainer.classList.add("hidden");
                toggleFormBtn.textContent = 'Add New Sale';
            } else {
                console.error('Failed to add sale:', data.error);
            }
        })
        .catch(error => console.error('Error:', error));
    });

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
});