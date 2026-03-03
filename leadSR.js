const baseUrl = 'http://localhost/Assignment/php';

document.addEventListener('DOMContentLoaded', () => {
    const toggleFormBtn = document.getElementById('toggleFormBtn');
    const leadFormContainer = document.getElementById('leadFormContainer');

    if (toggleFormBtn && leadFormContainer) {
        toggleFormBtn.addEventListener('click', () => {
            leadFormContainer.classList.toggle('hidden');
        });
    }

    const addLeadForm = document.getElementById('addLeadForm');
    if (addLeadForm) {
        addLeadForm.addEventListener('submit', (e) => {
            e.preventDefault();
            // Collect form data - Make sure these IDs match your form inputs in leadSR.html
            const status = document.getElementById('status').value;
            const userId = parseInt(document.getElementById('userId').value);
            const customerId = parseInt(document.getElementById('customerId').value);
            const description = document.getElementById('leadDescription').value;
            const state = document.getElementById('state').value;

            if (isNaN(userId) || isNaN(customerId)) {
                 alert('User ID and Customer ID must be valid numbers');
                 return;
             }

            const leadData = {
                status: status,
                user_id: userId,
                customer_id: customerId,
                lead_description: description,
                state: state
            };
            addLead(leadData);
        });
    }


    // Event delegation for edit, save, cancel, and delete buttons on the table
    const leadTableBody = document.querySelector('.leads table tbody');
    if (leadTableBody) {
        leadTableBody.addEventListener('click', async (event) => {
            const target = event.target;

            // Handle Edit button click
            if (target.classList.contains('edit-btn')) {
                const row = target.closest('tr');
                if (!row) return;

                // Prevent editing multiple rows at once
                document.querySelectorAll('.leads table tbody tr').forEach(otherRow => {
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
                         // Revert any cells that might be left in editable state
                         otherRow.querySelectorAll('td.editable').forEach(cell => {
                              cell.contentEditable = 'false';
                              cell.classList.remove('editable');
                         });
                    }
                });


                const leadId = target.getAttribute('data-id');
                const editButton = target;
                const deleteButton = row.querySelector('.delete-btn');
                const cells = row.querySelectorAll('td');

                 // Store original values in data attributes for Cancel
                 row.setAttribute('data-original-lead-id', cells[0].textContent);
                 row.setAttribute('data-original-status', cells[1].textContent);
                 row.setAttribute('data-original-user-id', cells[2].textContent);
                 row.setAttribute('data-original-customer-id', cells[3].textContent);
                 row.setAttribute('data-original-description', cells[4].textContent);
                 row.setAttribute('data-original-state', cells[5].textContent);

                // Enable editing for specific cells
                // Assuming order: Lead ID (0), Status (1), Salesperson (2), Customer ID (3), Description (4), State (5), Action (6)
                // Editable indices: Status (1), Salesperson (2), Customer ID (3), Description (4), State (5)
                const editableCellIndices = [1, 2, 3, 4, 5];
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

                const saveButton = target;
                const deleteButton = row.querySelector('.delete-btn');
                const cancelButton = row.querySelector('.cancel-btn');
                const cells = row.querySelectorAll('td');

                // Collect updated data from cells
                // Assuming order: Lead ID (0), Status (1), Salesperson (2), Customer ID (3), Description (4), State (5), Action (6)
                const updatedData = {
                    lead_id: parseInt(cells[0].textContent),
                    status: cells[1].textContent, // Status Name
                    user_id: parseInt(cells[2].textContent), // Salesperson (User ID)
                    customer_id: parseInt(cells[3].textContent), // Customer ID
                    lead_description: cells[4].textContent, // Description
                    state: cells[5].textContent // State (high/medium/low)
                };

                // Basic validation
                if (isNaN(updatedData.lead_id) || isNaN(updatedData.user_id) || isNaN(updatedData.customer_id) || updatedData.status.trim() === '' || updatedData.lead_description.trim() === '' || updatedData.state.trim() === '') {
                    alert('Please fill in all required fields with valid numbers/text.');
                     // Keep cells editable and buttons as Save/Cancel on validation failure
                     return;
                }

                 // Validate State (enum check)
                 const validStates = ['high', 'medium', 'low'];
                 if (!validStates.includes(updatedData.state.toLowerCase())) {
                     alert(`Invalid state: "${updatedData.state}". Please use one of: high, medium, low.`);
                     // Keep cells editable and buttons as Save/Cancel on validation failure
                     return;
                 }
                 // Ensure state is lowercase for backend consistency
                 updatedData.state = updatedData.state.toLowerCase();


                // Send updated data to PHP
                fetch(`php/lead.php`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        sql: '3', // Update case
                        lead_id: updatedData.lead_id,
                        status: updatedData.status, // Send status name, PHP will convert
                        user_id: updatedData.user_id,
                        customer_id: updatedData.customer_id,
                        lead_description: updatedData.lead_description,
                        state: updatedData.state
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
                        alert('Lead updated successfully');
                        // Revert cells to non-editable
                        cells.forEach(cell => {
                            cell.contentEditable = 'false';
                            cell.classList.remove('editable');
                        });
                        // Change Save button back to Edit
                         saveButton.textContent = 'Edit';
                         saveButton.classList.remove('save-btn');
                         saveButton.classList.add('edit-btn');
                         // Remove Cancel button
                         if(cancelButton) {
                             cancelButton.remove();
                         }

                        if (deleteButton) {
                            deleteButton.disabled = false;
                            deleteButton.style.opacity = '1';
                        }
                        fetchLeads(); // Refresh table to show latest data from DB (e.g., updated status name)
                    } else {
                        alert(`Failed to update lead: ${data.message || data.error}`);
                         // Keep cells editable and buttons as Save/Cancel on failure
                    }
                     // Re-enable all edit/delete buttons after saving (whether success or failure)
                     document.querySelectorAll('.leads table tbody tr .edit-btn, .leads table tbody tr .delete-btn').forEach(btn => {
                         btn.disabled = false;
                         btn.style.opacity = '1';
                     });
                })
                .catch(error => {
                    console.error('Error updating lead:', error);
                    alert('Error updating lead. Please try again.');
                     // Keep cells editable and buttons as Save/Cancel on error
                      // Re-enable all edit/delete buttons after error
                       document.querySelectorAll('.leads table tbody tr .edit-btn, .leads table tbody tr .delete-btn').forEach(btn => {
                           btn.disabled = false;
                           btn.style.opacity = '1';
                       });
                });

            } else if (target.classList.contains('cancel-btn')) { // Handle Cancel button click
                 const row = target.closest('tr');
                 if (!row) return;

                 // Revert cell content using data attributes storing original values
                 const cells = row.querySelectorAll('td');
                 cells[0].textContent = row.getAttribute('data-original-lead-id'); // Lead ID (not editable, but good to revert)
                 cells[1].textContent = row.getAttribute('data-original-status');
                 cells[2].textContent = row.getAttribute('data-original-user-id');
                 cells[3].textContent = row.getAttribute('data-original-customer-id');
                 cells[4].textContent = row.getAttribute('data-original-description');
                 cells[5].textContent = row.getAttribute('data-original-state');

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
                 document.querySelectorAll('.leads table tbody tr .edit-btn, .leads table tbody tr .delete-btn').forEach(btn => {
                     btn.disabled = false;
                     btn.style.opacity = '1';
                 });


            } else if (target.classList.contains('delete-btn')) { // Handle Delete button click
                const row = target.closest('tr');
                if (!row) return;

                const leadId = target.getAttribute('data-id');
                if (confirm('Are you sure you want to delete this lead? This will also delete related interactions and sales records.')) { // Added warning about related data
                    deleteLead(leadId);
                }
            }
        });
    }

    // Initial fetch to populate the table
    fetchLeads();
});

function addLead(leadData) {
    fetch(`php/lead.php`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            sql: '2', // Case 2 for insert
            status: leadData.status,
            user_id: leadData.user_id,
            customer_id: leadData.customer_id,
            lead_description: leadData.lead_description,
            state: leadData.state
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
            alert('Lead added successfully');
            // Refresh the table or add the new row
            fetchLeads();
            // Reset and hide the form
            const addLeadForm = document.getElementById('addLeadForm');
            if(addLeadForm) addLeadForm.reset();
            const leadFormContainer = document.getElementById('leadFormContainer');
             if(leadFormContainer) leadFormContainer.classList.add('hidden');
             const toggleFormBtn = document.getElementById('toggleFormBtn');
             if(toggleFormBtn) toggleFormBtn.textContent = 'Add New Lead';
        } else {
            alert(`Failed to add lead: ${data.message || data.error}`); // Use message or error from PHP
        }
    })
    .catch(error => {
        console.error('Error adding lead:', error);
        alert('Error adding lead. Please try again.');
    });
}


function deleteLead(leadId) {
     fetch(`php/lead.php`, {
         method: 'POST',
         headers: {
             'Content-Type': 'application/json'
         },
         body: JSON.stringify({ sql: '4', lead_id: parseInt(leadId) }), // Case 4 for delete, send lead_id as integer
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
             alert('Lead deleted successfully');
             fetchLeads(); // Refresh the table
         } else {
             alert(`Failed to delete lead: ${data.message || data.error}`); // Use message or error from PHP
         }
     })
     .catch(error => {
         console.error('Error deleting lead:', error);
         alert('Error deleting lead. Please try again.');
     });
 }


// Renamed function and corrected selector
function fetchLeads(search = '') {
    fetch(`php/lead.php`, { // Ensure this is lead.php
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
        // Corrected selector to match leadSR.html structure
        const tableBody = document.querySelector('.leads table tbody');
        if (!tableBody) {
            // Corrected error message
            console.error('Lead table body not found!');
            return;
        }

        tableBody.innerHTML = ''; // Clear existing rows

        if (data && data.length > 0) {
            data.forEach(lead => {
                const row = tableBody.insertRow();
                row.innerHTML = `
                    <td>${lead.lead_ID || 'N/A'}</td>
                    <td>${lead.status || 'N/A'}</td>
                    <td>${lead.user_ID || 'N/A'}</td>
                    <td>${lead.customer_ID || 'N/A'}</td>
                    <td>${lead.lead_description || 'N/A'}</td>
                    <td>${lead.state || 'N/A'}</td>
                    <td class="action-buttons">
                        <button class="edit-btn" data-id="${lead.lead_ID}">Edit</button>
                        <button class="delete-btn" data-id="${lead.lead_ID}">Delete</button>
                    </td>
                `;
                // Note: Edit functionality for leads is now implemented via the event listeners above.
            });

            // Event listeners for edit and delete are now handled by delegation on leadTableBody


        } else {
            const row = tableBody.insertRow();
            const cell = row.insertCell(0);
            cell.colSpan = 7; // Adjusted colspan for lead table
            cell.textContent = 'No leads found.';
            cell.style.textAlign = 'center';
        }
    })
    .catch(error => {
        console.error('Error fetching leads:', error); // Corrected error message
        const tableBody = document.querySelector('.leads table tbody');
        if (tableBody) {
             const row = tableBody.insertRow();
             const cell = row.insertCell(0);
             cell.colSpan = 7; // Adjusted colspan
             cell.textContent = 'Error loading leads.';
             cell.style.textAlign = 'center';
             cell.style.color = 'red';
        }
    });
}


document.addEventListener('DOMContentLoaded', () => {
    const searchForm = document.querySelector('.search form');
    if (searchForm) {
        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const searchTerm = searchForm.querySelector('input[name="search"]').value;
            fetchLeads(searchTerm); // Call the renamed function
        });
    }

    // The initial fetch is now inside the main DOMContentLoaded listener
    // It is called after other setups are done.
});