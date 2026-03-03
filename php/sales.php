<?php
include 'connection.php';
include 'prepared_statements.php';
session_start();

function getSales($search) {
    if (empty($search)) {
        $sql = "SELECT * FROM sales";
        $params = [];
        $result = executePreparedStatement($sql, $params, true);
        $data = [];
        while ($row = mysqli_fetch_assoc($result)) {
            $data[] = $row;
        }
        header('Content-Type: application/json');
        echo json_encode($data);
    } else {
        $sql = "SELECT * FROM sales WHERE 
                total_amount LIKE ?";
        $searchChar = "%" . $search . "%";
        $params = array_fill(0, 1, $searchChar);

        $result = executePreparedStatement($sql, $params, true);

        $data = [];
        while ($row = mysqli_fetch_assoc($result)) {
            $data[] = $row;
        }
        echo json_encode($data);
    }
}

function insertSale($interaction_id, $product_id, $total_amount, $quantity) {
    $sql = "INSERT INTO sales (interaction_ID, product_ID, total_amount, quantity) VALUES (?, ?, ?, ?)";
    $params = [$interaction_id, $product_id, $total_amount, $quantity];
    $result = executePreparedStatement($sql, $params, false);
    header('Content-Type: application/json');
    echo json_encode(["success" => $result, "error" => $result ? null : "Failed to insert sale"]);
}

function updateSale($sales_id, $interaction_id, $product_id, $total_amount, $quantity) {
    $sql = "UPDATE sales SET interaction_ID = ?, product_ID = ?, total_amount = ?, quantity = ? WHERE sales_ID = ?";
    $params = [$interaction_id, $product_id, $total_amount, $quantity, $sales_id];
    $result = executePreparedStatement($sql, $params, false);
    header('Content-Type: application/json');
    echo json_encode(["success" => $result, "error" => $result ? null : "Failed to update sale"]);
}

function deleteSale($sales_id) {
    $sql = "DELETE FROM sales WHERE sales_ID = ?";
    $params = [$sales_id];
    $result = executePreparedStatement($sql, $params, false);
    header('Content-Type: application/json');
    echo json_encode(["success" => $result, "error" => $result ? null : "Failed to delete sale"]);
}

// Handle requests
if ($_SERVER['REQUEST_METHOD'] == 'GET') {
    getSales("");
} elseif ($_SERVER['REQUEST_METHOD'] == 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);
    if ($data['sql'] == 'insert_sale') {
        insertSale($data['interaction_id'], $data['product_id'], $data['total_amount'], $data['quantity']);
    } elseif ($data['sql'] == 'update_sale') {
        updateSale($data['sales_id'], $data['interaction_id'], $data['product_id'], $data['total_amount'], $data['quantity']);
    } elseif ($data['sql'] == 'delete_sale') {
        deleteSale($data['sales_id']);
    } else if ($data['sql'] == 'search_sales') {
        getSales($data['search']);
    }
}
?>