document.addEventListener('DOMContentLoaded', () => {
  // Verify Axios is loaded
  if (typeof axios === 'undefined') {
    console.error('Axios is not defined. Ensure the Axios library is included.');
    alert('Failed to load account details: Axios library is missing.');
    return;
  }

  const usernameInput = document.getElementById('account-username');
  const emailInput = document.getElementById('account-email');
  const roleSelect = document.getElementById('account-role');
  const createdDateInput = document.getElementById('account-created-date');
  const activityTimeline = document.getElementById('activityTimeline');
  const saveBtn = document.getElementById('save-changes-btn');

  // Parse URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  console.log('URL Parameters:', Object.fromEntries(urlParams));
  const user_ID = urlParams.get('user_ID') || 0;
  const username = urlParams.get('username') || 'N/A';
  const email = urlParams.get('email') || 'N/A';
  const role = urlParams.get('role') || 'Admin';
  const createdDate = urlParams.get('createdDate') || 'N/A';

  // Populate fields
  if (usernameInput && emailInput && roleSelect && createdDateInput) {
    usernameInput.value = username;
    emailInput.value = email;
    roleSelect.value = role;
    createdDateInput.value = createdDate;
  } else {
    console.error('One or more account detail elements not found');
    alert('Failed to display account details.');
  }

  // Save changes
  if (saveBtn) {
    saveBtn.addEventListener('click', async () => {
      const updatedUsername = usernameInput.value.trim();
      const updatedEmail = emailInput.value.trim();
      const updatedRole = roleSelect.value;

      // Client-side validation
      if (!updatedUsername) {
        alert('Username is required.');
        return;
      }
      if (!updatedEmail.match(/^\S+@\S+\.\S+$/)) {
        alert('Please enter a valid email address.');
        return;
      }
      if (!['Admin', 'Sales Representative'].includes(updatedRole)) {
        alert('Invalid role selected.');
        return;
      }

      const payload = {
        sql: '3',
        user_ID: parseInt(user_ID),
        username: updatedUsername,
        user_email: updatedEmail,
        role: updatedRole,
        changed_by: 1 // TODO: Replace with logged-in admin's user_ID
      };
      console.log('Saving changes:', payload);

      try {
        const response = await axios.post('php/account.php', payload, {
          headers: { 'Content-Type': 'application/json' }
        });
        console.log('Save response:', response.data);
        if (response.data.success) {
          alert('Account updated successfully!');
          // Update URL parameters
          const newParams = new URLSearchParams({
            user_ID,
            username: updatedUsername,
            email: updatedEmail,
            role: updatedRole,
            createdDate
          });
          window.history.replaceState({}, '', `accountsDetails.html?${newParams.toString()}`);
          // Refresh timeline
          fetchActivityTimeline();
        } else {
          alert(response.data.message || 'Failed to update account.');
        }
      } catch (error) {
        console.error('Error updating account:', {
          message: error.message,
          response: error.response ? error.response.data : null,
          status: error.response ? error.response.status : null
        });
        const errorMessage = error.response?.data?.message || 'Error updating account. Please check the server.';
        alert(errorMessage);
      }
    });
  }

  // Fetch activity timeline
  async function fetchActivityTimeline() {
    if (!activityTimeline) {
      console.error('activityTimeline element not found');
      alert('Failed to display activity timeline.');
      return;
    }

    activityTimeline.innerHTML = '';
    const payload = { sql: '5', user_ID: parseInt(user_ID) };
    console.log('Fetching timeline:', payload);

    try {
      const response = await axios.post('php/account.php', payload, {
        headers: { 'Content-Type': 'application/json' }
      });
      console.log('Timeline response:', response.data);
      if (response.data.success) {
        const activities = response.data.activities;
        activities.forEach(activity => {
          const timelineEntry = document.createElement('div');
          timelineEntry.classList.add('timeline-entry');
          let content = activity.changed_field === 'Account Creation'
            ? activity.new_value
            : `${activity.changed_field} changed from "${activity.old_value}" to "${activity.new_value}" by ${activity.changed_by}.`;
          timelineEntry.innerHTML = `
            <div class="timeline-date">${activity.change_date}</div>
            <div class="timeline-content">
              <p>${content}</p>
            </div>
          `;
          activityTimeline.appendChild(timelineEntry);
        });
      } else {
        alert(response.data.message || 'Failed to load activity timeline.');
      }
    } catch (error) {
      console.error('Error fetching timeline:', {
        message: error.message,
        response: error.response ? error.response.data : null,
        status: error.response ? error.response.status : null
      });
      const errorMessage = error.response?.data?.message || 'Failed to load activity timeline. Please check the server.';
      alert(errorMessage);
    }
  }

  // Initial fetch with delay to avoid extension conflicts
  setTimeout(fetchActivityTimeline, 1000);
});