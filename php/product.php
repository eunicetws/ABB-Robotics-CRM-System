<?php
include 'connection.php';
include 'prepared_statements.php';
// include 'check_session.php';
session_start();

$_SESSION['role_id'];
$_SESSION['user_id'];

if (!isset($_SESSION['role_id']) || !isset($_SESSION['user_id'])) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Unauthorized: Session not set']);
    exit;
}

function getProducts($search) {
    if (empty($search)) {
        $sql = "SELECT * FROM product";
        $params = [];
        
        $result = executePreparedStatement($sql, $params, true);

        $data = [];
        while ($row = mysqli_fetch_assoc($result)) {
            $data[] = $row;
        }
        echo json_encode($data);
    } else {
        $sql = "SELECT * FROM product WHERE 
                product_name LIKE ? 
                OR product_desc LIKE ? 
                OR unit_cost LIKE ? 
                OR unit_price LIKE ? 
                OR margin_price LIKE ?";
        $searchChar = "%" . $search . "%";
        $params = array_fill(0, 5, $searchChar);

        $result = executePreparedStatement($sql, $params, true);

        $data = [];
        while ($row = mysqli_fetch_assoc($result)) {
            $data[] = $row;
        }
        echo json_encode($data);
    }
}

function updateProduct($product_id, $product_name, $product_desc, $unit_cost, $unit_price) {
    $sql = "UPDATE product 
            SET product_name = ?, product_desc = ?, unit_cost = ?, unit_price = ?, margin_price = ?
            WHERE product_id = ?";
    $margin_price = $unit_price - $unit_cost;
    $params = [$product_name, $product_desc, $unit_cost, $unit_price, $margin_price, $product_id];
    $result = executePreparedStatement($sql, $params, false);

    if ($result) {
        echo json_encode(["success" => true]);
    } else {
        echo json_encode(["success" => false, "message" => "Failed to update product"]);
    }
}


function checkProductName($product_name) {
    $sql = "SELECT COUNT(*) FROM product WHERE product_name = ?";
    $params = [$product_name];
    $result = executePreparedStatement($sql, $params, true);
    $row = $result->fetch_row();
    return $row[0];
}

function insertProduct($product_name, $product_desc, $unit_cost, $unit_price) {
    if (checkProductName($product_name) == 0) {
        $sql = "INSERT INTO product (product_name, product_desc, unit_cost, unit_price, margin_price) 
                VALUES (?, ?, ?, ?, ?)";
        $margin_price = $unit_price - $unit_cost;
        $params = [$product_name, $product_desc, $unit_cost, $unit_price, $margin_price];
        $result = executePreparedStatement($sql, $params, false);
        
        if ($result) {
            echo json_encode(["success" => true]);
        } else {
            echo json_encode(["success" => false, "message" => "Failed to insert product"]);
        }
    } else {
        echo json_encode(["success" => false, "message" => "Product name already exists"]);
    }
}

// New function for deleting product
function deleteProduct($product_id) {
    $sql = "DELETE FROM product WHERE product_ID = ?";
    $params = [$product_id];
    $result = executePreparedStatement($sql, $params, false);
    
    if ($result) {
        echo json_encode(["success" => true]);
    } else {
        echo json_encode(["success" => false, "message" => "Failed to delete product"]);
    }
}

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    header('Content-Type: application/json; charset=utf-8');
    $data = json_decode(file_get_contents("php://input"));
    
    if ($data->sql == '1') { // Select
        getProducts($data->search);
    } elseif ($data->sql == '2') { // Insert
        insertProduct(
            $data->name,
            $data->description,
            $data->unitCost,
            $data->unitPrice
        );
    } elseif ($data->sql == '3') { // Delete
        deleteProduct($data->productId);
    }
    elseif ($data->sql == '4') { // Update
        updateProduct(
            $data->productId,
            $data->name,
            $data->description,
            $data->unitCost,
            $data->unitPrice
        );
    }
}
?>
