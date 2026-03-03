document.addEventListener('DOMContentLoaded', () => {
    const addCustomerForm = document.getElementById('addCustomerForm');
    const customerFormContainer = document.getElementById('customerFormContainer');
    const toggleFormBtn = document.getElementById('toggleFormBtn');
    const customerTableBody = document.querySelector('.customers table tbody');
    const customerTable = document.querySelector('.customers table');
    const customerIdInput = document.getElementById('customerId');

    // Check for Axios availability
    if (typeof axios === 'undefined') {
        console.error('Axios is not loaded.');
        alert('Error: Axios library is missing.');
        return;
    }

    if (toggleFormBtn && customerFormContainer) {
        toggleFormBtn.addEventListener('click', () => {
            customerFormContainer.classList.toggle('hidden');
            toggleFormBtn.textContent = customerFormContainer.classList.contains('hidden')
                ? 'Add New Customer'
                : 'Hide Form';
            if (customerFormContainer.classList.contains('hidden')) {
                if (addCustomerForm) {
                    addCustomerForm.reset();
                    if (customerIdInput) {
                        customerIdInput.value = '';
                    }
                }
            }
        });
    }

    if (addCustomerForm && customerTableBody) {
        addCustomerForm.addEventListener('submit', async function (e) {
            e.preventDefault();

            const customerNameInput = document.getElementById('customerName');
            const phoneInput = document.getElementById('phone');
            const addressInput = document.getElementById('address');
            const notesInput = document.getElementById('notes');
            const companyInput = document.getElementById('company');

            if (!customerNameInput || !phoneInput || !addressInput) {
                alert('Required form fields are missing.');
                return;
            }

            const customerName = customerNameInput.value.trim();
            const phone = phoneInput.value.trim();
            const address = addressInput.value.trim();
            const notes = notesInput ? notesInput.value.trim() : '';
            const company = companyInput ? companyInput.value.trim() : '';

            if (!customerName || !phone || !address) {
                alert('Customer Name, Phone, and Address are required.');
                return;
            }

            try {
                console.log('Sending add customer request:', { customer_name: customerName, phone_no: phone, address, notes, company });
                const response = await axios.post('php/customer.php', {
                    sql: 2,
                    customer_name: customerName,
                    phone_no: phone,
                    address: address,
                    notes: notes,
                    company: company
                });

                console.log('Add customer response:', response.data);

                if (response.data.success) {
                    alert(response.data.message);
                    e.target.reset();
                    if (customerIdInput) customerIdInput.value = '';
                    if (customerFormContainer && !customerFormContainer.classList.contains('hidden')) {
                        customerFormContainer.classList.add('hidden');
                        if (toggleFormBtn) {
                            toggleFormBtn.textContent = 'Add New Customer';
                        }
                    }
                    getTD();
                } else {
                    alert('Failed to add customer: ' + (response.data.message || response.data.error || 'Unknown error'));
                }
            } catch (error) {
                console.error('Error adding customer:', {
                    message: error.message,
                    response: error.response ? error.response.data : null,
                    status: error.response ? error.response.status : null
                });
                alert('An error occurred while adding the customer: ' + (error.response?.data?.message || error.response?.data?.error || error.message));
            }
        });
    }

    if (customerTableBody) {
        customerTableBody.addEventListener('click', async (event) => {
            const target = event.target;

            if (target.classList.contains('edit-save-button')) {
                const row = target.closest('tr');
                if (!row) return;

                const cells = row.cells;
                const editButton = target;
                const deleteButton = row.querySelector('.delete-button');
                const customerIdCell = cells[0].querySelector('a');
                if (!customerIdCell) {
                    alert('Could not find customer ID for this row.');
                    return;
                }
                const customerId = customerIdCell.textContent.trim();

                if (editButton.textContent === 'Edit') {
                    const editableCellIndices = [1, 2, 3, 4, 5];
                    editableCellIndices.forEach(index => {
                        if (cells[index]) {
                            cells[index].contentEditable = 'true';
                            cells[index].classList.add('editable');
                        }
                    });
                    editButton.textContent = 'Save';
                    if (deleteButton) {
                        deleteButton.disabled = true;
                        deleteButton.style.opacity = '0.5';
                    }
                    if (cells[1]) cells[1].focus();
                } else if (editButton.textContent === 'Save') {
                    const updatedData = {
                        sql: 3,
                        customer_ID: customerId,
                        customer_name: cells[1] ? cells[1].textContent.trim() : '',
                        phone_no: cells[2] ? cells[2].textContent.trim() : '',
                        address: cells[3] ? cells[3].textContent.trim() : '',
                        notes: cells[4] ? cells[4].textContent.trim() : '',
                        company: cells[5] ? cells[4].textContent.trim() : ''
                    };

                    if (!updatedData.customer_name || !updatedData.phone_no || !updatedData.address) {
                        alert('Customer Name, Phone, and Address cannot be empty.');
                        if (cells[1]) cells[1].focus();
                        return;
                    }

                    try {
                        editButton.disabled = true;
                        editButton.style.opacity = '0.5';

                        console.log('Sending update customer request:', updatedData);
                        const response = await axios.post('php/customer.php', updatedData);

                        console.log('Update customer response:', response.data);

                        editButton.disabled = false;
                        editButton.style.opacity = '1';

                        if (response.data.success) {
                            alert(response.data.message);
                            const editableCellIndices = [1, 2, 3, 4, 5];
                            editableCellIndices.forEach(index => {
                                if (cells[index]) {
                                    cells[index].contentEditable = 'false';
                                    cells[index].classList.remove('editable');
                                }
                            });
                            editButton.textContent = 'Edit';
                            if (deleteButton) {
                                deleteButton.disabled = false;
                                deleteButton.style.opacity = '1';
                            }
                        } else {
                            alert('Failed to save customer: ' + (response.data.message || response.data.error || 'Unknown error'));
                        }
                    } catch (error) {
                        console.error('Error saving customer:', {
                            message: error.message,
                            response: error.response ? error.response.data : null,
                            status: error.response ? error.response.status : null
                        });
                        alert('An error occurred while saving the customer: ' + (error.response?.data?.message || error.response?.data?.error || error.message));
                        editButton.disabled = false;
                        editButton.style.opacity = '1';
                    }
                }
            }

            if (target.classList.contains('delete-button')) {
                const row = target.closest('tr');
                if (!row) return;

                const customerIdCell = row.cells[0].querySelector('a');
                if (!customerIdCell) {
                    alert('Could not find customer ID for deletion.');
                    return;
                }
                const customerId = customerIdCell.textContent.trim();

                if (!customerId || isNaN(parseInt(customerId))) {
                    alert('Invalid customer ID for deletion.');
                    return;
                }

                if (confirm(`Are you sure you want to delete customer ID ${customerId}?`)) {
                    target.disabled = true;
                    target.style.opacity = '0.5';

                    try {
                        console.log('Sending delete customer request:', { sql: '4', customer_ID: customerId });
                        const response = await axios.post('php/customer.php', { sql: '4', customer_ID: customerId });

                        console.log('Delete customer response:', response.data);

                        target.disabled = false;
                        target.style.opacity = '1';

                        if (response.data.success) {
                            row.remove();
                            alert('Customer deleted successfully!');
                        } else {
                            alert(`Failed to delete customer: ${response.data.message || response.data.error || 'Unknown error'}`);
                        }

                        // Refresh table to sync with database state
                        getTD();
                    } catch (error) {
                        console.error('Error deleting customer:', {
                            message: error.message,
                            response: error.response ? error.response.data : null,
                            status: error.response ? error.response.status : null
                        });
                        alert(`Error deleting customer: ${error.response?.data?.message || error.response?.data?.error || 'Please check if the customer exists, is linked to leads, or you lack admin permissions.'}`);
                        target.disabled = false;
                        target.style.opacity = '1';
                        // Refresh table to sync with database state
                        getTD();
                    }
                }
            }
        });
    }

    if (customerTable) {
        customerTable.querySelectorAll('th').forEach((headerCell, columnIndex) => {
            if (columnIndex < customerTable.querySelectorAll('th').length - 1) {
                headerCell.addEventListener('click', () => {
                    const currentIsAsc = headerCell.classList.contains('th-sort-asc');
                    customerTable.querySelectorAll('th').forEach(th => {
                        th.classList.remove('th-sort-asc', 'th-sort-desc');
                    });
                    const newSortDirection = !currentIsAsc;
                    headerCell.classList.toggle('th-sort-asc', newSortDirection);
                    headerCell.classList.toggle('th-sort-desc', !newSortDirection);
                    sortTableByColumn(customerTable, columnIndex, newSortDirection);
                });
            }
        });
    }

    function sortTableByColumn(table, column, asc = true) {
        const dirModifier = asc ? 1 : -1;
        const tBody = table.tBodies[0];
        const rows = Array.from(tBody.querySelectorAll('tr'));

        const sortedRows = rows.sort((a, b) => {
            const aCell = a.cells[column];
            const bCell = b.cells[column];

            if (!aCell || !bCell) return 0;

            const aColText = aCell.textContent.trim();
            const bColText = bCell.textContent.trim();

            const aNum = parseFloat(aColText);
            const bNum = parseFloat(bColText);

            if (!isNaN(aNum) && !isNaN(bNum)) {
                return (aNum - bNum) * dirModifier;
            }

            return aColText.localeCompare(bColText) * dirModifier;
        });

        const fragment = document.createDocumentFragment();
        sortedRows.forEach(row => fragment.appendChild(row));

        while (tBody.firstChild) {
            tBody.removeChild(tBody.firstChild);
        }
        tBody.appendChild(fragment);
    }

    async function getTD() {
        if (!customerTableBody) return;

        try {
            console.log('Sending get customers request:', { sql: 1, search: '' });
            const response = await axios.post('php/customer.php', {
                sql: 1,
                search: ''
            });

            console.log('Get customers response:', response.data);

            customerTableBody.innerHTML = '';

            if (!Array.isArray(response.data) || response.data.length === 0) {
                customerTableBody.innerHTML = '<tr><td colspan="7">No customers found.</td></tr>';
                return;
            }

            for (const customer of response.data) {
                if (customer.customer_ID === undefined || customer.customer_name === undefined || customer.phone_no === undefined || customer.address === undefined) {
                    console.warn('Skipping invalid customer data:', customer);
                    continue;
                }

                const row = customerTableBody.insertRow(-1);
                row.dataset.customerId = customer.customer_ID;
                row.innerHTML = `
                    <td><a href="#" class="customer-id-link">${customer.customer_ID}</a></td>
                    <td>${customer.customer_name}</td>
                    <td>${customer.phone_no}</td>
                    <td>${customer.address}</td>
                    <td>${customer.notes || '-'}</td>
                    <td>${customer.company || '-'}</td>
                    <td class="action-buttons">
                        <button class="edit-save-button">Edit</button>
                        <button class="delete-button">Delete</button>
                    </td>
                `;
            }
        } catch (error) {
            console.error('Error loading customers:', {
                message: error.message,
                response: error.response ? error.response.data : null,
                status: error.response ? error.response.status : null
            });
            customerTableBody.innerHTML = `<tr><td colspan="7">Error loading data: ${error.message}</td></tr>`;
            alert('An error occurred while loading customer data: ' + (error.response?.data?.message || error.response?.data?.error || error.message));
        }
    }

    getTD();

    const searchInput = document.getElementById('customerSearchInput');
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            // Placeholder for future search integration
        });
    }
});
