<?php
session_start();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-cache, no-store, must-revalidate');
header('Pragma: no-cache');
header('Expires: 0');

include 'connection.php';

function getUsername($user_id) {
    global $conn;
    if (!$conn) {
        error_log('Database connection not established in check_session.php');
        return null;
    }

    $sql = "SELECT username FROM user WHERE user_ID = ?";
    if ($stmt = $conn->prepare($sql)) {
        $stmt->bind_param('i', $user_id);
        $stmt->execute();
        $result = $stmt->get_result();
        $row = $result->fetch_assoc();
        $stmt->close();
        return $row['username'] ?? null;
    } else {
        error_log('Failed to prepare statement in getUsername: ' . $conn->error);
        return null;
    }
}

$response = [
    'isLoggedIn' => isset($_SESSION['log_in']) && $_SESSION['log_in'] === true,
    'role_id' => isset($_SESSION['role_id']) ? $_SESSION['role_id'] : null,
    'username' => isset($_SESSION['user_id']) ? getUsername($_SESSION['user_id']) : null
];

if ($response['isLoggedIn'] && !$response['username']) {
    error_log('Session is logged in but no username found for user_ID: ' . ($_SESSION['user_id'] ?? 'unknown'));
    $response['isLoggedIn'] = false;
    $response['role_id'] = null;
}

echo json_encode($response);
if ($conn) {
    $conn->close();
}
?>