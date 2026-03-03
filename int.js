document.addEventListener('DOMContentLoaded', () => {
    const toggleFormBtn = document.getElementById('toggleFormBtn');
    const interactionFormContainer = document.getElementById('interactionFormContainer');

    if (toggleFormBtn && interactionFormContainer) {
        toggleFormBtn.addEventListener('click', () => {
            interactionFormContainer.classList.toggle('hidden');
        });
    }

    const addInteractionForm = document.getElementById('addInteractionForm');
    if (addInteractionForm) {
        addInteractionForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const leadId = parseInt(document.getElementById('leadId').value);
            const statusId = parseInt(document.getElementById('statusId').value);
            const intDesc = document.getElementById('intDesc').value;
            const priority = document.getElementById('priority').value;
            const formOfContact = document.getElementById('contact').value;

            if (isNaN(leadId) || isNaN(statusId)) {
                alert('Lead ID and Status ID must be valid numbers');
                return;
            }

            const interactionData = {
                lead_ID: leadId,
                status: statusId,
                interaction_desc: intDesc,
                priority: priority,
                interaction_date: new Date().toISOString().slice(0, 19).replace('T', ' '),
                form_of_contact: formOfContact
            };

            addInteraction(interactionData);
        });
    }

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

                document.querySelectorAll('.interactions table tbody tr').forEach(otherRow => {
                    if (otherRow !== row) {
                        otherRow.querySelectorAll('.edit-btn, .delete-btn').forEach(btn => {
                            btn.disabled = true;
                            btn.style.opacity = '0.5';
                        });
                        const otherCancelBtn = otherRow.querySelector('.cancel-btn');
                        if (otherCancelBtn) {
                            otherCancelBtn.click();
                        }
                    }
                });

                const cells = row.querySelectorAll('td');
                const editableCellIndices = [1, 2, 3, 4, 6];

                editableCellIndices.forEach(index => {
                    if (cells[index]) {
                        cells[index].contentEditable = 'true';
                        cells[index].classList.add('editable');
                    }
                });

                editButton.textContent = 'Save';
                editButton.classList.remove('edit-btn');
                editButton.classList.add('save-btn');

                if (!row.querySelector('.cancel-btn')) {
                    const cancelButton = document.createElement('button');
                    cancelButton.textContent = 'Cancel';
                    cancelButton.classList.add('cancel-btn');
                    cancelButton.style.marginLeft = '5px';
                    editButton.parentNode.insertBefore(cancelButton, editButton);
                }

                if (deleteButton) {
                    deleteButton.disabled = true;
                    deleteButton.style.opacity = '0.5';
                }
                if (editableCellIndices.length > 0 && cells[editableCellIndices[0]]) {
                    cells[editableCellIndices[0]].focus();
                }

            } else if (target.classList.contains('save-btn')) {
                const row = target.closest('tr');
                if (!row) return;

                const cells = row.querySelectorAll('td');
                const saveButton = target;
                const deleteButton = row.querySelector('.delete-btn');
                const cancelButton = row.querySelector('.cancel-btn');

                const updatedData = {
                    interaction_ID: parseInt(cells[0].textContent),
                    lead_ID: parseInt(cells[1].textContent),
                    status: parseInt(cells[2].textContent),
                    interaction_desc: cells[3].textContent,
                    priority: cells[4].textContent,
                    form_of_contact: cells[6].textContent
                };

                if (isNaN(updatedData.lead_ID) || isNaN(updatedData.status)) {
                    alert('Lead ID and Status must be valid numbers.');
                    return;
                }

                fetch('php/interactions.php', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        sql: '3',
                        interaction_ID: updatedData.interaction_ID,
                        lead_ID: updatedData.lead_ID,
                        status: updatedData.status,
                        interaction_desc: updatedData.interaction_desc,
                        priority: updatedData.priority,
                        form_of_contact: updatedData.form_of_contact // Fixed typo
                    }),
                    credentials: 'include'
                })
                .then(response => {
                    if (!response.ok) {
                        return response.json().then(err => {
                            throw new Error(`HTTP error! Status: ${response.status} - ${err.error || response.statusText}`);
                        });
                    }
                    return response.json();
                })
                .then(data => {
                    if (data.success) {
                        alert('Interaction updated successfully');
                        const editableCellIndices = [1, 2, 3, 4, 6];
                        editableCellIndices.forEach(index => {
                            if (cells[index]) {
                                cells[index].contentEditable = 'false';
                                cells[index].classList.remove('editable');
                            }
                        });
                        saveButton.textContent = 'Edit';
                        saveButton.classList.remove('save-btn');
                        saveButton.classList.add('edit-btn');
                        if (cancelButton) {
                            cancelButton.remove();
                        }
                        if (deleteButton) {
                            deleteButton.disabled = false;
                            deleteButton.style.opacity = '1';
                        }
                        fetchInteractions();
                    } else {
                        alert(`Failed to update interaction: ${data.message || 'Unknown error'}`);
                    }
                    document.querySelectorAll('.interactions table tbody tr .edit-btn, .interactions table tbody tr .delete-btn').forEach(btn => {
                        btn.disabled = false;
                        btn.style.opacity = '1';
                    });
                })
                .catch(error => {
                    console.error('Error updating interaction:', error);
                    alert('Error updating interaction: ' + error.message);
                    document.querySelectorAll('.interactions table tbody tr .edit-btn, .interactions table tbody tr .delete-btn').forEach(btn => {
                        btn.disabled = false;
                        btn.style.opacity = '1';
                    });
                });

            } else if (target.classList.contains('cancel-btn')) {
                const row = target.closest('tr');
                if (!row) return;

                const cells = row.querySelectorAll('td');
                const editableCellIndices = [1, 2, 3, 4, 6];

                cells[editableCellIndices[0]].textContent = row.getAttribute('data-lead-id');
                cells[editableCellIndices[1]].textContent = row.getAttribute('data-status-id');
                cells[editableCellIndices[2]].textContent = row.getAttribute('data-intDesc');
                cells[editableCellIndices[3]].textContent = row.getAttribute('data-priority');
                cells[editableCellIndices[4]].textContent = row.getAttribute('data-contact');

                editableCellIndices.forEach(index => {
                    if (cells[index]) {
                        cells[index].contentEditable = 'false';
                        cells[index].classList.remove('editable');
                    }
                });

                const saveButton = row.querySelector('.save-btn');
                if (saveButton) {
                    saveButton.textContent = 'Edit';
                    saveButton.classList.remove('save-btn');
                    saveButton.classList.add('edit-btn');
                    saveButton.setAttribute('data-id', row.getAttribute('data-interaction-id'));
                }

                target.remove();

                const deleteButton = row.querySelector('.delete-btn');
                if (deleteButton) {
                    deleteButton.disabled = false;
                    deleteButton.style.opacity = '1';
                }

                document.querySelectorAll('.interactions table tbody tr .edit-btn, .interactions table tbody tr .delete-btn').forEach(btn => {
                    btn.disabled = false;
                    btn.style.opacity = '1';
                });

            } else if (target.classList.contains('delete-btn')) {
                const row = target.closest('tr');
                if (!row) return;

                const interactionId = target.getAttribute('data-id');
                if (!interactionId || isNaN(parseInt(interactionId))) {
                    alert('Invalid interaction ID');
                    return;
                }
                if (confirm('Are you sure you want to delete this interaction?')) {
                    deleteInteraction(interactionId);
                }
            }
        });
    }
});

function addInteraction(interactionData) {
    fetch('php/interactions.php', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            sql: '2',
            lead_ID: interactionData.lead_ID,
            status: interactionData.status,
            interaction_desc: interactionData.interaction_desc,
            priority: interactionData.priority,
            interaction_date: interactionData.interaction_date,
            form_of_contact: interactionData.form_of_contact
        }),
        credentials: 'include'
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => {
                throw new Error(`HTTP error! Status: ${response.status} - ${err.error || response.statusText}`);
            });
        }
        return response.json();
    })
    .then(data => {
        if (data.success) {
            alert('Interaction added successfully');
            document.dispatchEvent(new Event('interactionAdded'));
            document.getElementById('addInteractionForm').reset();
            document.getElementById('interactionFormContainer').classList.add('hidden');
            fetchInteractions();
        } else {
            alert(`Failed to add interaction: ${data.message || 'Unknown error'}`);
        }
    })
    .catch(error => {
        console.error('Error adding interaction:', error);
        alert('Error adding interaction: ' + error.message);
    });
}

function deleteInteraction(interactionId) {
    if (!interactionId || isNaN(parseInt(interactionId))) {
        console.error('Invalid interaction ID:', interactionId);
        alert('Invalid interaction ID');
        return;
    }
    const payload = { sql: '4', interaction_ID: parseInt(interactionId) };
    console.log('Delete payload:', payload);
    fetch('php/interactions.php', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload),
        credentials: 'include'
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => {
                throw new Error(`HTTP error! Status: ${response.status} - ${err.error || response.statusText}`);
            });
        }
        return response.json();
    })
    .then(data => {
        if (data.success) {
            alert('Interaction deleted successfully');
            fetchInteractions();
        } else {
            console.error('Failed to delete interaction:', data.message);
            alert(`Failed to delete interaction: ${data.message || 'Unknown error'}`);
        }
    })
    .catch(error => {
        console.error('Error deleting interaction:', error);
        alert('Error deleting interaction: ' + error.message);
    });
}

function fetchInteractions(search = '') {
    fetch('php/interactions.php', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ sql: '1', search }),
        credentials: 'include'
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(err => {
                throw new Error(`HTTP error! Status: ${response.status} - ${err.error || response.statusText}`);
            });
        }
        return response.json();
    })
    .then(data => {
        const tableBody = document.querySelector('.interactions table tbody');
        if (!tableBody) {
            console.error('Interaction table body not found!');
            return;
        }

        tableBody.innerHTML = '';

        if (Array.isArray(data) && data.length > 0) {
            data.forEach(interaction => {
                const interactionId = interaction.interaction_ID || 'N/A';
                const leadId = interaction.lead_ID || 'N/A';
                const status = interaction.status || 'N/A';
                const description = interaction.interaction_desc || 'N/A';
                const priority = interaction.priority || 'N/A';
                const formOfContact = interaction.form_of_contact || 'N/A';
                const interactionDate = interaction.interaction_date ? new Date(interaction.interaction_date).toLocaleString('en-US', { timeZone: 'Asia/Kuala_Lumpur' }) : 'N/A';

                const row = tableBody.insertRow();
                row.setAttribute('data-interaction-id', interaction.interaction_ID);
                row.setAttribute('data-lead-id', interaction.lead_ID);
                row.setAttribute('data-status-id', interaction.status);
                row.setAttribute('data-intDesc', interaction.interaction_desc);
                row.setAttribute('data-priority', interaction.priority);
                row.setAttribute('data-interaction_date', interaction.interaction_date);
                row.setAttribute('data-contact', interaction.form_of_contact);

                row.innerHTML = `
                    <td>${interactionId}</td>
                    <td>${leadId}</td>
                    <td>${status}</td>
                    <td>${description}</td>
                    <td>${priority}</td>
                    <td>${interactionDate}</td>
                    <td>${formOfContact}</td>
                    <td class="action-buttons">
                        <button class="edit-btn" data-id="${interactionId}">Edit</button>
                        <button class="delete-btn" data-id="${interactionId}">Delete</button>
                    </td>
                `;
            });
        } else {
            const row = tableBody.insertRow();
            const cell = row.insertCell(0);
            cell.colSpan = 8;
            cell.textContent = 'No interactions found.';
            cell.style.textAlign = 'center';
        }
    })
    .catch(error => {
        console.error('Error fetching interactions:', error);
        const tableBody = document.querySelector('.interactions table tbody');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: red;">Error loading interactions.</td></tr>';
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

    fetchInteractions();
});