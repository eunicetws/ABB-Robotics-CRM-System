<?php
$servername = "localhost";
$username = "root";
$password = "root";
$database = "abb_robotics";

$conn = new mysqli($servername, $username, $password, $database);

if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}
// echo "Connected successfully";
?>