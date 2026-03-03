<?php
include 'connection.php';
include 'prepared_statements.php';

session_start();
function logIn($username, $password, $role_id) {
    $sql = "SELECT user_id, username, password, role_id FROM user WHERE username = ? AND role_id = ?";
    $params = [$username, $role_id];
    $result = executePreparedStatement($sql, $params, true);

    if ($result && $row = $result->fetch_assoc()) {
        if ($row["password"] == $password) {
            $_SESSION['log_in'] = true;
            $_SESSION['role_id'] = $role_id;
            $_SESSION['user_id'] = $row["user_id"]; 
            echo json_encode(["success" => true]);
        } else {
            echo json_encode(["success" => false, "message" => "Wrong password"]);
        }
    } else {
        echo json_encode(["success" => false, "message" => "Wrong username"]);
    }
}


if ($_SERVER["REQUEST_METHOD"] == "POST") {
    header('Content-Type: application/json; charset=utf-8');
    $data = json_decode(file_get_contents("php://input"));
    $username = rtrim($data->username, " ");
    $password = $data->password;
    $role_id = $data -> role_id;
    
    logIn($username, $password, $role_id);
}

?>