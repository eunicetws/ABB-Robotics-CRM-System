const baseUrl = 'http://localhost/Assignment/php';

document.addEventListener('DOMContentLoaded', () => {
    // No modal elements needed here anymore
});

function fetchInteractions(search = '') {
    fetch(`php/interactions.php`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ sql: '1', search }),
        credentials: 'include'
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        const tableBody = document.querySelector('.interactions table tbody');
        if (!tableBody) {
            console.error('Interaction table body not found!');
            return;
        }

        tableBody.innerHTML = ''; // Clear existing rows

        if (data && data.length > 0) {
            data.forEach(interaction => {
                const row = tableBody.insertRow();
                // Use data attributes to store original values for easy access during editing/canceling
                 row.setAttribute('data-interaction-id', interaction.interaction_ID);
                 row.setAttribute('data-lead-id', interaction.lead_ID);
                 row.setAttribute('data-customer-id', interaction.customer_ID);
                 row.setAttribute('data-salesperson', interaction.user_ID); // Assuming user_ID is salesperson
                 row.setAttribute('data-priority', interaction.priority);
                 row.setAttribute('data-status', interaction.status);
                 row.setAttribute('data-contact', interaction.form_of_contact);
                 row.setAttribute('data-interaction-desc', interaction.interaction_desc); // Keep description if needed

                row.innerHTML = `
                    <td>${interaction.interaction_ID || 'N/A'}</td>
                    <td>${interaction.lead_ID || 'N/A'}</td>
                    <td>${interaction.customer_ID || 'N/A'}</td>
                    <td>${interaction.user_ID || 'N/A'}</td>
                    <td>${interaction.priority || 'N/A'}</td>
                    <td>${interaction.status || 'N/A'}</td>
                    <td>${new Date(interaction.interaction_date).toLocaleString('en-US', { timeZone: 'Asia/Kuala_Lumpur' }) || 'N/A'}</td>
                    <td>${interaction.form_of_contact || 'N/A'}</td>
                    <td class="action-buttons">
                        <button class="edit-btn" data-id="${interaction.interaction_ID}">Edit</button>
                        <button class="delete-btn" data-id="${interaction.interaction_ID}">Delete</button>
                    </td>
                `;
            });

            // Event listeners are now handled by delegation on tableBody

        } else {
            const row = tableBody.insertRow();
            const cell = row.insertCell(0);
            cell.colSpan = 9;
            cell.textContent = 'No interactions found.';
            cell.style.textAlign = 'center';
        }
    })
    .catch(error => {
        console.error('Error fetching interactions:', error);
        const tableBody = document.querySelector('.interactions table tbody');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="9" style="text-align: center; color: red;">Error loading interactions.</td></tr>';
        }
    });
}

// Event delegation for edit, save, and delete buttons in the table
const interactionTableBody = document.querySelector('.interactions table tbody');
if (interactionTableBody) {
    interactionTableBody.addEventListener('click', async (event) => {
        const target = event.target;

        if (target.classList.contains('edit-btn')) {
            const row = target.closest('tr');
            if (!row) return;

            const interactionId = target.getAttribute('data-id');
            const editButton = target;
            const deleteButton = row.querySelector('.delete-btn');

            // Prevent editing multiple rows at once
            document.querySelectorAll('.interactions table tbody tr').forEach(otherRow => {
                if (otherRow !== row) {
                    const otherSaveButton = otherRow.querySelector('.save-btn');
                    if (otherSaveButton) {
                       otherSaveButton.click(); // Trigger save on other rows being edited
                    }
                     const otherCancelButton = otherRow.querySelector('.cancel-btn');
                     if (otherCancelButton) {
                          otherCancelButton.click(); // Trigger cancel if no save button (shouldn't happen with current logic but good safeguard)
                     }
                    otherRow.querySelectorAll('.edit-btn, .delete-btn').forEach(btn => btn.disabled = false); // Re-enable buttons just in case
                }
            });


            // Enable editing for specific cells (excluding ID and Updated)
            const cells = row.querySelectorAll('td');
             // Assuming the order: ID (0), Lead ID (1), Customer ID (2), Salesperson (3), Priority (4), Status (5), Updated (6), Form of Contact (7), Action (8)
             // Indices for editable cells: Lead ID (1), Customer ID (2), Salesperson (3), Priority (4), Status (5), Form of Contact (7)
             const editableCellIndices = [1, 2, 3, 4, 5, 7];

            editableCellIndices.forEach(index => {
                cells[index].contentEditable = 'true';
                cells[index].classList.add('editable');
            });

            editButton.textContent = 'Save';
            editButton.classList.remove('edit-btn');
            editButton.classList.add('save-btn'); // Change class to save-btn

             // Add Cancel button if it doesn't exist
             if (!row.querySelector('.cancel-btn')) {
                 const cancelButton = document.createElement('button');
                 cancelButton.textContent = 'Cancel';
                 cancelButton.classList.add('cancel-btn', 'btn-cancel'); // Added btn-cancel class for potential styling
                 cancelButton.style.marginLeft = '5px'; // Add some spacing
                 editButton.parentNode.insertBefore(cancelButton, editButton.nextSibling);
             }


            if (deleteButton) {
                deleteButton.disabled = true;
                deleteButton.style.opacity = '0.5';
            }
             // Focus on the first editable cell
             if(cells[editableCellIndices[0]]) {
                 cells[editableCellIndices[0]].focus();
             }


        } else if (target.classList.contains('save-btn')) { // Handle Save button click
             const row = target.closest('tr');
             if (!row) return;

             const interactionId = target.getAttribute('data-id');
             const cells = row.querySelectorAll('td');
             const saveButton = target;
             const deleteButton = row.querySelector('.delete-btn');
             const cancelButton = row.querySelector('.cancel-btn');


             // Collect data from editable cells
             // Assuming the order: ID (0), Lead ID (1), Customer ID (2), Salesperson (3), Priority (4), Status (5), Updated (6), Form of Contact (7), Action (8)
             const updatedData = {
                 interaction_id: parseInt(cells[0].textContent),
                 lead_id: parseInt(cells[1].textContent),
                 customer_id: parseInt(cells[2].textContent),
                 salesperson: cells[3].textContent, // Get Salesperson text
                 priority: cells[4].textContent,
                 status: cells[5].textContent,
                 form_of_contact: cells[7].textContent,
                 // Note: Updated date is not edited, it's set by PHP
                 interaction_date: new Date().toISOString().slice(0, 19).replace('T', ' ') // Use current date/time for update
             };

             // Validate collected data (basic example)
             if (isNaN(updatedData.lead_id) || isNaN(updatedData.customer_id) || updatedData.salesperson.trim() === '' || updatedData.priority.trim() === '' || updatedData.status.trim() === '' || updatedData.form_of_contact.trim() === '') {
                 alert('Please fill in all required fields with valid data.');
                 return; // Stop if data is invalid
             }


             // Convert status name back to numerical status_ID
             const statusMap = { 'New': 1, 'Contacted': 2, 'In Progress': 3, 'Closed': 4 };
             // Check if the entered status name is valid
             if (!statusMap.hasOwnProperty(updatedData.status)) {
                 alert(`Invalid status: "${updatedData.status}". Please use one of: New, Contacted, In Progress, Closed.`);
                 return; // Stop if status is invalid
             }
             updatedData.status = statusMap[updatedData.status];


             // Reconstruct interaction_desc - Consider if this should be editable in a cell instead
             // For now, keeping the dynamic generation for simplicity, but ideally you'd handle this differently.
             updatedData.interaction_desc = `Interaction with customer ID ${updatedData.customer_id} by ${updatedData.salesperson}`;


            // Send updated data to PHP
            fetch(`php/interactions.php`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    sql: '3', // Update case
                    interaction_ID: updatedData.interaction_id,
                    lead_ID: updatedData.lead_id,
                    status: updatedData.status,
                    interaction_desc: updatedData.interaction_desc,
                    priority: updatedData.priority,
                    interaction_date: updatedData.interaction_date,
                    form_of_contact: updatedData.form_of_contact,
                    customer_ID: updatedData.customer_id
                }),
                credentials: 'include'
            }) // Fixed: Removed the extra ')' here
            .then(response => {
                if (!response.ok) {
                    throw new Error(`HTTP error! Status: ${response.status}`);
                }
                return response.json();
            })
            .then(data => {
                if (data.success) {
                    alert('Interaction updated successfully');
                    // Revert cells to non-editable
                    cells.forEach(cell => {
                        cell.contentEditable = 'false';
                        cell.classList.remove('editable');
                    });
                    // Change Save button back to Edit
                         saveButton.textContent = 'Edit';
                         saveButton.classList.remove('save-btn');
                         saveButton.classList.add('edit-btn'); // Change class back to edit-btn
                         // Remove Cancel button
                         if(cancelButton) {
                             cancelButton.remove();
                         }


                        if (deleteButton) {
                            deleteButton.disabled = false;
                            deleteButton.style.opacity = '1';
                        }
                        fetchInteractions(); // Refresh table data to show latest 'Updated' date
                    } else {
                        alert(`Failed to update interaction: ${data.message}`);
                         // Keep cells editable and buttons as Save/Cancel on failure
                    }
                     // Re-enable all edit/delete buttons after saving (whether success or failure)
                     document.querySelectorAll('.interactions table tbody tr .edit-btn, .interactions table tbody tr .delete-btn').forEach(btn => {
                         btn.disabled = false;
                         btn.style.opacity = '1';
                     });
                })
                .catch(error => {
                    console.error('Error updating interaction:', error);
                    alert('Error updating interaction. Please try again.');
                     // Keep cells editable and buttons as Save/Cancel on error
                     // Re-enable all edit/delete buttons after error
                      document.querySelectorAll('.interactions table tbody tr .edit-btn, .interactions table tbody tr .delete-btn').forEach(btn => {
                          btn.disabled = false;
                          btn.style.opacity = '1';
                      });
                });


            } else if (target.classList.contains('cancel-btn')) { // Handle Cancel button click
                 const row = target.closest('tr');
                 if (!row) return;

                 // Revert cell content using data attributes storing original values
                 const cells = row.querySelectorAll('td');
                 cells[1].textContent = row.getAttribute('data-lead-id');
                 cells[2].textContent = row.getAttribute('data-customer-id');
                 cells[3].textContent = row.getAttribute('data-salesperson');
                 cells[4].textContent = row.getAttribute('data-priority');
                 cells[5].textContent = row.getAttribute('data-status');
                 cells[7].textContent = row.getAttribute('data-contact');

                 // Revert cells to non-editable
                 cells.forEach(cell => {
                    cell.contentEditable = 'false';
                    cell.classList.remove('editable');
                 });

                 // Revert Save button back to Edit button
                 const saveButton = row.querySelector('.save-btn');
                 if(saveButton) {
                     saveButton.textContent = 'Edit';
                     saveButton.classList.remove('save-btn');
                     saveButton.classList.add('edit-btn');
                 }


                 // Remove Cancel button
                 target.remove();

                 // Enable Delete button
                 const deleteButton = row.querySelector('.delete-btn');
                 if (deleteButton) {
                    deleteButton.disabled = false;
                    deleteButton.style.opacity = '1';
                 }

                 // Re-enable all edit/delete buttons after canceling
                 document.querySelectorAll('.interactions table tbody tr .edit-btn, .interactions table tbody tr .delete-btn').forEach(btn => {
                     btn.disabled = false;
                     btn.style.opacity = '1';
                 });


            } else if (target.classList.contains('delete-btn')) {
                const row = target.closest('tr');
                if (!row) return;

                const interactionId = target.getAttribute('data-id');
                if (confirm('Are you sure you want to delete this interaction?')) {
                    deleteInteraction(interactionId);
                }
            }
        });
    }


function addInteraction(interactionData) {
    fetch(`php/interactions.php`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            sql: '2',
            lead_ID: interactionData.lead_id,
            status: interactionData.status,
            interaction_desc: interactionData.interaction_desc,
            priority: interactionData.priority,
            interaction_date: interactionData.interaction_date,
            form_of_contact: interactionData.form_of_contact,
            customer_ID: interactionData.customer_id
        }),
        credentials: 'include'
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        if (data.success) {
            alert('Interaction added successfully');
            document.dispatchEvent(new Event('interactionAdded'));
            document.getElementById('addInteractionForm').reset();
            document.getElementById('interactionFormContainer').classList.add('hidden');
            fetchInteractions(); // Refresh the table
        } else {
            alert(`Failed to add interaction: ${data.message}`);
        }
    })
    .catch(error => {
        console.error('Error adding interaction:', error);
        alert('Error adding interaction. Please try again.');
    });
}

function deleteInteraction(interactionId) {
     // This function is now called from the tableBody event listener for the 'delete-btn' click
    fetch(`php/interactions.php`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ sql: '4', interaction_ID: parseInt(interactionId) }),
        credentials: 'include'
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        if (data.success) {
            alert('Interaction deleted successfully');
            fetchInteractions(); // Refresh the table
        } else {
            // The message from PHP is likely the foreign key constraint error or the 'Interaction not found' message
            alert(`Failed to delete interaction: ${data.message}. It might be linked to other data (e.g., Sales records).`);
        }
    })
    .catch(error => {
        console.error('Error deleting interaction:', error);
        alert('Error deleting interaction. Please try again.');
    });
}


function fetchInteractions(search = '') {
    fetch(`php/interactions.php`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ sql: '1', search }),
        credentials: 'include'
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        const tableBody = document.querySelector('.interactions table tbody');
        if (!tableBody) {
            console.error('Interaction table body not found!');
            return;
        }

        tableBody.innerHTML = ''; // Clear existing rows

        if (data && data.length > 0) {
            data.forEach(interaction => {
                const row = tableBody.insertRow();
                // Use data attributes to store original values for easy access during editing/canceling
                 row.setAttribute('data-interaction-id', interaction.interaction_ID);
                 row.setAttribute('data-lead-id', interaction.lead_ID);
                 row.setAttribute('data-customer-id', interaction.customer_ID);
                 row.setAttribute('data-salesperson', interaction.user_ID); // Assuming user_ID is salesperson
                 row.setAttribute('data-priority', interaction.priority);
                 row.setAttribute('data-status', interaction.status);
                 row.setAttribute('data-contact', interaction.form_of_contact);
                 row.setAttribute('data-interaction-desc', interaction.interaction_desc); // Keep description if needed

                row.innerHTML = `
                    <td>${interaction.interaction_ID || 'N/A'}</td>
                    <td>${interaction.lead_ID || 'N/A'}</td>
                    <td>${interaction.customer_ID || 'N/A'}</td>
                    <td>${interaction.user_ID || 'N/A'}</td>
                    <td>${interaction.priority || 'N/A'}</td>
                    <td>${interaction.status || 'N/A'}</td>
                    <td>${new Date(interaction.interaction_date).toLocaleString('en-US', { timeZone: 'Asia/Kuala_Lumpur' }) || 'N/A'}</td>
                    <td>${interaction.form_of_contact || 'N/A'}</td>
                    <td class="action-buttons">
                        <button class="edit-btn" data-id="${interaction.interaction_ID}">Edit</button>
                        <button class="delete-btn" data-id="${interaction.interaction_ID}">Delete</button>
                    </td>
                `;
            });

            // Event listeners are now handled by delegation on tableBody

        } else {
            const row = tableBody.insertRow();
            const cell = row.insertCell(0);
            cell.colSpan = 9;
            cell.textContent = 'No interactions found.';
            cell.style.textAlign = 'center';
        }
    })
    .catch(error => {
        console.error('Error fetching interactions:', error);
        const tableBody = document.querySelector('.interactions table tbody');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="9" style="text-align: center; color: red;">Error loading interactions.</td></tr>';
        }
    });
}


document.addEventListener('DOMContentLoaded', () => {
    const searchForm = document.querySelector('.search form');
    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const searchTerm = searchForm.querySelector('input[name="search"]').value;
            fetchInteractions(searchTerm);
        });
    }

    fetchInteractions(); // Initial fetch
});