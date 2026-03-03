<?php
session_start();

// Initialize database connection or error handling function
include 'connection.php';
include 'prepared_statements.php';

// Set content type to JSON
header('Content-Type: application/json; charset=utf-8');

// Validate session
if (!isset($_SESSION['role_id']) || !isset($_SESSION['user_id'])) {
    echo json_encode(['error' => 'Unauthorized: Session not set']);
    exit;
}

try {
    if ($_SESSION['role_id'] == 1) {
        $sql = "SELECT n.notification_ID, n.notification_date AS updated_at, i.interaction_desc AS short_description
                FROM notification n
                INNER JOIN interactions i ON n.interaction_ID = i.interaction_ID
                INNER JOIN lead l ON i.lead_ID = l.lead_ID
                WHERE n.notification_date BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 7 DAY)";
        $params = [];
    } else {
        $sql = "SELECT n.notification_ID, n.notification_date AS updated_at, i.interaction_desc AS short_description
                FROM notification n
                INNER JOIN interactions i ON n.interaction_ID = i.interaction_ID
                INNER JOIN lead l ON i.lead_ID = l.lead_ID
                WHERE n.notification_date BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 7 DAY)
                AND l.user_ID = ?";
        $params = [$_SESSION['user_id']];
    }

    $result = executePreparedStatement($sql, $params, true);

    $notifications = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $notifications[] = [
            'notification_id' => $row['notification_ID'],
            'updated_at' => $row['updated_at'],
            'short_description' => $row['short_description']
        ];
    }

    echo json_encode($notifications);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Server error: ' . $e->getMessage()]);
}
?>