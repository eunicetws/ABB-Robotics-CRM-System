document.addEventListener('DOMContentLoaded', async () => {
    const accountsTableBody = document.getElementById('accountsTableBody');
    const createAccountForm = document.getElementById('create-account-form');
    const accountFormModal = document.getElementById('accountForm');

    if (typeof axios === 'undefined') {
        console.error('Axios is not defined.');
        alert('Failed to load accounts: Axios library is missing.');
        return;
    }

    if (!accountsTableBody) {
        console.error('Account table body not found!');
        return;
    }

    // Make showAccountForm globally accessible
    window.showAccountForm = function() {
        if (accountFormModal) {
            accountFormModal.style.display = 'flex';
        }
    };

    window.closeAccountForm = function() {
        if (accountFormModal) {
            accountFormModal.style.display = 'none';
        }
        if (createAccountForm) {
            createAccountForm.reset();
        }
    };

    if (createAccountForm) {
        createAccountForm.addEventListener('submit', async (event) => {
            event.preventDefault();
            const username = document.getElementById('account-username').value.trim();
            const email = document.getElementById('account-email').value.trim();
            const password = document.getElementById('account-password').value;
            const role = document.getElementById('account-role').value;
            const quotaInput = document.getElementById('account-quota');
            const quota = quotaInput ? parseFloat(quotaInput.value) : 0.00;

            if (!username || !email || !password || !role || (quotaInput && (isNaN(quota) || quota < 0))) {
                 alert('Please fill in all required fields with valid data.');
                 return;
            }

            if (!email.match(/^\S+@\S+\.\S+$/)) {
                alert('Please enter a valid email address.');
                return;
            }

            if (password.length < 8) {
                alert('Password must be at least 8 characters long.');
                return;
            }

            const accountData = {
                sql: '2',
                username,
                user_email: email,
                password,
                role,
                quota
            };

            try {
                const response = await axios.post('php/account.php', accountData, {
                    headers: { 'Content-Type': 'application/json' },
                    withCredentials: true
                });

                if (response.data.success) {
                    closeAccountForm();
                    fetchAccounts();
                    alert('Account created successfully!');
                } else {
                    alert(response.data.message || 'Failed to create account.');
                }
            } catch (error) {
                console.error('Error creating account:', error);
                alert(error.response?.data?.message || 'Error creating account. Please check the server.');
            }
        });
    }

    async function fetchAccounts() {
        try {
            const response = await axios.post('php/account.php', { sql: '1' }, {
                headers: { 'Content-Type': 'application/json' },
                withCredentials: true
            });

            if (response.data && response.data.success === false) {
                 if (response.status === 401 || response.status === 403) {
                      alert('Session expired or unauthorized. Please log in again.');
                      window.location.href = 'login.html';
                 } else {
                     alert(response.data.message || 'Failed to load accounts.');
                 }
                 accountsTableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:red;">Error loading accounts.</td></tr>';
                 return;
            }

            const accounts = response.data;
            accountsTableBody.innerHTML = '';

            if (accounts && accounts.length > 0) {
                 accounts.forEach(account => {
                     const row = document.createElement('tr');
                     row.innerHTML = `
                         <td>${account.username || 'N/A'}</td>
                         <td>${account.email || 'N/A'}</td>
                         <td>${account.role || 'N/A'}</td>
                         <td>${account.createdDate || 'N/A'}</td>
                         <td class="action-buttons">
                             <button class="details-btn" data-id="${account.user_ID}">Details</button>
                             <button class="delete-btn" data-id="${account.user_ID}">Delete</button>
                         </td>
                     `;

                     const detailsButton = row.querySelector('.details-btn');
                     if(detailsButton) {
                         detailsButton.addEventListener('click', () => {
                             const params = new URLSearchParams({
                                 user_ID: account.user_ID,
                                 username: account.username,
                                 email: account.email,
                                 role: account.role,
                                 createdDate: account.createdDate
                             });
                             window.location.href = `accountsDetails.html?${params.toString()}`;
                         });
                     }

                     const deleteButton = row.querySelector('.delete-btn');
                     if(deleteButton) {
                         deleteButton.addEventListener('click', async () => {
                             if (confirm(`Are you sure you want to delete account for ${account.username}?`)) {
                                 await deleteAccount(account.user_ID);
                             }
                         });
                     }

                     accountsTableBody.appendChild(row);
                 });
            } else {
                 accountsTableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:orange;">No accounts found.</td></tr>';
            }

        } catch (error) {
            console.error('Error fetching accounts:', error);
            alert(error.response?.data?.message || 'Failed to load accounts. Please check the server.');
            accountsTableBody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:red;">Error loading accounts.</td></tr>';
        }
    }

    async function deleteAccount(userId) {
        try {
            const response = await axios.post('php/account.php', { sql: '4', user_ID: userId }, {
                headers: { 'Content-Type': 'application/json' },
                withCredentials: true
            });

            if (response.data.success) {
                alert('Account deleted successfully!');
                fetchAccounts();
            } else {
                alert(response.data.message || 'Failed to delete account.');
            }
        } catch (error) {
            console.error('Error deleting account:', error);
            alert(error.response?.data?.message || 'Error deleting account. Please try again.');
        }
    }

    fetchAccounts();

});
