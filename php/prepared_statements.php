<?php
include 'connection.php';

function executePreparedStatement($sql, $params, $select) {
    global $conn;
    $stmt = $conn->prepare($sql);

    if (!$stmt) {
        die("Prepare failed: " . $conn->error);
    }

    if (!empty($params)) {
        $stmt->bind_param(str_repeat('s', count($params)), ...$params);
    }

    if ($select){
        $stmt->execute();
        $result = $stmt->get_result();
    }else{
        $result = $stmt->execute();
    }

    $stmt->close();

    return $result;
}
?>
