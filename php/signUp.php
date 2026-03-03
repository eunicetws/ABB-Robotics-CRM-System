<?php
include 'connection.php';
include 'prepared_statements.php';

function signUp($username, $password) {
    $sql = "INSERT INTO user (role_ID, username, password) VALUES (1, ?, ?)";
    $params = [$username, $password];
    return executePreparedStatement($sql, $params,false);
}

function selectUsername($username) {
    $sql = "SELECT COUNT(*) FROM user WHERE username = ?";
    $params = [$username];
    $result = executePreparedStatement($sql, $params, true);
    $row = $result->fetch_row(); // Use fetch_row or fetch_assoc
    return $row[0]; // This will return the count value
}

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    header('Content-Type: application/json; charset=utf-8');
    $data = json_decode(file_get_contents("php://input"));
    $username = rtrim($data->username, " ");
    $password = $data->password;
    
    if ( !(empty($username)) && !(empty($password)) ){
        $same = selectUsername($username);
    }
    if ( $same != 0) { 
        echo json_encode(["success" => false, "message" => "Please pick another username"]);
    } else {
        $result = signUp($username, $password);
        if ($result) {
            echo json_encode(["success" => true, "message" => "Sign up successful! Please log in."]);
        } else {
            echo json_encode(["success" => false, "message" => "Failed: "]);
        }
    }
}

?>