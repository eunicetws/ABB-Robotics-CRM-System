<?php
// log_out.php
session_start();
session_unset();
session_destroy();
$_SESSION = array();

header('Content-Type: application/json; charset=utf-8');
echo json_encode(['success' => true, 'message' => 'Logged out successfully']);
?>