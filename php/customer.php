<?php
// customer.php

// Enable error reporting for development/debugging - REMOVE OR ADJUST FOR PRODUCTION
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

// Set headers for JSON response and CORS
header('Content-Type: application/json; charset=utf-8');
// WARNING: Access-Control-Allow-Origin * is DANGEROUS in production.
// Replace * with the specific origin(s) that are allowed to access this script.
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// Include database connection and prepared statement helper
include 'connection.php';
include 'prepared_statements.php';

// Start the session to access session variables
session_start();

// --- Functions for Customer Operations ---

/**
 * Retrieves customer records based on search term.
 */
function getCustomers($search) {
    global $conn;

    // Check if user is logged in
    if (!isset($_SESSION['log_in']) || $_SESSION['log_in'] !== true) {
        error_log("Unauthorized access attempt to getCustomers.");
        echo json_encode(['success' => false, 'message' => 'Unauthorized access']);
        return;
    }

    $sql = "SELECT customer_ID, customer_name, phone_no, address, notes, company FROM customer";
    $params = [];

    if (!empty($search)) {
        $searchChar = "%" . $search . "%";
        $sql .= " WHERE CAST(customer_ID AS CHAR) LIKE ?
                  OR customer_name LIKE ?
                  OR phone_no LIKE ?
                  OR address LIKE ?
                  OR notes LIKE ?
                  OR company LIKE ?";
        $params = [$searchChar, $searchChar, $searchChar, $searchChar, $searchChar, $searchChar, $searchChar];
    }

    error_log("Customer SQL Query: " . $sql);
    error_log("Customer Params: " . json_encode($params));

    $result = executePreparedStatement($sql, $params, true);

    if ($result === false) {
        echo json_encode(['success' => false, 'message' => 'Database query failed']);
        return;
    }

    $data = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $data[] = $row;
    }

    error_log("Fetched " . count($data) . " customers.");
    echo json_encode($data);
}

/**
 * Inserts a new customer record.
 */
function insertCustomer($customer_name, $phone_no, $address, $notes, $company) {
    global $conn;

    if (empty($customer_name) || empty($phone_no) || empty($address)) {
        error_log("Insert customer failed: Missing required fields - customer_name: '$customer_name', phone_no: '$phone_no', address: '$address'");
        echo json_encode(["success" => false, "error" => "Customer name, phone, and address are required"]);
        return;
    }

    $conn->begin_transaction();
    try {
        $sql = "INSERT INTO customer (customer_name, phone_no, address, notes, company)
                VALUES (?, ?, ?, ?, ?)";
        $params = [$customer_name, $phone_no, $address, $notes, $company];

        error_log("Insert customer SQL: " . $sql);
        error_log("Insert customer params: " . json_encode($params));

        $result = executePreparedStatement($sql, $params, false);

        if ($result) {
            $conn->commit();
            error_log("Customer inserted successfully: customer_name='$customer_name'");
            echo json_encode(["success" => true, "message" => "Customer added successfully"]);
        } else {
            $conn->rollback();
            error_log("Insert customer failed: No rows affected");
            echo json_encode(["success" => false, "message" => "Failed to add customer"]);
        }
    } catch (Exception $e) {
        $conn->rollback();
        error_log("Insert customer transaction failed: " . $e->getMessage());
        echo json_encode(["success" => false, "error" => "Server error while adding customer: " . $e->getMessage()]);
    }
}

/**
 * Updates an existing customer record.
 */
function updateCustomer($customer_id, $customer_name, $phone_no, $address, $notes, $company) {
    global $conn;

    if (empty($customer_name) || empty($phone_no) || empty($address)) {
        error_log("Update customer failed: Missing required fields - customer_id: '$customer_id', customer_name: '$customer_name', phone_no: '$phone_no', address: '$address'");
        echo json_encode(["success" => false, "error" => "Customer name, phone, and address are required for update"]);
        return;
    }

    $customer_id = filter_var($customer_id, FILTER_VALIDATE_INT);
    if ($customer_id === false || $customer_id <= 0) {
        error_log("Update customer failed: Invalid customer ID - customer_id: '$customer_id'");
        echo json_encode(["success" => false, "error" => "Invalid customer ID"]);
        return;
    }

    $sql_check = "SELECT customer_ID FROM customer WHERE customer_ID = ?";
    $stmt_check = $conn->prepare($sql_check);
    if (!$stmt_check) {
        error_log("Update customer check prepare failed: " . $conn->error);
        echo json_encode(["success" => false, "error" => "Server error checking customer existence"]);
        return;
    }
    $stmt_check->bind_param('i', $customer_id);
    $stmt_check->execute();
    $result_check = $stmt_check->get_result();
    if ($result_check->num_rows === 0) {
        error_log("Update customer failed: Customer not found - customer_id: '$customer_id'");
        echo json_encode(["success" => false, "message" => "Customer not found"]);
        $stmt_check->close();
        return;
    }
    $stmt_check->close();

    $conn->begin_transaction();
    try {
        $sql = "UPDATE customer SET
                customer_name = ?,
                phone_no = ?,
                address = ?,
                notes = ?,
                company = ?
                WHERE customer_ID = ?";
        $params = [$customer_name, $phone_no, $address, $notes, $company, $customer_id];

        error_log("Update customer SQL: " . $sql);
        error_log("Update customer params: " . json_encode($params));

        $result = executePreparedStatement($sql, $params, false);

        if ($result) {
            $conn->commit();
            error_log("Customer updated successfully: customer_id='$customer_id'");
            echo json_encode(["success" => true, "message" => "Customer updated successfully"]);
        } else {
            $conn->rollback();
            error_log("Update customer failed: No rows affected - customer_id: '$customer_id'");
            echo json_encode(["success" => false, "message" => "Failed to update customer"]);
        }
    } catch (Exception $e) {
        $conn->rollback();
        error_log("Update customer transaction failed: " . $e->getMessage());
        echo json_encode(["success" => false, "error" => "Server error while updating customer: " . $e->getMessage()]);
    }
}

/**
 * Deletes a customer record after checking for dependencies.
 */
function deleteCustomer($customer_id) {
    global $conn;

    // Log session details for debugging
    error_log("deleteCustomer called: customer_id='$customer_id', session_log_in=" . (isset($_SESSION['log_in']) ? $_SESSION['log_in'] : 'unset') . ", session_role_id=" . (isset($_SESSION['role_id']) ? $_SESSION['role_id'] : 'unset'));

    // Check if user is admin (role_ID = 1)
    if (!isset($_SESSION['role_id']) || $_SESSION['role_id'] != 1) {
        error_log("Non-admin attempted to delete customer: user_ID=" . ($_SESSION['user_id'] ?? 'unknown') . ", customer_id='$customer_id'");
        echo json_encode(['success' => false, 'message' => 'Only admins can delete customers']);
        return;
    }

    $customer_id = filter_var($customer_id, FILTER_VALIDATE_INT);
    if ($customer_id === false || $customer_id <= 0) {
        error_log("Delete customer failed: Invalid customer ID - customer_id: '$customer_id'");
        echo json_encode(["success" => false, "error" => "Invalid customer ID"]);
        return;
    }

    // Check if customer exists
    $sql_check = "SELECT customer_ID FROM customer WHERE customer_ID = ?";
    $stmt_check = $conn->prepare($sql_check);
    if (!$stmt_check) {
        error_log("Delete customer check prepare failed: " . $conn->error);
        echo json_encode(["success" => false, "error" => "Server error checking customer existence"]);
        return;
    }
    $stmt_check->bind_param('i', $customer_id);
    $stmt_check->execute();
    $result_check = $stmt_check->get_result();
    if ($result_check->num_rows === 0) {
        error_log("Delete customer: Customer not found, treating as success - customer_id: '$customer_id'");
        echo json_encode(["success" => true, "message" => "Customer already deleted or not found"]);
        $stmt_check->close();
        return;
    }
    $stmt_check->close();

    // Check for dependent records in 'lead' table
    $sql_lead_check = "SELECT COUNT(*) AS count FROM lead WHERE customer_ID = ?";
    $stmt_lead_check = $conn->prepare($sql_lead_check);
    if (!$stmt_lead_check) {
        error_log("Prepare failed for lead check: " . $conn->error);
        echo json_encode(["success" => false, "error" => "Server error checking dependencies"]);
        return;
    }
    $stmt_lead_check->bind_param('i', $customer_id);
    $stmt_lead_check->execute();
    $result_lead_check = $stmt_lead_check->get_result();
    $row_lead = $result_lead_check->fetch_assoc();
    $stmt_lead_check->close();

    error_log("Lead check for customer_id='$customer_id': count=" . $row_lead['count']);

    if ($row_lead['count'] > 0) {
        error_log("Delete customer blocked: Customer has associated leads - customer_id: '$customer_id', lead_count: " . $row_lead['count']);
        echo json_encode(["success" => false, "message" => "Cannot delete customer with associated leads"]);
        return;
    }

    $conn->begin_transaction();
    try {
        $sql = "DELETE FROM customer WHERE customer_ID = ?";
        $params = [$customer_id];

        error_log("Delete customer SQL: " . $sql);
        error_log("Delete customer params: " . json_encode($params));

        $result = executePreparedStatement($sql, $params, false);

        if ($result) {
            $conn->commit();
            error_log("Customer deleted successfully: customer_id='$customer_id', affected_rows=" . $conn->affected_rows);
            echo json_encode(["success" => true, "message" => "Customer deleted successfully"]);
        } else {
            $conn->rollback();
            error_log("Delete customer failed: Query execution failed - customer_id: '$customer_id'");
            echo json_encode(["success" => false, "error" => "Failed to delete customer: Query execution failed"]);
        }
    } catch (Exception $e) {
        $conn->rollback();
        error_log("Delete customer transaction failed: " . $e->getMessage());
        echo json_encode(["success" => false, "error" => "Server error while deleting customer: " . $e->getMessage()]);
    }
}

/**
 * POST Request Handling
 */
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $data = json_decode(file_get_contents("php://input"), true);

    if (json_last_error() !== JSON_ERROR_NONE || !is_array($data)) {
        error_log("Failed to decode JSON input: " . json_last_error_msg());
        echo json_encode(['success' => false, 'message' => 'Invalid JSON input']);
        exit;
    }

    if (!isset($data['sql'])) {
        error_log("Invalid request: sql parameter missing");
        echo json_encode(['success' => false, 'message' => 'Invalid request: sql parameter missing']);
        exit;
    }

    if (!isset($_SESSION['log_in']) || $_SESSION['log_in'] !== true) {
        error_log("Unauthorized access attempt to customer.php action: " . $data['sql']);
        echo json_encode(['success' => false, 'message' => 'Unauthorized access']);
        exit;
    }

    error_log("Processing request: sql=" . $data['sql']);

    switch ($data['sql']) {
        case 1: // GET/SELECT CUSTOMERS
            getCustomers($data['search'] ?? '');
            break;

        case 2: // INSERT CUSTOMER
            insertCustomer(
                $data['customer_name'] ?? '',
                $data['phone_no'] ?? '',
                $data['address'] ?? '',
                $data['notes'] ?? '',
                $data['company'] ?? ''
            );
            break;

        case 3: // UPDATE CUSTOMER
            updateCustomer(
                $data['customer_ID'] ?? 0,
                $data['customer_name'] ?? '',
                $data['phone_no'] ?? '',
                $data['address'] ?? '',
                $data['notes'] ?? '',
                $data['company'] ?? ''
            );
            break;

        case 4: // DELETE CUSTOMER
            deleteCustomer($data['customer_ID'] ?? 0);
            break;

        default:
            error_log("Invalid sql option received: " . $data['sql']);
            echo json_encode(['success' => false, 'message' => 'Invalid action requested']);
            break;
    }
} else {
    error_log("Invalid request method used: " . $_SERVER["REQUEST_METHOD"]);
    echo json_encode(['success' => false, 'message' => 'Invalid request method']);
}
?>