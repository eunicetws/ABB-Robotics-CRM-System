<?php
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *'); // Adjust for production
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

session_start(); // Start session to access $_SESSION

try {
    include 'connection.php';

    $raw_input = file_get_contents('php://input');
    $input = json_decode($raw_input, true);
    if (!$input) {
        throw new Exception('Invalid JSON input: ' . json_last_error_msg());
    }

    $sql_action = isset($input['sql']) ? $input['sql'] : '';
    error_log('Processing sql_action: ' . $sql_action . ' with input: ' . json_encode($input));

    if ($sql_action === '1') {
        // Fetch all users with role names
        $query = "SELECT u.user_ID, u.username, u.user_email AS email, r.role_name AS role, u.created_date
                  FROM user u
                  JOIN role r ON u.role_ID = r.role_ID";
        $stmt = $conn->prepare($query);
        if (!$stmt) {
            throw new Exception('Prepare failed: ' . $conn->error);
        }
        $stmt->execute();
        $result = $stmt->get_result();

        $accounts = [];
        while ($row = $result->fetch_assoc()) {
            $accounts[] = [
                'user_ID' => $row['user_ID'],
                'username' => $row['username'],
                'email' => $row['email'],
                'role' => ucwords(str_replace('_', ' ', $row['role'])),
                'createdDate' => $row['created_date'] ? $row['created_date'] : 'N/A'
            ];
        }

        echo json_encode($accounts);
        $stmt->close();
    } elseif ($sql_action === '2') {
        // Create new user
        $username = isset($input['username']) ? trim($input['username']) : '';
        $email = isset($input['user_email']) ? trim($input['user_email']) : '';
        $password = isset($input['password']) ? $input['password'] : '';
        $role = isset($input['role']) ? trim($input['role']) : '';
        $quota = isset($input['quota']) ? floatval($input['quota']) : 0.00;

        if (empty($username) || empty($email) || empty($password) || empty($role)) {
            echo json_encode(['success' => false, 'message' => 'Username, email, password, and role are required.']);
            exit;
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            echo json_encode(['success' => false, 'message' => 'Invalid email format.']);
            exit;
        }

        if (strlen($password) < 8) {
            echo json_encode(['success' => false, 'message' => 'Password must be at least 8 characters long.']);
            exit;
        }

        $role_map = ['Admin' => 1, 'Sales Representative' => 2];
        if (!isset($role_map[$role])) {
            echo json_encode(['success' => false, 'message' => 'Invalid role.']);
            exit;
        }
        $role_ID = $role_map[$role];

        $query = "SELECT username, user_email FROM user WHERE username = ? OR user_email = ?";
        $stmt = $conn->prepare($query);
        if (!$stmt) {
            throw new Exception('Prepare failed: ' . $conn->error);
        }
        $stmt->bind_param('ss', $username, $email);
        $stmt->execute();
        $result = $stmt->get_result();

        if ($result->num_rows > 0) {
            $row = $result->fetch_assoc();
            if ($row['username'] === $username) {
                echo json_encode(['success' => false, 'message' => 'Username already exists.']);
            } else {
                echo json_encode(['success' => false, 'message' => 'Email already exists.']);
            }
            $stmt->close();
            exit;
        }
        $stmt->close();

        // Hash password - IMPORTANT FOR SECURITY
        $hashed_password = password_hash($password, PASSWORD_DEFAULT);
        if (!$hashed_password) {
            throw new Exception('Password hashing failed');
        }

        $query = "INSERT INTO user (role_ID, username, password, user_email, quota) VALUES (?, ?, ?, ?, ?)";
        $stmt = $conn->prepare($query);
        if (!$stmt) {
            throw new Exception('Prepare failed: ' . $conn->error);
        }
        $stmt->bind_param('isssd', $role_ID, $username, $hashed_password, $email, $quota);

        if ($stmt->execute()) {
            $user_ID = $conn->insert_id;
            $changed_by = isset($_SESSION['user_id']) ? intval($_SESSION['user_id']) : null;

            $query_log = "INSERT INTO user_activity_log (user_ID, changed_field, old_value, new_value, changed_by)
                          VALUES (?, 'Account Creation', 'N/A', ?, ?)";
            $stmt_log = $conn->prepare($query_log);
            if ($stmt_log) {
                $new_value_log = "Account created for username: $username, email: $email, role: $role";
                $stmt_log->bind_param('iss', $user_ID, $new_value_log, $changed_by);
                $stmt_log->execute();
                $stmt_log->close();
            }

            echo json_encode(['success' => true, 'message' => 'Account created successfully.']);
        } else {
            throw new Exception('Execute failed: ' . $stmt->error);
        }

        $stmt->close();
    } elseif ($sql_action === '3') {
        // Update user details
        $user_ID = isset($input['user_ID']) ? intval($input['user_ID']) : 0;
        $username = isset($input['username']) ? trim($input['username']) : '';
        $email = isset($input['user_email']) ? trim($input['user_email']) : '';
        $role = isset($input['role']) ? trim($input['role']) : '';
        $changed_by = isset($_SESSION['user_id']) ? intval($_SESSION['user_id']) : null;

        if ($user_ID <= 0 || empty($username) || empty($email) || empty($role)) {
            echo json_encode(['success' => false, 'message' => 'User ID, username, email, and role are required.']);
            exit;
        }

        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            echo json_encode(['success' => false, 'message' => 'Invalid email format.']);
            exit;
        }

        $role_map = ['Admin' => 1, 'Sales Representative' => 2];
        if (!isset($role_map[$role])) {
            echo json_encode(['success' => false, 'message' => 'Invalid role.']);
            exit;
        }
        $role_ID = $role_map[$role];

        $query = "SELECT username, user_email, role_ID FROM user WHERE user_ID = ?";
        $stmt = $conn->prepare($query);
        if (!$stmt) {
            throw new Exception('Prepare failed: ' . $conn->error);
        }
        $stmt->bind_param('i', $user_ID);
        $stmt->execute();
        $result = $stmt->get_result();
        if ($result->num_rows === 0) {
            echo json_encode(['success' => false, 'message' => 'User not found.']);
            $stmt->close();
            exit;
        }
        $current = $result->fetch_assoc();
        $stmt->close();

        $query = "SELECT username, user_email FROM user WHERE (username = ? OR user_email = ?) AND user_ID != ?";
        $stmt = $conn->prepare($query);
        if (!$stmt) {
            throw new Exception('Prepare failed: ' . $conn->error);
        }
        $stmt->bind_param('ssi', $username, $email, $user_ID);
        $stmt->execute();
        $result = $stmt->get_result();
        if ($result->num_rows > 0) {
            $row = $result->fetch_assoc();
            if ($row['username'] === $username) {
                echo json_encode(['success' => false, 'message' => 'Username already exists.']);
            } else {
                echo json_encode(['success' => false, 'message' => 'Email already exists.']);
            }
            $stmt->close();
            exit;
        }
        $stmt->close();

        $query = "UPDATE user SET username = ?, user_email = ?, role_ID = ? WHERE user_ID = ?";
        $stmt = $conn->prepare($query);
        if (!$stmt) {
            throw new Exception('Prepare failed: ' . $conn->error);
        }
        $stmt->bind_param('ssii', $username, $email, $role_ID, $user_ID);
        if (!$stmt->execute()) {
            throw new Exception('Execute failed: ' . $stmt->error);
        }
        $stmt->close();

        $changes = [];
        if ($current['username'] !== $username) {
            $changes[] = ['field' => 'username', 'old' => $current['username'], 'new' => $username];
        }
        if ($current['user_email'] !== $email) {
            $changes[] = ['field' => 'email', 'old' => $current['user_email'], 'new' => $email];
        }
        if ($current['role_ID'] !== $role_ID) {
            $old_role = $current['role_ID'] == 1 ? 'Admin' : 'Sales Representative';
            $changes[] = ['field' => 'role', 'old' => $old_role, 'new' => $role];
        }

        foreach ($changes as $change) {
            $query_log = "INSERT INTO user_activity_log (user_ID, changed_field, old_value, new_value, changed_by)
                          VALUES (?, ?, ?, ?, ?)";
            $stmt_log = $conn->prepare($query_log);
            if ($stmt_log) {
                $stmt_log->bind_param('isssi', $user_ID, $change['field'], $change['old'], $change['new'], $changed_by);
                $stmt_log->execute();
                $stmt_log->close();
            }
        }

        echo json_encode(['success' => true, 'message' => 'Account updated successfully.']);
    } elseif ($sql_action === '4') {
        // Delete user account
        $user_ID = isset($input['user_ID']) ? intval($input['user_ID']) : 0;

        if ($user_ID <= 0) {
            echo json_encode(['success' => false, 'message' => 'Invalid user ID for deletion.']);
            exit;
        }

        // Prevent deleting the currently logged-in admin account
        if (isset($_SESSION['user_id']) && intval($_SESSION['user_id']) === $user_ID) {
            echo json_encode(['success' => false, 'message' => 'Cannot delete your own account.']);
            exit;
        }

        // Check for associated leads
        $query_check_leads = "SELECT COUNT(*) AS lead_count FROM lead WHERE user_ID = ?";
        $stmt_check_leads = $conn->prepare($query_check_leads);
        if (!$stmt_check_leads) {
            throw new Exception('Prepare failed to check leads: ' . $conn->error);
        }
        $stmt_check_leads->bind_param('i', $user_ID);
        $stmt_check_leads->execute();
        $result_check_leads = $stmt_check_leads->get_result();
        $lead_count = $result_check_leads->fetch_assoc()['lead_count'];
        $stmt_check_leads->close();

        if ($lead_count > 0) {
            echo json_encode(['success' => false, 'message' => 'Cannot delete user: Associated leads exist.']);
            exit;
        }

        // Fetch username before deletion for logging
        $query_fetch_username = "SELECT username FROM user WHERE user_ID = ?";
        $stmt_fetch_username = $conn->prepare($query_fetch_username);
        $username_to_delete = 'Unknown User';
        if ($stmt_fetch_username) {
            $stmt_fetch_username->bind_param('i', $user_ID);
            $stmt_fetch_username->execute();
            $result_fetch_username = $stmt_fetch_username->get_result();
            $user_row = $result_fetch_username->fetch_assoc();
            $username_to_delete = $user_row ? $user_row['username'] : 'Unknown User';
            $stmt_fetch_username->close();
        }

        // Log the deletion in user_activity_log *before* deleting the user
        $changed_by = isset($_SESSION['user_id']) ? intval($_SESSION['user_id']) : null;
        if ($changed_by === null) {
            echo json_encode(['success' => false, 'message' => 'Session error: No logged-in user found.']);
            exit;
        }

        $query_log = "INSERT INTO user_activity_log (user_ID, changed_field, old_value, new_value, changed_by)
                      VALUES (?, 'Account Deletion', ?, 'N/A', ?)";
        $stmt_log = $conn->prepare($query_log);
        if ($stmt_log) {
            $old_value_log = "Account for username: $username_to_delete (ID: $user_ID) was deleted.";
            $stmt_log->bind_param('isi', $user_ID, $old_value_log, $changed_by);
            if (!$stmt_log->execute()) {
                error_log('Failed to log deletion for user ID ' . $user_ID . ': ' . $stmt_log->error);
            }
            $stmt_log->close();
        }

        // Delete related entries in user_activity_log
        $query_delete_log = "DELETE FROM user_activity_log WHERE user_ID = ?";
        $stmt_delete_log = $conn->prepare($query_delete_log);
        if (!$stmt_delete_log) {
            throw new Exception('Prepare failed to delete activity log: ' . $conn->error);
        }
        $stmt_delete_log->bind_param('i', $user_ID);
        if (!$stmt_delete_log->execute()) {
            error_log('Failed to delete activity log entries for user ID ' . $user_ID . ': ' . $stmt_delete_log->error);
        }
        $stmt_delete_log->close();

        // Delete the user
        $query_delete = "DELETE FROM user WHERE user_ID = ?";
        $stmt_delete = $conn->prepare($query_delete);
        if (!$stmt_delete) {
            throw new Exception('Prepare failed to delete user: ' . $conn->error);
        }
        $stmt_delete->bind_param('i', $user_ID);

        if ($stmt_delete->execute()) {
            echo json_encode(['success' => true, 'message' => 'Account deleted successfully.']);
        } else {
            if ($conn->errno === 1451) {
                echo json_encode(['success' => false, 'message' => 'Cannot delete user: Associated data exists.']);
            } else {
                throw new Exception('Execute failed to delete user: ' . $stmt_delete->error);
            }
        }

        $stmt_delete->close();
    } elseif ($sql_action === '5') {
        // Fetch activity timeline for a user
        $user_ID = isset($input['user_ID']) ? intval($input['user_ID']) : 0;
        if ($user_ID <= 0) {
            echo json_encode(['success' => false, 'message' => 'Invalid user ID.']);
            exit;
        }

        $query = "SELECT ual.changed_field, ual.old_value, ual.new_value, ual.change_date, 
                         COALESCE(u.username, 'Unknown User') AS changed_by
                  FROM user_activity_log ual
                  LEFT JOIN user u ON ual.changed_by = u.user_ID
                  WHERE ual.user_ID = ?
                  ORDER BY ual.change_date DESC";
        $stmt = $conn->prepare($query);
        if (!$stmt) {
            throw new Exception('Prepare failed: ' . $conn->error);
        }
        $stmt->bind_param('i', $user_ID);
        $stmt->execute();
        $result = $stmt->get_result();

        $activities = [];
        while ($row = $result->fetch_assoc()) {
            $activities[] = [
                'changed_field' => $row['changed_field'],
                'old_value' => $row['old_value'],
                'new_value' => $row['new_value'],
                'change_date' => $row['change_date'],
                'changed_by' => $row['changed_by']
            ];
        }

        echo json_encode(['success' => true, 'activities' => $activities]);
        $stmt->close();
    } else {
        echo json_encode(['success' => false, 'message' => 'Invalid action.']);
    }

    $conn->close();
} catch (Exception $e) {
    http_response_code(500);
    error_log('Server error in account.php: ' . $e->getMessage());
    echo json_encode(['success' => false, 'message' => 'Server error: ' . $e->getMessage()]);
}
?>