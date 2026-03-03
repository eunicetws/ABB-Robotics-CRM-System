CREATE DATABASE IF NOT EXISTS abb_robotics; 
USE abb_robotics;

CREATE TABLE IF NOT EXISTS role (
    role_ID INT AUTO_INCREMENT PRIMARY KEY,
    role_name VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS user (
    user_ID INT AUTO_INCREMENT PRIMARY KEY,
    role_ID INT,
    password VARCHAR(255), 
    username VARCHAR(255),
    user_email VARCHAR(255),
    quota DECIMAL(10,2),
    created_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (role_ID) REFERENCES role (role_ID)
);

CREATE TABLE IF NOT EXISTS user_activity_log (
    log_ID INT AUTO_INCREMENT PRIMARY KEY,
    user_ID INT,
    changed_field VARCHAR(50),
    old_value VARCHAR(255),
    new_value VARCHAR(255),
    change_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    changed_by INT, -- References user_ID of the admin who made the change
    FOREIGN KEY (user_ID) REFERENCES user (user_ID),
    FOREIGN KEY (changed_by) REFERENCES user (user_ID)
);

CREATE TABLE IF NOT EXISTS customer (
    customer_ID INT AUTO_INCREMENT PRIMARY KEY,
    customer_name VARCHAR(255),
    email VARCHAR(255),
    phone_no VARCHAR(15),
    address TEXT,
    notes TEXT,
    company VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS status (
    status_ID INT AUTO_INCREMENT PRIMARY KEY,
    status_name VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS lead (
    lead_ID INT AUTO_INCREMENT PRIMARY KEY,
    status INT,
    user_ID INT,
    customer_ID INT,
    lead_description TEXT,
    state ENUM('high', 'medium', 'low'),
    FOREIGN KEY (user_ID) REFERENCES user (user_ID),
    FOREIGN KEY (status) REFERENCES status (status_ID),
    FOREIGN KEY (customer_ID) REFERENCES customer (customer_ID)
);

CREATE TABLE IF NOT EXISTS interactions (
    interaction_ID INT AUTO_INCREMENT PRIMARY KEY,
    lead_ID INT,
    status INT,
    interaction_desc TEXT,
    priority ENUM ('high', 'medium', 'low'),
    interaction_date DATETIME(0),
    form_of_contact VARCHAR(255),
    FOREIGN KEY (lead_ID) REFERENCES lead (lead_ID)
);

CREATE TABLE IF NOT EXISTS notification (
    notification_ID INT AUTO_INCREMENT PRIMARY KEY,
    interaction_ID INT,
    notification_date DATETIME(0), 
    FOREIGN KEY (interaction_ID) REFERENCES interactions (interaction_ID)
);

CREATE TABLE IF NOT EXISTS product (
    product_ID INT AUTO_INCREMENT PRIMARY KEY,
    admin_ID INT,
    product_name VARCHAR(255),
    product_desc TEXT,
    unit_cost DECIMAL(10,2),
    unit_price DECIMAL(10,2),
    margin_price DECIMAL(10,2)
);

CREATE TABLE IF NOT EXISTS sales (
    sales_ID INT AUTO_INCREMENT PRIMARY KEY,
    interaction_ID INT,
    product_ID INT,
    total_amount DECIMAL(10,2),
    quantity INT,
    FOREIGN KEY (product_ID) REFERENCES product(product_ID),
    FOREIGN KEY (interaction_ID) REFERENCES interactions(interaction_ID)
);

INSERT INTO role (role_name) VALUES 
('admin'), 
('sales representative');

INSERT INTO status (status_name) VALUES 
('New'),
('Contacted'),
('In Progress'),
('Closed');

INSERT INTO user (role_ID, username, password, user_email, quota, created_date) VALUES 
(1, 'Boleyn', '1234', 'boleyn@example.com', 2000.00, '2025-01-01 10:00:00'),
(2, 'Katherine', '1234', 'katherine@example.com', 3000.00, '2025-01-02 12:00:00'),
(2, 'Jane', '1234', 'jane@example.com', 1500.00, '2025-01-03 14:00:00'),
(2, 'Anne', '1234', 'anne@example.com', 5000.00, '2025-01-04 16:00:00');

INSERT INTO customer(customer_name, email, phone_no, address, notes, company) VALUES
('Alice Johnson', 'alicejohnson@example.com', '555-123-4567', 
    '123 Elm Street, Springfield', 'Prefers morning calls; very detail-oriented.', 'TechNova Ltd.'),
('Bob Ross', 'bobross@example.com', '555-987-6543', 
    '456 Oak Avenue, Riverdale', 'Friendly, but tends to delay responses. Loves tech talk.', 'RoboWorks Inc.'),
('Clara Liu', 'claraliu@example.com', '555-654-3210', 
    '789 Pine Blvd, Hilltown', 'Soft-spoken, prefers email. Asked lots of great questions.', ''),
('David Kim', 'davidkim@example.com', '555-321-9876', 
    '321 Maple Drive, Lakeside', 'Very direct, appreciates fast responses.', 'KineticEdge'),
('Ella Singh', 'ellasingh@example.com', '555-765-4321', 
    '159 Birch Lane, Midtown', 'Excited about innovation. Likes short, clear pitches.', 'AutoMech Solutions');

INSERT INTO product (admin_ID, product_name, product_desc, unit_cost, unit_price, margin_price) VALUES
(1, 'IRB 6700 Industrial Robot', 'Heavy-duty robot for material handling.', 45000.00, 60000.00, 15000.00),
(1, 'FlexPendant Touch Controller', 'Portable interface for robot control.', 2500.00, 4000.00, 1500.00),
(1, 'On-site Installation Service', 'Setup and testing by certified technician.', 800.00, 1500.00, 700.00),
(1, 'ABB Cloud Access License', 'Remote monitoring and diagnostics cloud software.', 100.00, 300.00, 200.00),
(1, 'Motion Controller IRC5', 'High-performance motion controller for ABB robots.', 12000.00, 17000.00, 5000.00);

INSERT INTO lead (status, user_ID, customer_ID, lead_description, state) VALUES
(1, 4, 1, 'Industrial robots for assembly lines', 'high'),
(2, 3, 3, 'Robotic arm for precision tasks in surgery', 'high'),
(1, 2, 3, 'Robotic solutions for warehouse automation', 'medium'),
(2, 4, 1, 'Collaborative robots (cobots) for factory automation', 'high'),
(1, 3, 2, 'Client needs autonomous mobile robots (AMRs) for logistics', 'medium'),
(2, 3, 4, 'Exploring robotic exoskeletons for healthcare applications', 'high'),
(1, 4, 5, 'Request for robotic arm for 3D printing applications', 'low'),
(2, 2, 2, 'Looking for robots for automated inspection in manufacturing', 'high'),
(1, 3, 2, 'Looking for automated assembly line solutions using robotics', 'medium'),
(2, 4, 5, 'Interested in autonomous robots for agricultural purposes', 'high');

INSERT INTO interactions (lead_ID, status, interaction_desc, priority, interaction_date, form_of_contact) VALUES
(1, 1, 'Initial discussion regarding industrial robot deployment', 
    'high', '2025-01-05 09:00:00', 'email'),
(2, 2, 'Follow-up video call to discuss robotic arm specifications for surgery', 
    'high', '2025-01-12 14:30:00', 'video call'),
(3, 1, 'Exploring warehouse automation solutions for product handling Robots', 
    'high', '2025-01-20 11:00:00', 'video call'),
(4, 2, 'Emailed proposal for collaborative robots in factory automation', 
    'medium', '2025-02-01 16:00:00', 'email'),
(5, 1, 'Sent product demo for autonomous mobile robots in logistics', 
    'high', '2025-02-08 10:00:00', 'email'),
(6, 2, 'Initial consultation call for robotic exoskeletons for healthcare', 
    'high', '2025-02-15 13:30:00', 'phone'),
(7, 3, 'Scheduled meeting for 3D printing robotic arm demo', 
    'medium', '2025-02-22 10:00:00', 'video call'),
(8, 4, 'Discussed automated inspection robots for manufacturing', 
    'high', '2025-03-02 15:00:00', 'phone'),
(1, 1, 'Confirmed project scope for automated assembly line using robotics', 
    'low', '2025-03-10 11:30:00', 'email'),
(2, 2, 'Follow-up on robotic arm demo for surgical applications', 
    'high', '2025-03-20 14:00:00', 'email'),
(3, 3, 'Received customer feedback on warehouse automation demo', 
    'high', '2025-04-01 12:00:00', 'email'),
(4, 4, 'Discussed proposal for automation and cobots for manufacturing', 
    'high', '2025-04-05 09:30:00', 'phone'),
(9, 1, 'Client requested additional technical information for assembly line robots', 
    'medium', '2025-04-10 16:30:00', 'email'),
(6, 2, 'Scheduled demo of robotic exoskeleton for healthcare applications', 
    'high', '2025-04-15 13:00:00', 'video call'),
(7, 3, 'Follow-up discussion for 3D printing robotic arms', 
    'low', '2025-05-01 10:00:00', 'email'),
(8, 4, 'Further discussion regarding automated inspection robots', 
    'high', '2025-05-07 15:00:00', 'phone'),
(1, 1, 'Follow-up on proposal for industrial robots in assembly', 
    'high', '2025-06-01 09:30:00', 'email'),
(5, 2, 'Discussion about integrating AMRs for logistics purposes', 
    'high', '2025-06-10 11:00:00', 'video call'),
(7, 3, 'Sent updated offer for robotic arms for 3D printing', 
    'medium', '2025-07-02 14:00:00', 'email'),
(4, 4, 'Final proposal for factory automation robots and cobots', 
    'high', '2025-07-15 12:30:00', 'phone'),
(1, 1, 'Follow-up discussion on automated assembly line robots', 
    'high', '2025-05-05 09:00:00', 'email'),
(2, 2, 'Detailed discussion on robotic arm functionality for surgery', 
    'high', '2025-05-05 11:00:00', 'video call'),
(3, 1, 'Finalizing warehouse automation project with customer feedback', 
    'medium', '2025-05-05 14:00:00', 'phone'),
(4, 2, 'Finalizing details for collaborative robots in factory automation', 
    'low', '2025-05-05 16:30:00', 'email'),
(5, 1, 'Explaining product features of autonomous mobile robots for logistics', 
    'high', '2025-05-05 10:00:00', 'video call'),
(6, 2, 'Introductory call for robotic exoskeletons in healthcare applications', 
    'medium', '2025-05-05 12:00:00', 'phone'),
(7, 3, 'Follow-up on robotic arm demo for 3D printing', 
    'high', '2025-05-05 13:30:00', 'email'),
(8, 4, 'Final follow-up for automated inspection robots proposal', 
    'high', '2025-05-05 15:00:00', 'phone'),
(9, 1, 'Follow-up on client inquiry for industrial robots in assembly lines', 
    'medium', '2025-05-05 09:30:00', 'email'),
(6, 2, 'Final demo for robotic exoskeletons for healthcare', 
    'high', '2025-05-05 11:00:00', 'video call'),
(7, 3, 'Discussion on robotic arm for 3D printing application', 
    'medium', '2025-05-05 13:00:00', 'email'),
(4, 4, 'Last proposal for factory automation robots and cobots', 
    'high', '2025-05-05 15:30:00', 'phone');

INSERT INTO sales (product_ID, total_amount, interaction_ID, quantity) VALUES
(1, 60000.00, 2, 1),
(2, 4000.00, 3, 1),
(3, 1500.00, 4, 1),
(4, 300.00, 5, 1),
(5, 17000.00, 6, 1),
(1, 60000.00, 7, 1),
(2, 4000.00, 8, 1),
(3, 1500.00, 9, 1),
(4, 300.00, 10, 1),
(5, 17000.00, 11, 1),
(1, 60000.00, 12, 1),
(2, 4000.00, 13, 1),
(3, 1500.00, 14, 1),
(4, 300.00, 15, 1),
(5, 17000.00, 16, 1),
(1, 60000.00, 17, 1),
(2, 4000.00, 18, 1),
(3, 1500.00, 19, 1),
(4, 300.00, 20, 1),
(5, 17000.00, 21, 1);