<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *'); // Adjust for production
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

include 'connection.php';
include 'prepared_statements.php';
session_start();

// Default role_id and user_id for testing
$_SESSION['role_id'] = $_SESSION['role_id'] ?? 1;
$_SESSION['user_id'] = $_SESSION['user_id'] ?? 2;

function getLeads($search) {
    global $conn;

    if (empty($search)) {
        if ($_SESSION['role_id'] == 1) {
            $sql = "SELECT l.lead_ID, s.status_name AS status, l.user_ID, l.customer_ID, l.lead_description, l.state
                    FROM lead l
                    JOIN status s ON l.status = s.status_ID";
            $params = [];
        } else {
            $sql = "SELECT l.lead_ID, s.status_name AS status, l.user_ID, l.customer_ID, l.lead_description, l.state
                    FROM lead l
                    JOIN status s ON l.status = s.status_ID
                    WHERE l.user_ID = ?";
            $params = [$_SESSION['user_id']];
        }
    } else {
        $searchChar = "%" . $search . "%";
        if ($_SESSION['role_id'] == 1) {
            $sql = "SELECT l.lead_ID, s.status_name AS status, l.user_ID, l.customer_ID, l.lead_description, l.state
                    FROM lead l
                    JOIN status s ON l.status = s.status_ID
                    WHERE CAST(l.lead_ID AS CHAR) LIKE ?
                    OR l.lead_description LIKE ?";
            $params = [$searchChar, $searchChar];
        } else {
            $sql = "SELECT l.lead_ID, s.status_name AS status, l.user_ID, l.customer_ID, l.lead_description, l.state
                    FROM lead l
                    JOIN status s ON l.status = s.status_ID
                    WHERE (CAST(l.lead_ID AS CHAR) LIKE ?
                    OR l.lead_description LIKE ?)
                    AND l.user_ID = ?";
            $params = [$searchChar, $searchChar, $_SESSION['user_id']];
        }
    }

    error_log("SQL Query: $sql");
    error_log("Params: " . json_encode($params));

    $result = executePreparedStatement($sql, $params, true);
    $data = [];

    while ($row = mysqli_fetch_assoc($result)) {
        $data[] = $row;
    }
    error_log("Fetched leads: " . json_encode($data));
    echo json_encode($data);
}

function insertLead($status, $user_id, $customer_id, $lead_description, $state) {
    global $conn;

    $statusMap = [
        'New' => 1,
        'Contacted' => 2,
        'In Progress' => 3,
        'Closed' => 4
    ];

    $status_id = $statusMap[$status] ?? null;

    if (!$status_id) {
        echo json_encode(["success" => false, "error" => "Invalid status value"]);
        return;
    }

    // Validate user_id and customer_id
    $sql = "SELECT user_ID FROM user WHERE user_ID = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $user_id);
    $stmt->execute();
    $result = $stmt->get_result();
    if ($result->num_rows === 0) {
        echo json_encode(["success" => false, "error" => "Invalid user ID"]);
        return;
    }

    $sql = "SELECT customer_ID FROM customer WHERE customer_ID = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $customer_id);
    $stmt->execute();
    $result = $stmt->get_result();
    if ($result->num_rows === 0) {
        echo json_encode(["success" => false, "error" => "Invalid customer ID"]);
        return;
    }

    $conn->begin_transaction();
    try {
        $sql = "INSERT INTO lead (status, user_ID, customer_ID, lead_description, state)
                VALUES (?, ?, ?, ?, ?)";
        $params = [$status_id, $user_id, $customer_id, $lead_description, $state];
        $result = executePreparedStatement($sql, $params, false);
        $conn->commit();
        echo json_encode(["success" => $result, "message" => $result ? "Lead added successfully" : "Failed to add lead"]);
    } catch (Exception $e) {
        $conn->rollback();
        echo json_encode(["success" => false, "error" => "Transaction failed: " . $e->getMessage()]);
    }
}

function updateLead($lead_ID, $status, $user_id, $customer_id, $lead_description, $state) {
    global $conn;

    $statusMap = [
        'New' => 1,
        'Contacted' => 2,
        'In Progress' => 3,
        'Closed' => 4
    ];
    $status_id = $statusMap[$status] ?? null;

    if (!$status_id) {
        echo json_encode(["success" => false, "error" => "Invalid status value"]);
        return;
    }

    // Validate user_id and customer_id
    $sql = "SELECT user_ID FROM user WHERE user_ID = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $user_id);
    $stmt->execute();
    $result = $stmt->get_result();
    if ($result->num_rows === 0) {
        echo json_encode(["success" => false, "error" => "Invalid user ID"]);
        return;
    }

    $sql = "SELECT customer_ID FROM customer WHERE customer_ID = ?";
    $stmt = $conn->prepare($sql);
    $stmt->bind_param('i', $customer_id);
    $stmt->execute();
    $result = $stmt->get_result();
    if ($result->num_rows === 0) {
        echo json_encode(["success" => false, "error" => "Invalid customer ID"]);
        return;
    }

    $sql = "UPDATE lead
            SET status = ?, user_ID = ?, customer_ID = ?, lead_description = ?, state = ?
            WHERE lead_ID = ?";
    $params = [$status_id, $user_id, $customer_id, $lead_description, $state, $lead_ID];
    $result = executePreparedStatement($sql, $params, false);

    echo json_encode(["success" => $result, "message" => $result ? "Lead updated successfully" : "Failed to update lead"]);
}

function deleteLead($lead_ID) {
    global $conn;
    try {
        // Validate lead_ID
        $sql = "SELECT lead_ID FROM lead WHERE lead_ID = ?";
        $stmt = $conn->prepare($sql);
        if (!$stmt) {
            throw new Exception("Prepare failed: " . $conn->error);
        }
        $stmt->bind_param('i', $lead_ID);
        $stmt->execute();
        $result = $stmt->get_result();
        if ($result->num_rows === 0) {
            echo json_encode(["success" => false, "message" => "Lead not found"]);
            return;
        }

        // Check for dependent records
        $sql = "SELECT COUNT(*) AS count FROM interactions WHERE lead_ID = ?";
        $stmt = $conn->prepare($sql);
        if (!$stmt) {
            throw new Exception("Prepare failed: " . $conn->error);
        }
        $stmt->bind_param('i', $lead_ID);
        $stmt->execute();
        $result = $stmt->get_result();
        $row = $result->fetch_assoc();
        if ($row['count'] > 0) {
            echo json_encode(["success" => false, "message" => "Cannot delete lead with associated interactions"]);
            return;
        }

        $sql = "SELECT COUNT(*) AS count FROM sales WHERE interaction_ID IN (SELECT interaction_ID FROM interactions WHERE lead_ID = ?)";
        $stmt = $conn->prepare($sql);
        if (!$stmt) {
            throw new Exception("Prepare failed: " . $conn->error);
        }
        $stmt->bind_param('i', $lead_ID);
        $stmt->execute();
        $result = $stmt->get_result();
        $row = $result->fetch_assoc();
        if ($row['count'] > 0) {
            echo json_encode(["success" => false, "message" => "Cannot delete lead with associated sales"]);
            return;
        }

        $sql = "DELETE FROM lead WHERE lead_ID = ?";
        $stmt = $conn->prepare($sql);
        if (!$stmt) {
            throw new Exception("Prepare failed: " . $conn->error);
        }
        $stmt->bind_param('i', $lead_ID);
        if (!$stmt->execute()) {
            throw new Exception("Execute failed: " . $stmt->error);
        }

        echo json_encode([
            "success" => true,
            "message" => "Lead deleted successfully"
        ]);
    } catch (Exception $e) {
        error_log("Delete lead error: " . $e->getMessage());
        echo json_encode([
            "success" => false,
            "message" => "Server error: " . $e->getMessage()
        ]);
    }
}

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $data = json_decode(file_get_contents("php://input"));

    switch ($data->sql) {
        case '1':
            getLeads($data->search ?? '');
            break;
        case '2':
            insertLead(
                $data->status ?? '',
                $data->user_id ?? $_SESSION['user_id'],
                $data->customer_id ?? '',
                $data->lead_description ?? '',
                $data->state ?? ''
            );
            break;
        case '3':
            updateLead(
                $data->lead_id ?? '',
                $data->status ?? '',
                $data->user_id ?? $_SESSION['user_id'],
                $data->customer_id ?? '',
                $data->lead_description ?? '',
                $data->state ?? ''
            );
            break;
        case '4':
            deleteLead($data->lead_id ?? '');
            break;
        default:
            echo json_encode(["success" => false, "error" => "Invalid action"]);
            break;
    }
}
?>