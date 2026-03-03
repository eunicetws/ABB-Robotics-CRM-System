document.addEventListener('DOMContentLoaded', () => {
    // Check if Axios is available
    if (typeof axios === 'undefined') {
        console.error('Axios is not defined. Please ensure the Axios library is included in the HTML.');
        alert('Failed to load products: Axios library is missing.');
        return;
    }

    const productForm = document.getElementById('createProductForm');
    const productFormModal = document.getElementById('productForm');
    const productTableBody = document.querySelector('.info table tbody');
    const productTable = document.querySelector('.info table');
    const searchForm = document.querySelector('.search form');
    const searchInput = searchForm ? searchForm.querySelector('input[name="search"]') : null;

    // Show/hide product form modal
    window.showProductForm = function() {
        if (productFormModal) {
            productFormModal.style.display = 'flex';
        }
    };

    window.closeProductForm = function() {
        if (productFormModal) {
            productFormModal.style.display = 'none';
            productForm.reset();
            document.getElementById('margin').value = 'RM 0.00';
        }
    };

    // Calculate margin dynamically
    const unitPriceInput = document.getElementById('unitPrice');
    const unitCostInput = document.getElementById('unitCost');
    const marginInput = document.getElementById('margin');

    function calculateMargin() {
        const unitPrice = parseFloat(unitPriceInput.value) || 0;
        const unitCost = parseFloat(unitCostInput.value) || 0;
        const margin = unitPrice - unitCost;
        marginInput.value = `RM ${margin.toFixed(2)}`;
    }

    if (unitPriceInput && unitCostInput) {
        unitPriceInput.addEventListener('input', calculateMargin);
        unitCostInput.addEventListener('input', calculateMargin);
    }

    // Fetch and display products
    async function fetchProducts(search = '') {
        try {
            const response = await axios.post('php/product.php', { sql: '1', search });
            const products = response.data;
            productTableBody.innerHTML = ''; // Clear table

            products.forEach(product => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${product.product_ID}</td>
                    <td>${product.product_name}</td>
                    <td>${product.product_desc || '-'}</td>
                    <td>${parseFloat(product.unit_cost).toFixed(2)}</td>
                    <td>${parseFloat(product.unit_price).toFixed(2)}</td>
                    <td>${parseFloat(product.margin_price).toFixed(2)}</td>
                `; 
                productTableBody.appendChild(row);
            });
        } catch (error) {
            console.error('Error fetching products:', {
                message: error.message,
                response: error.response ? error.response.data : null,
                status: error.response ? error.response.status : null
            });
            alert('Failed to load products. Please check the server and try again.');
        }
    }

    // Initial fetch
    fetchProducts();

    // Handle search form submission
    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const searchTerm = searchInput.value.trim();
            fetchProducts(searchTerm);
        });
    }

    // Handle form submission
    if (productForm) {
        productForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            // Client-side validation
            const name = document.getElementById('name').value.trim();
            const unitCost = parseFloat(document.getElementById('unitCost').value);
            const unitPrice = parseFloat(document.getElementById('unitPrice').value);
            const description = document.getElementById('description').value.trim();
           

            // Simulate admin check (replace with server-side check)

            if (name === '') {
                alert('Please enter a product name.');
                return;
            }
            
            if (unitCost <= 0 || unitPrice <= 0) {
                alert('Unit Cost and Unit Price must be greater than 0.');
                return;
            }

            const productData = {
                sql: '2',
                name,
                description,
                unitCost,
                unitPrice
            };

            try {
                const response = await axios.post('php/product.php', productData);
                if (response.data.success) {
                    closeProductForm();
                    fetchProducts(); // Refresh table
                    alert('Product added successfully!');
                } else {
                    alert(response.data.message || 'Failed to add product.');
                }
            } catch (error) {
                console.error('Error adding product:', {
                    message: error.message,
                    response: error.response ? error.response.data : null,
                    status: error.response ? error.response.status : null
                });
                alert('Error adding product. Please check the server and try again.');
            }
        });
    }


    // Table sorting
    function sortTableByColumn(table, column, asc = true) {
        const dirModifier = asc ? 1 : -1;
        const tBody = table.tBodies[0];
        const rows = Array.from(tBody.querySelectorAll('tr'));

        const sortedRows = rows.sort((a, b) => {
            let aColText = a.cells[column].textContent.trim();
            let bColText = b.cells[column].textContent.trim();

            // Handle numeric columns (unit_cost, unit_price, margin_price)
            if (column >= 4 && column <= 6) {
                aColText = parseFloat(aColText) || 0;
                bColText = parseFloat(bColText) || 0;
                return (aColText - bColText) * dirModifier;
            }

            return aColText.localeCompare(bColText) * dirModifier;
        });

        while (tBody.firstChild) {
            tBody.removeChild(tBody.firstChild);
        }
        tBody.append(...sortedRows);

        table.querySelectorAll('th').forEach(th => {
            th.classList.remove('th-sort-asc', 'th-sort-desc');
        });

        const currentHeader = table.querySelector(`th:nth-child(${column + 1})`);
        if (currentHeader) {
            currentHeader.classList.toggle('th-sort-asc', asc);
            currentHeader.classList.toggle('th-sort-desc', !asc);
        }
    }

    productTable.querySelectorAll('th').forEach((headerCell, columnIndex) => {
        if (columnIndex < 7) { // Exclude action column
            headerCell.addEventListener('click', () => {
                const currentIsAsc = headerCell.classList.contains('th-sort-asc');
                const currentIsDesc = headerCell.classList.contains('th-sort-desc');
                let newSortDirection = true;

                if (currentIsAsc) {
                    newSortDirection = false;
                } else if (currentIsDesc) {
                    newSortDirection = true;
                }

                sortTableByColumn(productTable, columnIndex, newSortDirection);
            });
        }
    });
});
