<?php
session_start();
include 'connection.php';
include 'prepared_statements.php';

// Set content type to JSON
header('Content-Type: application/json; charset=utf-8');

// Check if user is logged in
if (!isset($_SESSION['user_id']) || !isset($_SESSION['role_id'])) {
    http_response_code(401);
    echo json_encode(["error" => "Unauthorized: User not logged in"]);
    exit;
}

// Function definitions
function getInteractions($search) {
    if (empty($search)) {
        if ($_SESSION['role_id'] == 1) {
            $sql = "SELECT i.interaction_ID, i.lead_ID, i.interaction_desc, i.priority, i.interaction_date, i.form_of_contact, 
                           l.user_ID, l.customer_ID, s.status_name AS status
                    FROM interactions i
                    INNER JOIN lead l ON i.lead_ID = l.lead_ID
                    INNER JOIN status s ON i.status = s.status_ID";
            $params = [];
        } else {
            $sql = "SELECT i.interaction_ID, i.lead_ID, i.interaction_desc, i.priority, i.interaction_date, i.form_of_contact, 
                           l.user_ID, l.customer_ID, s.status_name AS status
                    FROM interactions i
                    INNER JOIN lead l ON i.lead_ID = l.lead_ID
                    INNER JOIN status s ON i.status = s.status_ID
                    WHERE l.user_ID = ?";
            $params = [$_SESSION['user_id']];
        }
    } else {
        if ($_SESSION['role_id'] == 1) {
            $sql = "SELECT i.interaction_ID, i.lead_ID, i.interaction_desc, i.priority, i.interaction_date, i.form_of_contact, 
                           l.user_ID, l.customer_ID, s.status_name AS status
                    FROM interactions i
                    INNER JOIN lead l ON i.lead_ID = l.lead_ID
                    INNER JOIN status s ON i.status = s.status_ID
                    WHERE i.interaction_desc LIKE ?";
            $SearchChar = "%" . $search . "%";
            $params = [$SearchChar];
        } else {
            $sql = "SELECT i.interaction_ID, i.lead_ID, i.interaction_desc, i.priority, i.interaction_date, i.form_of_contact, 
                           l.user_ID, l.customer_ID, s.status_name AS status
                    FROM interactions i
                    INNER JOIN lead l ON i.lead_ID = l.lead_ID
                    INNER JOIN status s ON i.status = s.status_ID
                    WHERE i.interaction_desc LIKE ?
                    AND l.user_ID = ?";
            $SearchChar = "%" . $search . "%";
            $params = [$SearchChar, $_SESSION['user_id']];
        }
    }

    $result = executePreparedStatement($sql, $params, true);

    $data = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $data[] = $row;
    }

    echo json_encode($data);
}

function insertInteractions($lead_ID, $status, $interaction_desc, $priority, $interaction_date, $form_of_contact) {
    $sql = "INSERT INTO interactions (lead_ID, status, interaction_desc, priority, interaction_date, form_of_contact)
            VALUES (?, ?, ?, ?, ?, ?)";
    $params = [$lead_ID, $status, $interaction_desc, $priority, $interaction_date, $form_of_contact];
    $result = executePreparedStatement($sql, $params, false);

    echo json_encode(["success" => $result, "message" => $result ? "Interaction added successfully" : "Failed to add interaction"]);
}

function updateInteraction($interaction_ID, $lead_ID, $status, $interaction_desc, $priority, $form_of_contact) {
    $sql = "UPDATE interactions SET lead_ID = ?, status = ?, interaction_desc = ?, priority = ?, form_of_contact = ? WHERE interaction_ID = ?";
    $params = [$lead_ID, $status, $interaction_desc, $priority, $form_of_contact, $interaction_ID];
    $result = executePreparedStatement($sql, $params, false);

    echo json_encode(["success" => $result, "message" => $result ? "Interaction updated successfully" : "Failed to update interaction"]);
}

function deleteInteraction($interaction_ID) {
    $sql = "DELETE FROM interactions WHERE interaction_ID = ?";
    $params = [$interaction_ID];
    $result = executePreparedStatement($sql, $params, false);

    echo json_encode(["success" => $result, "message" => $result ? "Interaction deleted successfully" : "Failed to delete interaction"]);
}

function checkLeadUID($lead_id) {
    global $conn;
    $sql = "SELECT user_ID FROM lead WHERE lead_ID = ?";
    $params = [$lead_id];
    $result = executePreparedStatement($sql, $params, true);

    if (!$result) {
        error_log("checkLeadUID: Query failed for lead_ID $lead_id: " . $conn->error);
        return false;
    }

    $row = mysqli_fetch_assoc($result);
    if (!$row) {
        error_log("checkLeadUID: No lead found for lead_ID $lead_id");
        return false;
    }
    if ($row['user_ID'] != $_SESSION['user_id']) {
        error_log("checkLeadUID: Unauthorized access - lead_ID $lead_id, user_ID {$row['user_ID']}, session user_ID {$_SESSION['user_id']}");
    }
    return $row['user_ID'] == $_SESSION['user_id'];
}

// Handle incoming JSON request
try {
    $data = json_decode(file_get_contents("php://input"), true);
    if (!$data) {
        http_response_code(400);
        echo json_encode(["error" => "Invalid or missing JSON input"]);
        exit;
    }

    if (isset($data['sql'])) {
        switch ($data['sql']) {
            case '1': // Select interactions
                getInteractions($data['search'] ?? '');
                break;
            case '2': // Insert interaction
                insertInteractions(
                    $data['lead_ID'],
                    $data['status'],
                    $data['interaction_desc'],
                    $data['priority'],
                    $data['interaction_date'],
                    $data['form_of_contact']
                );
                break;
            case '3': // Update interaction
                // Removed checkLeadUID to allow any logged-in user to update
                updateInteraction(
                    $data['interaction_ID'],
                    $data['lead_ID'],
                    $data['status'],
                    $data['interaction_desc'],
                    $data['priority'],
                    $data['form_of_contact']
                );
                break;
            case '4': // Delete interaction
                if (!isset($data['interaction_ID']) || !is_numeric($data['interaction_ID'])) {
                    http_response_code(400);
                    echo json_encode(["error" => "Invalid or missing interaction_ID"]);
                    exit;
                }
                $sql = "SELECT lead_ID FROM interactions WHERE interaction_ID = ?";
                $params = [$data['interaction_ID']];
                $result = executePreparedStatement($sql, $params, true);
                $row = mysqli_fetch_assoc($result);
                if (!$row) {
                    http_response_code(404);
                    echo json_encode(["error" => "Interaction not found"]);
                    exit;
                }
                // Previously removed checkLeadUID for delete
                deleteInteraction($data['interaction_ID']);
                break;
            default:
                http_response_code(400);
                echo json_encode(["error" => "Invalid SQL operation"]);
                exit;
        }
    } else {
        http_response_code(400);
        echo json_encode(["error" => "No SQL operation specified"]);
        exit;
    }
} catch (Exception $e) {
    http_response_code(400);
    echo json_encode(["error" => $e->getMessage()]);
}
?>