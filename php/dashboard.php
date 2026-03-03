<?php
include 'connection.php';
include 'prepared_statements.php';

session_start();
$_SESSION['role_id'];
$_SESSION['user_id'];

// Debug session
error_log('Session Data: ' . print_r($_SESSION, true));

// Validate session variables
if (!isset($_SESSION['role_id']) || !isset($_SESSION['user_id'])) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Unauthorized: Session not set']);
    exit;
}

function getTotalSales() {
    if ($_SESSION['role_id'] == 1) {
        $sql = "SELECT COALESCE(SUM(s.total_amount), 0) AS total_sales
                FROM sales s
                INNER JOIN interactions i ON i.interaction_ID = s.interaction_ID
                WHERE i.interaction_date BETWEEN '2025-01-01' AND '2025-07-31'";
        $params = [];
    } else {
        $sql = "SELECT COALESCE(SUM(s.total_amount), 0) AS total_sales
                FROM lead l
                INNER JOIN interactions i ON l.lead_ID = i.lead_ID
                INNER JOIN sales s ON i.interaction_ID = s.interaction_ID
                WHERE i.interaction_date BETWEEN '2025-01-01' AND '2025-07-31'
                AND l.user_ID = ?";
        $params = [$_SESSION['user_id']];
    }
    $result = executePreparedStatement($sql, $params, true);
    $row = mysqli_fetch_assoc($result);
    return $row['total_sales'] ?? 0;
}

function getTotalCost() {
    if ($_SESSION['role_id'] == 1) {
        $sql = "SELECT COALESCE(SUM(p.unit_cost * s.quantity), 0) AS total_cost
                FROM product p
                INNER JOIN sales s ON p.product_ID = s.product_ID
                INNER JOIN interactions i ON i.interaction_ID = s.interaction_ID
                WHERE i.interaction_date BETWEEN '2025-01-01' AND '2025-07-31'";
        $params = [];
    } else {
        $sql = "SELECT COALESCE(SUM(p.unit_cost * s.quantity), 0) AS total_cost
                FROM lead l
                INNER JOIN interactions i ON l.lead_ID = i.lead_ID
                INNER JOIN sales s ON i.interaction_ID = s.interaction_ID
                INNER JOIN product p ON s.product_ID = p.product_ID
                WHERE i.interaction_date BETWEEN '2025-01-01' AND '2025-07-31'
                AND l.user_ID = ?";
        $params = [$_SESSION['user_id']];
    }
    $result = executePreparedStatement($sql, $params, true);
    $row = mysqli_fetch_assoc($result);
    return $row['total_cost'] ?? 0;
}

function getTotalProfit() {
    $sales = getTotalSales();
    $cost = getTotalCost();
    return $sales - $cost;
}

function getTotalQuota() {
    $sql = "SELECT COALESCE(SUM(quota), 0) AS total_quota FROM user";
    $params = [];
    $result = executePreparedStatement($sql, $params, true);
    $row = mysqli_fetch_assoc($result);
    return (float) ($row['total_quota'] ?? 0);
}

function getSalesQuotaPercentage($user_id) {
    $sql = "SELECT 
                u.user_ID,
                u.username,
                COALESCE(SUM(s.total_amount), 0) AS total_sales,
                COALESCE((SUM(s.total_amount) / NULLIF(u.quota, 0)) * 100, 0) AS percentage
            FROM user u
            LEFT JOIN lead l ON u.user_ID = l.user_ID
            LEFT JOIN interactions i ON l.lead_ID = i.lead_ID
            LEFT JOIN sales s ON i.interaction_ID = s.interaction_ID
            WHERE u.user_ID = ?
            AND (i.interaction_date BETWEEN '2025-01-01' AND '2025-07-31' OR i.interaction_date IS NULL)
            GROUP BY u.user_ID, u.username, u.quota";
    
    $params = [$user_id];
    $result = executePreparedStatement($sql, $params, true);
    $data = [];

    while ($row = mysqli_fetch_assoc($result)) {
        $data[] = [
            'user_ID' => (int) $row['user_ID'],
            'username' => $row['username'],
            'total_sales' => (float) $row['total_sales'],
            'percentage' => (float) $row['percentage']
        ];
    }

    if (empty($data)) {
        $sql = "SELECT user_ID, username FROM user WHERE user_ID = ?";
        $result = executePreparedStatement($sql, [$user_id], true);
        $user = mysqli_fetch_assoc($result);
        return [[
            'user_ID' => (int) $user['user_ID'] ?? 0,
            'username' => $user['username'] ?? 'Unknown',
            'total_sales' => 0,
            'percentage' => 0
        ]];
    }

    return $data;
}

function getRandomUsersData() {
    // Get all user IDs
    $sql = "SELECT user_ID FROM user WHERE role_ID != 1";
    $params = [];
    $result = executePreparedStatement($sql, $params, true);
    $user_ids = [];
    while ($row = mysqli_fetch_assoc($result)) {
        $user_ids[] = $row['user_ID'];
    }
    $totalUsers = count($user_ids);

    $randomUsersData = [];
    // Shuffle and take up to 3 unique user IDs
    if ($totalUsers > 0) {
        shuffle($user_ids);
        $selected_ids = array_slice($user_ids, 0, min(3, $totalUsers));
        foreach ($selected_ids as $user_id) {
            $randomUsersData[] = getSalesQuotaPercentage($user_id);
        }
    }
    return $randomUsersData;
}

function getSales($user_id) {
    $sql = "SELECT COALESCE(SUM(s.total_amount), 0) AS total_sales
            FROM sales s
            INNER JOIN interactions i ON s.interaction_ID = i.interaction_ID
            INNER JOIN lead l ON i.lead_ID = l.lead_ID
            INNER JOIN user u ON l.user_ID = u.user_ID
            WHERE l.user_ID = ?
            AND i.interaction_date BETWEEN '2025-01-01' AND '2025-07-31'";
    $params = [$user_id];
    $result = executePreparedStatement($sql, $params, true);
    $row = mysqli_fetch_assoc($result);
    return $row['total_sales'] ?? 0;
}

// Handle POST requests
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    header('Content-Type: application/json; charset=utf-8');
    $data = json_decode(file_get_contents("php://input"), true);

    if (!isset($data['sql'])) {
        echo json_encode(['error' => 'Invalid request: sql parameter missing']);
        exit;
    }

    switch ($data['sql']) {
        case '1':
            echo json_encode([
                'total_sales' => getTotalSales(),
                'total_cost' => getTotalCost(),
                'total_profit' => getTotalProfit()
            ]);
            break;
        case '2':
            echo json_encode(['total_quota' => getTotalQuota()]);
            break;
        case '3':
            echo json_encode(getRandomUsersData());
            break;
        case '4':
            if (!isset($data['user_id'])) {
                echo json_encode(['error' => 'Invalid request: user_id missing']);
                exit;
            }
            echo json_encode(['total_sales' => getSales($data['user_id'])]);
            break;
        default:
            echo json_encode(['error' => 'Invalid sql parameter']);
            break;
    }
}
?>