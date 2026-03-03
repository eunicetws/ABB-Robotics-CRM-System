function addNotificationToTable(notification) {
    const tableBody = document.getElementById("notificationTableBody");
    if (!tableBody) {
        console.error("Error: Notification table body not found.");
        return;
    }

    const { notification_id, updated_at, short_description } = notification;

    const newRow = document.createElement("tr");
    newRow.innerHTML = `
        <td>${notification_id || 'N/A'}</td>
        <td>${updated_at ? new Date(updated_at).toLocaleString('en-US', { timeZone: 'Asia/Kuala_Lumpur' }) : 'N/A'}</td>
        <td>${short_description || 'No description'}</td>
    `;

    tableBody.prepend(newRow);

    newRow.classList.add("new-notification");
    setTimeout(() => newRow.classList.remove("new-notification"), 2000);

    const maxNotifications = 10;
    while (tableBody.children.length > maxNotifications) {
        tableBody.removeChild(tableBody.lastChild);
    }
}