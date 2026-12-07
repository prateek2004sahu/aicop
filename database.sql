-- ============================================================================
-- AICOP (Community Safety & Police Operations Command Portal)
-- MySQL 8.x Schema & Initial Seed Data
-- ============================================================================

CREATE DATABASE IF NOT EXISTS aicop_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE aicop_db;

SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS operation_reports;
DROP TABLE IF EXISTS operation_approval_history;
DROP TABLE IF EXISTS operation_messages;
DROP TABLE IF EXISTS operation_agents;
DROP TABLE IF EXISTS operation_documents;
DROP TABLE IF EXISTS operations;
DROP TABLE IF EXISTS incident_history;
DROP TABLE IF EXISTS incident_attachments;
DROP TABLE IF EXISTS incident_assignments;
DROP TABLE IF EXISTS incidents;
DROP TABLE IF EXISTS incident_categories;
DROP TABLE IF EXISTS agents;
DROP TABLE IF EXISTS refresh_tokens;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS role_permissions;
DROP TABLE IF EXISTS permissions;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS police_stations;
DROP TABLE IF EXISTS circles;
DROP TABLE IF EXISTS sub_divisions;
DROP TABLE IF EXISTS divisions;
DROP TABLE IF EXISTS districts;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. JURISDICTION HIERARCHY (MASTER DATA)
-- ============================================================================

CREATE TABLE districts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  code VARCHAR(32) NOT NULL UNIQUE,
  state_name VARCHAR(120) NOT NULL DEFAULT 'Telangana',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE divisions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  district_id INT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(32) NOT NULL UNIQUE,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_division_district_name (district_id, name),
  CONSTRAINT fk_divisions_district FOREIGN KEY (district_id) REFERENCES districts(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE sub_divisions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  division_id INT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(32) NOT NULL UNIQUE,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_subdiv_division_name (division_id, name),
  CONSTRAINT fk_subdivs_division FOREIGN KEY (division_id) REFERENCES divisions(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE circles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  sub_division_id INT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(32) NOT NULL UNIQUE,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_circle_subdiv_name (sub_division_id, name),
  CONSTRAINT fk_circles_subdiv FOREIGN KEY (sub_division_id) REFERENCES sub_divisions(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE police_stations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  circle_id INT UNSIGNED NOT NULL,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(32) NOT NULL UNIQUE,
  address VARCHAR(255) NULL,
  phone VARCHAR(30) NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_station_circle_name (circle_id, name),
  CONSTRAINT fk_stations_circle FOREIGN KEY (circle_id) REFERENCES circles(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================================
-- 2. ROLES, PERMISSIONS & USERS (AUTH + POLICE HIERARCHY)
-- ============================================================================

CREATE TABLE roles (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  slug VARCHAR(80) NOT NULL UNIQUE,
  description VARCHAR(255) NULL,
  is_system TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE permissions (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(120) NOT NULL,
  module VARCHAR(60) NOT NULL,
  description VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE role_permissions (
  role_id INT UNSIGNED NOT NULL,
  permission_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  CONSTRAINT fk_rp_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  CONSTRAINT fk_rp_perm FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_code VARCHAR(32) NOT NULL UNIQUE,
  username VARCHAR(80) NOT NULL UNIQUE,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  mobile VARCHAR(20) NOT NULL,
  role_id INT UNSIGNED NOT NULL,
  rank_title ENUM(
    'DGP',
    'Addl. DGP',
    'IGP / IG',
    'DIG',
    'SP / SSP',
    'Addl. SP',
    'DSP / ASP',
    'Inspector / CI',
    'SI',
    'ASI',
    'Head Constable',
    'Police Constable'
  ) NULL,
  badge_pis VARCHAR(50) NULL UNIQUE,
  department VARCHAR(100) NULL DEFAULT 'Law & Order',
  supervisor_name VARCHAR(150) NULL,
  joining_date DATE NULL,
  photo_url VARCHAR(500) NULL,
  jurisdiction_level ENUM('STATE', 'DISTRICT', 'DIVISION', 'SUB_DIVISION', 'CIRCLE', 'STATION') NOT NULL DEFAULT 'STATION',
  district_id INT UNSIGNED NULL,
  division_id INT UNSIGNED NULL,
  sub_division_id INT UNSIGNED NULL,
  circle_id INT UNSIGNED NULL,
  police_station_id INT UNSIGNED NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at TIMESTAMP NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT,
  CONSTRAINT fk_users_district FOREIGN KEY (district_id) REFERENCES districts(id) ON DELETE SET NULL,
  CONSTRAINT fk_users_division FOREIGN KEY (division_id) REFERENCES divisions(id) ON DELETE SET NULL,
  CONSTRAINT fk_users_subdiv FOREIGN KEY (sub_division_id) REFERENCES sub_divisions(id) ON DELETE SET NULL,
  CONSTRAINT fk_users_circle FOREIGN KEY (circle_id) REFERENCES circles(id) ON DELETE SET NULL,
  CONSTRAINT fk_users_station FOREIGN KEY (police_station_id) REFERENCES police_stations(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE refresh_tokens (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  token_hash VARCHAR(255) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  user_agent VARCHAR(255) NULL,
  ip_address VARCHAR(64) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_rt_user (user_id),
  CONSTRAINT fk_rt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================================
-- 3. COMMUNITY AGENTS & NOMINATIONS
-- ============================================================================

CREATE TABLE agents (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  agent_code VARCHAR(32) NOT NULL UNIQUE,
  full_name VARCHAR(150) NOT NULL,
  mobile VARCHAR(20) NOT NULL,
  email VARCHAR(150) NULL,
  gender ENUM('Male', 'Female', 'Other') NOT NULL DEFAULT 'Male',
  dob DATE NULL,
  address VARCHAR(255) NOT NULL,
  district_id INT UNSIGNED NOT NULL,
  division_id INT UNSIGNED NOT NULL,
  sub_division_id INT UNSIGNED NOT NULL,
  circle_id INT UNSIGNED NOT NULL,
  police_station_id INT UNSIGNED NOT NULL,
  status ENUM('Active', 'Inactive', 'Pending') NOT NULL DEFAULT 'Pending',
  nomination_status ENUM('Direct', 'Nominated', 'Approved', 'Rejected') NOT NULL DEFAULT 'Direct',
  nominated_by_user_id INT UNSIGNED NULL,
  reviewed_by_user_id INT UNSIGNED NULL,
  nomination_notes VARCHAR(500) NULL,
  registered_at DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_agents_jurisdiction (district_id, division_id, sub_division_id, circle_id, police_station_id),
  INDEX idx_agents_reg_year (registered_at),
  CONSTRAINT fk_agents_district FOREIGN KEY (district_id) REFERENCES districts(id) ON DELETE RESTRICT,
  CONSTRAINT fk_agents_division FOREIGN KEY (division_id) REFERENCES divisions(id) ON DELETE RESTRICT,
  CONSTRAINT fk_agents_subdiv FOREIGN KEY (sub_division_id) REFERENCES sub_divisions(id) ON DELETE RESTRICT,
  CONSTRAINT fk_agents_circle FOREIGN KEY (circle_id) REFERENCES circles(id) ON DELETE RESTRICT,
  CONSTRAINT fk_agents_station FOREIGN KEY (police_station_id) REFERENCES police_stations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_agents_nominator FOREIGN KEY (nominated_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_agents_reviewer FOREIGN KEY (reviewed_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================================
-- 4. INCIDENT CATEGORIES & INCIDENTS
-- ============================================================================

CREATE TABLE incident_categories (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL UNIQUE,
  code VARCHAR(32) NOT NULL UNIQUE,
  description VARCHAR(255) NULL,
  severity_default ENUM('Low', 'Medium', 'High', 'Critical') NOT NULL DEFAULT 'Medium',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE incidents (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  incident_code VARCHAR(32) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  category_id INT UNSIGNED NOT NULL,
  description TEXT NOT NULL,
  priority ENUM('Low', 'Medium', 'High', 'Critical') NOT NULL DEFAULT 'Medium',
  status ENUM('Pending', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Escalated') NOT NULL DEFAULT 'Pending',
  incident_date DATE NOT NULL,
  incident_time TIME NOT NULL,
  reported_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reporter_type ENUM('Admin', 'Police Officer', 'Agent') NOT NULL DEFAULT 'Police Officer',
  reporter_user_id INT UNSIGNED NULL,
  reporter_agent_id INT UNSIGNED NULL,
  reporter_name VARCHAR(150) NOT NULL,
  district_id INT UNSIGNED NOT NULL,
  division_id INT UNSIGNED NOT NULL,
  sub_division_id INT UNSIGNED NOT NULL,
  circle_id INT UNSIGNED NOT NULL,
  police_station_id INT UNSIGNED NOT NULL,
  exact_location VARCHAR(255) NOT NULL,
  latitude DECIMAL(10, 7) NULL,
  longitude DECIMAL(10, 7) NULL,
  support_note VARCHAR(500) NULL,
  assigned_type ENUM('None', 'Police Officer', 'Agent', 'Department') NOT NULL DEFAULT 'None',
  assigned_department VARCHAR(120) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_incidents_status_priority (status, priority),
  INDEX idx_incidents_jurisdiction (district_id, division_id, sub_division_id, circle_id, police_station_id),
  INDEX idx_incidents_date (incident_date),
  CONSTRAINT fk_inc_category FOREIGN KEY (category_id) REFERENCES incident_categories(id) ON DELETE RESTRICT,
  CONSTRAINT fk_inc_rep_user FOREIGN KEY (reporter_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_inc_rep_agent FOREIGN KEY (reporter_agent_id) REFERENCES agents(id) ON DELETE SET NULL,
  CONSTRAINT fk_inc_district FOREIGN KEY (district_id) REFERENCES districts(id) ON DELETE RESTRICT,
  CONSTRAINT fk_inc_division FOREIGN KEY (division_id) REFERENCES divisions(id) ON DELETE RESTRICT,
  CONSTRAINT fk_inc_subdiv FOREIGN KEY (sub_division_id) REFERENCES sub_divisions(id) ON DELETE RESTRICT,
  CONSTRAINT fk_inc_circle FOREIGN KEY (circle_id) REFERENCES circles(id) ON DELETE RESTRICT,
  CONSTRAINT fk_inc_station FOREIGN KEY (police_station_id) REFERENCES police_stations(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE incident_assignments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  incident_id INT UNSIGNED NOT NULL,
  assignee_type ENUM('Police Officer', 'Agent', 'Department') NOT NULL,
  assignee_user_id INT UNSIGNED NULL,
  assignee_agent_id INT UNSIGNED NULL,
  department_name VARCHAR(120) NULL,
  assigned_by_user_id INT UNSIGNED NULL,
  assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ia_incident FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE,
  CONSTRAINT fk_ia_user FOREIGN KEY (assignee_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_ia_agent FOREIGN KEY (assignee_agent_id) REFERENCES agents(id) ON DELETE SET NULL,
  CONSTRAINT fk_ia_assigned_by FOREIGN KEY (assigned_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE incident_attachments (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  incident_id INT UNSIGNED NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_type ENUM('image', 'video', 'document') NOT NULL DEFAULT 'document',
  mime_type VARCHAR(120) NULL,
  file_size INT UNSIGNED NULL,
  uploaded_by_user_id INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_iatt_incident FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE,
  CONSTRAINT fk_iatt_user FOREIGN KEY (uploaded_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE incident_history (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  incident_id INT UNSIGNED NOT NULL,
  actor_user_id INT UNSIGNED NULL,
  actor_name VARCHAR(150) NOT NULL,
  action VARCHAR(255) NOT NULL,
  details TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ih_incident FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE CASCADE,
  CONSTRAINT fk_ih_actor FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================================
-- 5. OPERATIONS MANAGEMENT
-- ============================================================================

CREATE TABLE operations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  operation_code VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(200) NOT NULL,
  operation_type VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  objective VARCHAR(500) NOT NULL,
  status ENUM('Draft', 'Pending Approval', 'Approved', 'Ongoing', 'Completed', 'Rejected') NOT NULL DEFAULT 'Draft',
  operation_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  expected_duration VARCHAR(60) NOT NULL,
  district_id INT UNSIGNED NOT NULL,
  division_id INT UNSIGNED NOT NULL,
  sub_division_id INT UNSIGNED NOT NULL,
  circle_id INT UNSIGNED NOT NULL,
  police_station_id INT UNSIGNED NOT NULL,
  exact_location VARCHAR(255) NOT NULL,
  map_coordinates VARCHAR(120) NULL,
  required_agents INT UNSIGNED NOT NULL DEFAULT 10,
  registration_deadline DATE NOT NULL,
  eligibility VARCHAR(255) NOT NULL,
  agent_instructions TEXT NOT NULL,
  emergency_contact VARCHAR(150) NOT NULL,
  special_notes TEXT NULL,
  registration_published TINYINT(1) NOT NULL DEFAULT 0,
  rejection_comment VARCHAR(500) NULL,
  created_by_user_id INT UNSIGNED NOT NULL,
  approved_by_user_id INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_ops_status_date (status, operation_date),
  INDEX idx_ops_jurisdiction (district_id, division_id, sub_division_id, circle_id, police_station_id),
  CONSTRAINT fk_ops_district FOREIGN KEY (district_id) REFERENCES districts(id) ON DELETE RESTRICT,
  CONSTRAINT fk_ops_division FOREIGN KEY (division_id) REFERENCES divisions(id) ON DELETE RESTRICT,
  CONSTRAINT fk_ops_subdiv FOREIGN KEY (sub_division_id) REFERENCES sub_divisions(id) ON DELETE RESTRICT,
  CONSTRAINT fk_ops_circle FOREIGN KEY (circle_id) REFERENCES circles(id) ON DELETE RESTRICT,
  CONSTRAINT fk_ops_station FOREIGN KEY (police_station_id) REFERENCES police_stations(id) ON DELETE RESTRICT,
  CONSTRAINT fk_ops_creator FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT fk_ops_approver FOREIGN KEY (approved_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE operation_documents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  operation_id INT UNSIGNED NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  mime_type VARCHAR(120) NULL,
  file_size INT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_od_operation FOREIGN KEY (operation_id) REFERENCES operations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE operation_agents (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  operation_id INT UNSIGNED NOT NULL,
  agent_id INT UNSIGNED NOT NULL,
  registration_status ENUM('No Response', 'Accepted', 'Declined') NOT NULL DEFAULT 'No Response',
  confirmed TINYINT(1) NOT NULL DEFAULT 0,
  attendance_status ENUM('Absent', 'Present') NOT NULL DEFAULT 'Absent',
  remarks VARCHAR(255) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_op_agent (operation_id, agent_id),
  CONSTRAINT fk_oa_operation FOREIGN KEY (operation_id) REFERENCES operations(id) ON DELETE CASCADE,
  CONSTRAINT fk_oa_agent FOREIGN KEY (agent_id) REFERENCES agents(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE operation_messages (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  operation_id INT UNSIGNED NOT NULL,
  sender_user_id INT UNSIGNED NULL,
  sender_name VARCHAR(150) NOT NULL,
  message_text TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_om_operation FOREIGN KEY (operation_id) REFERENCES operations(id) ON DELETE CASCADE,
  CONSTRAINT fk_om_user FOREIGN KEY (sender_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE operation_approval_history (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  operation_id INT UNSIGNED NOT NULL,
  actor_user_id INT UNSIGNED NULL,
  actor_name VARCHAR(150) NOT NULL,
  action VARCHAR(150) NOT NULL,
  comment VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_oah_operation FOREIGN KEY (operation_id) REFERENCES operations(id) ON DELETE CASCADE,
  CONSTRAINT fk_oah_user FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE operation_reports (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  operation_id INT UNSIGNED NOT NULL UNIQUE,
  submitted_by_user_id INT UNSIGNED NOT NULL,
  summary TEXT NOT NULL,
  outcomes TEXT NULL,
  challenges TEXT NULL,
  total_registered INT UNSIGNED NOT NULL DEFAULT 0,
  total_attended INT UNSIGNED NOT NULL DEFAULT 0,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_or_operation FOREIGN KEY (operation_id) REFERENCES operations(id) ON DELETE CASCADE,
  CONSTRAINT fk_or_user FOREIGN KEY (submitted_by_user_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================================
-- 6. COMMUNICATION, NOTIFICATIONS & AUDIT LOGS
-- ============================================================================

CREATE TABLE notifications (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  category ENUM('urgent', 'live', 'info', 'warning') NOT NULL DEFAULT 'info',
  sender_type ENUM('System', 'Admin', 'Police Officer', 'Agent') NOT NULL DEFAULT 'System',
  sender_user_id INT UNSIGNED NULL,
  sender_agent_id INT UNSIGNED NULL,
  recipient_user_id INT UNSIGNED NULL,
  operation_id INT UNSIGNED NULL,
  incident_id INT UNSIGNED NULL,
  district_id INT UNSIGNED NULL,
  division_id INT UNSIGNED NULL,
  police_station_id INT UNSIGNED NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  read_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_notif_recipient_read (recipient_user_id, is_read),
  CONSTRAINT fk_notif_sender_user FOREIGN KEY (sender_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_notif_sender_agent FOREIGN KEY (sender_agent_id) REFERENCES agents(id) ON DELETE SET NULL,
  CONSTRAINT fk_notif_recipient FOREIGN KEY (recipient_user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_notif_operation FOREIGN KEY (operation_id) REFERENCES operations(id) ON DELETE SET NULL,
  CONSTRAINT fk_notif_incident FOREIGN KEY (incident_id) REFERENCES incidents(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE audit_logs (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NULL,
  username VARCHAR(80) NULL,
  role_name VARCHAR(80) NULL,
  action VARCHAR(60) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id VARCHAR(64) NULL,
  description VARCHAR(500) NOT NULL,
  metadata_json JSON NULL,
  ip_address VARCHAR(64) NULL,
  user_agent VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_user (user_id),
  INDEX idx_audit_action_entity (action, entity_type),
  INDEX idx_audit_created (created_at),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================================
-- 7. SEED DATA
-- ============================================================================

-- Districts
INSERT INTO districts (id, name, code, state_name) VALUES
  (1, 'Hyderabad', 'DIST-HYD', 'Telangana'),
  (2, 'Rachakonda', 'DIST-RCK', 'Telangana');

-- Divisions
INSERT INTO divisions (id, district_id, name, code) VALUES
  (1, 1, 'West Division', 'DIV-HYD-W'),
  (2, 1, 'Central Division', 'DIV-HYD-C'),
  (3, 2, 'East Division', 'DIV-RCK-E');

-- Sub-Divisions
INSERT INTO sub_divisions (id, division_id, name, code) VALUES
  (1, 1, 'Jubilee Hills SD', 'SD-JH'),
  (2, 1, 'Banjara Hills SD', 'SD-BH'),
  (3, 2, 'Panjagutta SD', 'SD-PJ'),
  (4, 3, 'Uppal SD', 'SD-UP');

-- Circles
INSERT INTO circles (id, sub_division_id, name, code) VALUES
  (1, 1, 'Circle-01', 'CIR-01'),
  (2, 1, 'Circle-02', 'CIR-02'),
  (3, 2, 'Circle-03', 'CIR-03'),
  (4, 3, 'Circle-04', 'CIR-04'),
  (5, 4, 'Circle-05', 'CIR-05');

-- Police Stations
INSERT INTO police_stations (id, circle_id, name, code, address, phone, latitude, longitude) VALUES
  (1, 1, 'Jubilee Hills PS', 'PS-JH01', 'Road No. 36, Jubilee Hills, Hyderabad', '040-27852400', 17.4326000, 78.4071000),
  (2, 1, 'Film Nagar PS', 'PS-FN01', 'Film Nagar Phase 1, Hyderabad', '040-27852412', 17.4168000, 78.4095000),
  (3, 2, 'Madhapur PS', 'PS-MP02', 'Madhapur Main Rd, Hyderabad', '040-27852430', 17.4483000, 78.3915000),
  (4, 3, 'Banjara Hills PS', 'PS-BH03', 'Road No. 12, Banjara Hills, Hyderabad', '040-27852450', 17.4156000, 78.4347000),
  (5, 4, 'Panjagutta PS', 'PS-PJ04', 'Panjagutta Cross Roads, Hyderabad', '040-27852460', 17.4258000, 78.4512000),
  (6, 5, 'Uppal PS', 'PS-UP05', 'Uppal Ring Road, Hyderabad', '040-27852480', 17.4058000, 78.5591000),
  (7, 5, 'Boduppal PS', 'PS-BP05', 'Boduppal Main Road, Hyderabad', '040-27852490', 17.4139000, 78.5783000);

-- Roles
INSERT INTO roles (id, name, slug, description, is_system) VALUES
  (1, 'Super Admin', 'super-admin', 'Full unrestricted access across the entire AICOP application.', 1),
  (2, 'Admin', 'admin', 'Manages assigned jurisdiction and all subordinate levels within granted permissions.', 1),
  (3, 'Police Officer', 'police-officer', 'Coordinates community safety, incidents, operations, and agent nominations within jurisdiction.', 1),
  (4, 'Agent', 'agent', 'Registered community participant using the mobile application.', 1);

-- Permissions
INSERT INTO permissions (id, code, name, module, description) VALUES
  (1, 'roles.view', 'View Roles', 'Roles', 'View all available roles and assigned permissions.'),
  (2, 'roles.manage', 'Manage Roles', 'Roles', 'Create, edit, and delete roles and assign permissions.'),
  (3, 'permissions.manage', 'Manage Permissions', 'Permissions', 'View permission catalog and add new permissions.'),
  (4, 'users.view', 'View Users', 'Users', 'View users and their organizational hierarchy.'),
  (5, 'users.manage', 'Manage Users', 'Users', 'Add, edit, delete, activate/deactivate users and reset passwords.'),
  (6, 'audit.view', 'View Audit Logs', 'Audit', 'View login/logout and CRUD activity logs across the system.'),
  (7, 'master.manage', 'Manage Master Data', 'Master', 'Manage categories, districts, divisions, sub-divisions, circles, and police stations.'),
  (8, 'dashboard.view', 'View Dashboard & Analytics', 'Dashboard', 'View operational statistics, charts, density maps, and KPIs.'),
  (9, 'agents.view', 'View Agents', 'Agents', 'View and filter community agents within jurisdiction.'),
  (10, 'agents.manage', 'Manage Agents', 'Agents', 'Add, edit, and delete community agents.'),
  (11, 'agents.nominate', 'Nominate & Review Agents', 'Agents', 'Nominate community agents and view/manage nomination status.'),
  (12, 'officers.view', 'View Police Officers', 'Officers', 'View police officers and their activities within jurisdiction.'),
  (13, 'officers.manage', 'Manage Police Officers', 'Officers', 'Add, edit, and delete police officers.'),
  (14, 'incidents.view', 'View Incidents', 'Incidents', 'View and filter incidents across jurisdiction.'),
  (15, 'incidents.manage', 'Manage Incidents', 'Incidents', 'Create, edit, update status, and delete incidents.'),
  (16, 'incidents.assign', 'Assign Incidents', 'Incidents', 'Assign incidents to departments, police officers, or agents.'),
  (17, 'operations.view', 'View Operations', 'Operations', 'View operations, registered agents, attendance, and reports.'),
  (18, 'operations.create', 'Create Operations', 'Operations', 'Create, edit draft operations, submit for approval, and add completion reports.'),
  (19, 'operations.approve', 'Approve Operations & Agents', 'Operations', 'Approve/reject submitted operations and confirm accepted agents.'),
  (20, 'notifications.view', 'View Notifications', 'Notifications', 'View incoming notifications and alerts.'),
  (21, 'notifications.send', 'Send Communications', 'Notifications', 'Send operational messages and respond to notifications.');

-- Super Admin gets all permissions (1..21)
INSERT INTO role_permissions (role_id, permission_id)
SELECT 1, id FROM permissions;

-- Admin gets operational & jurisdictional management permissions (8..21 + 4)
INSERT INTO role_permissions (role_id, permission_id)
SELECT 2, id FROM permissions WHERE id IN (4, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21);

-- Police Officer gets field & station permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT 3, id FROM permissions WHERE id IN (8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 20, 21);

-- Demo password for all seeded web users: Admin@123
-- Bcrypt hash generated for 'Admin@123' (cost 10)
INSERT INTO users (
  id, user_code, username, email, password_hash, full_name, mobile, role_id,
  rank_title, badge_pis, department, supervisor_name, joining_date, photo_url,
  jurisdiction_level, district_id, division_id, sub_division_id, circle_id, police_station_id, is_active
) VALUES
  (
    1, 'USR-001', 'superadmin', 'superadmin@aicop.gov.in',
    '$2a$10$wxi34TRApG2oCRqKyvnvxeUyx1gurgMKFb5IMr/pXQCnQipnMgIxy',
    'DGP A. Rajendra Prasad', '9849000001', 1,
    'DGP', 'PIS-10001', 'State Command HQ', 'State Home Department', '2008-04-10',
    NULL, 'STATE', NULL, NULL, NULL, NULL, NULL, 1
  ),
  (
    2, 'USR-002', 'admin.hyd', 'admin.hyd@aicop.gov.in',
    '$2a$10$wxi34TRApG2oCRqKyvnvxeUyx1gurgMKFb5IMr/pXQCnQipnMgIxy',
    'SP V. Rao', '9849010002', 2,
    'SP / SSP', 'PIS-44210', 'District Command', 'IGP Hyderabad Range', '2012-07-18',
    NULL, 'DISTRICT', 1, NULL, NULL, NULL, NULL, 1
  ),
  (
    3, 'OFC-101', 'r.sharma.jh', 'r.sharma@aicop.gov.in',
    '$2a$10$wxi34TRApG2oCRqKyvnvxeUyx1gurgMKFb5IMr/pXQCnQipnMgIxy',
    'Inspector R. Sharma', '9849040821', 3,
    'Inspector / CI', 'PIS-88421', 'Law & Order', 'ACP Jubilee Hills SD', '2018-06-15',
    'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=160&q=80',
    'STATION', 1, 1, 1, 1, 1, 1
  ),
  (
    4, 'OFC-102', 'k.reddy.bh', 'k.reddy@aicop.gov.in',
    '$2a$10$wxi34TRApG2oCRqKyvnvxeUyx1gurgMKFb5IMr/pXQCnQipnMgIxy',
    'SI K. Reddy', '9849051290', 3,
    'SI', 'PIS-90214', 'Law & Order', 'Inspector Banjara Hills PS', '2021-03-01',
    NULL, 'STATION', 1, 1, 2, 3, 4, 1
  ),
  (
    5, 'OFC-103', 'm.srinivas.up', 'm.srinivas@aicop.gov.in',
    '$2a$10$wxi34TRApG2oCRqKyvnvxeUyx1gurgMKFb5IMr/pXQCnQipnMgIxy',
    'DSP M. Srinivas', '9849067712', 3,
    'DSP / ASP', 'PIS-77109', 'Law & Order', 'Addl. SP East Division', '2015-11-20',
    NULL, 'SUB_DIVISION', 2, 3, 4, 5, 6, 1
  ),
  (
    6, 'OFC-104', 'p.kavitha.mp', 'p.kavitha@aicop.gov.in',
    '$2a$10$wxi34TRApG2oCRqKyvnvxeUyx1gurgMKFb5IMr/pXQCnQipnMgIxy',
    'ASI P. Kavitha', '9849078833', 3,
    'ASI', 'PIS-83104', 'Community Outreach', 'Inspector Madhapur PS', '2019-09-05',
    NULL, 'STATION', 1, 1, 1, 2, 3, 1
  );

-- Community Agents
INSERT INTO agents (
  id, agent_code, full_name, mobile, email, gender, dob, address,
  district_id, division_id, sub_division_id, circle_id, police_station_id,
  status, nomination_status, nominated_by_user_id, reviewed_by_user_id, nomination_notes, registered_at
) VALUES
  (1, 'AG-201', 'S. Venkata Krishna', '9885340555', 'venkata.k@aicop.org', 'Male', '1997-05-11', 'Road No. 36, Jubilee Hills, Hyderabad', 1, 1, 1, 1, 1, 'Active', 'Approved', 3, 2, 'Active neighborhood watch volunteer.', '2026-11-30'),
  (2, 'AG-202', 'Mahipal Reddy', '9398475526', 'mahipal.r@aicop.org', 'Male', '1996-08-24', 'Road No. 12, Banjara Hills, Hyderabad', 1, 1, 2, 3, 4, 'Active', 'Approved', 4, 2, 'Verified resident coordinator.', '2026-11-30'),
  (3, 'AG-203', 'Bomma Reddy Madhavi Latha', '9390957991', 'madhavi.l@aicop.org', 'Female', '1999-11-03', 'Main Road, Uppal, Hyderabad', 2, 3, 4, 5, 6, 'Pending', 'Nominated', 5, NULL, 'Nominated for Uppal school safety drive.', '2026-11-30'),
  (4, 'AG-204', 'Karthik Varma', '9849011221', 'karthik.v@aicop.org', 'Male', '1998-02-19', 'Madhapur Main Rd, Hyderabad', 1, 1, 1, 2, 3, 'Active', 'Direct', NULL, NULL, NULL, '2026-11-28'),
  (5, 'AG-205', 'Ananya Rao', '9849022332', 'ananya.r@aicop.org', 'Female', '2000-01-15', 'Film Nagar Phase 1, Hyderabad', 1, 1, 1, 1, 2, 'Inactive', 'Approved', 3, 2, NULL, '2026-11-25'),
  (6, 'AG-206', 'Mohammed Irfan', '9849033443', 'irfan.m@aicop.org', 'Male', '1995-10-09', 'Boduppal Beat 2, Hyderabad', 2, 3, 4, 5, 7, 'Active', 'Nominated', 5, NULL, 'Recommended for night vigilance beat.', '2026-11-20');

-- Incident Categories
INSERT INTO incident_categories (id, name, code, description, severity_default) VALUES
  (1, 'Traffic & Road Safety', 'CAT-TRF', 'Signal failures, congestion, road accidents, and traffic violations.', 'High'),
  (2, 'Public Safety & Patrol', 'CAT-PUB', 'Crowd disturbances, encroachments, and general beat alerts.', 'Medium'),
  (3, 'Suspicious Activity', 'CAT-SUS', 'Unattended vehicles, suspicious movement, or perimeter alerts.', 'High'),
  (4, 'Civic & Infrastructure', 'CAT-CIV', 'Fallen trees, broken streetlights, or blocked civic lanes.', 'Medium'),
  (5, 'Cyber & Special Alerts', 'CAT-CYB', 'Digital fraud reports, ANPR alerts, and emergency advisories.', 'Critical');

-- Incidents
INSERT INTO incidents (
  id, incident_code, title, category_id, description, priority, status,
  incident_date, incident_time, reported_at, reporter_type, reporter_user_id, reporter_agent_id, reporter_name,
  district_id, division_id, sub_division_id, circle_id, police_station_id,
  exact_location, latitude, longitude, support_note, assigned_type, assigned_department
) VALUES
  (
    1, 'INC-1250', 'Suspicious Vehicle Near Jubilee Hills Checkpost', 3,
    'Unregistered sedan idling near main junction after midnight.',
    'High', 'Assigned', '2026-12-05', '01:15:00', '2026-12-05 01:16:00',
    'Agent', NULL, 4, 'Karthik Varma',
    1, 1, 1, 1, 1,
    'Road No. 36 Checkpost', 17.4326000, 78.4071000, 'ANPR camera #09 triggered',
    'Police Officer', NULL
  ),
  (
    2, 'INC-1249', 'Signal Failure & Peak-Hour Congestion', 1,
    'Traffic light controller offline at Banjara Hills junction.',
    'Critical', 'In Progress', '2026-12-05', '08:45:00', '2026-12-05 08:46:00',
    'Police Officer', 4, NULL, 'SI K. Reddy',
    1, 1, 2, 3, 4,
    'KBR Park Main Junction', 17.4156000, 78.4347000, 'Traffic wardens deployed',
    'Department', 'Traffic Wing'
  ),
  (
    3, 'INC-1248', 'Fallen Tree Blocking Inner Lane', 4,
    'Branch obstructing road lane after overnight wind.',
    'Medium', 'Pending', '2026-12-04', '22:10:00', '2026-12-04 22:12:00',
    'Agent', NULL, 5, 'Ananya Rao',
    2, 3, 4, 5, 6,
    'Uppal Ring Road Service Lane', 17.4018000, 78.5602000, 'Informed municipal clearing team',
    'None', NULL
  ),
  (
    4, 'INC-1247', 'Unauthorized Street Vendor Encroachment', 2,
    'Footpath blocked near bus bay during evening rush.',
    'Low', 'Resolved', '2026-12-03', '18:05:00', '2026-12-03 18:10:00',
    'Agent', NULL, 6, 'Mohammed Irfan',
    1, 1, 1, 2, 3,
    'Madhapur Metro Bay', 17.4483000, 78.3915000, 'Cleared with community cooperation',
    'Agent', NULL
  );

INSERT INTO incident_assignments (incident_id, assignee_type, assignee_user_id, assignee_agent_id, department_name, assigned_by_user_id) VALUES
  (1, 'Police Officer', 3, NULL, NULL, 3),
  (2, 'Department', NULL, NULL, 'Traffic Wing', 2),
  (4, 'Agent', NULL, 4, NULL, 6);

INSERT INTO incident_history (incident_id, actor_user_id, actor_name, action, details) VALUES
  (1, NULL, 'Karthik Varma (Agent)', 'Reported incident', 'Submitted via mobile patrol check-in'),
  (1, 3, 'Inspector R. Sharma', 'Assigned to Inspector R. Sharma (Police Officer)', NULL),
  (2, 4, 'SI K. Reddy', 'Reported incident', 'Flagged during morning traffic check'),
  (2, 2, 'SP V. Rao', 'Assigned to Traffic Wing (Department)', NULL),
  (3, NULL, 'Ananya Rao (Agent)', 'Reported incident', 'Pending station review'),
  (4, 6, 'ASI P. Kavitha', 'Marked incident as Resolved', 'Encroachment cleared');

-- Operations
INSERT INTO operations (
  id, operation_code, name, operation_type, description, objective, status,
  operation_date, start_time, end_time, expected_duration,
  district_id, division_id, sub_division_id, circle_id, police_station_id,
  exact_location, map_coordinates, required_agents, registration_deadline,
  eligibility, agent_instructions, emergency_contact, special_notes,
  registration_published, created_by_user_id, approved_by_user_id
) VALUES
  (
    1, 'OP-301', 'Festival Traffic & Crowd Corridor', 'Crowd & Traffic Control',
    'Coordinated lane management and pedestrian safety around Jubilee Hills.',
    'Zero bottlenecks and rapid emergency lane clearance.',
    'Ongoing', '2026-12-06', '17:00:00', '22:00:00', '5 Hours',
    1, 1, 1, 1, 1,
    'Road No. 36 & Peddamma Temple Junction', '17.4326° N, 78.4071° E',
    25, '2026-12-05',
    'Active verified agents in West Division',
    'Report 30 mins early with AICOP ID and reflective vest.',
    'Jubilee Hills SHO — +91 98490 40821',
    'Coordinate with Traffic Wing patrol van #04',
    1, 3, 2
  ),
  (
    2, 'OP-302', 'Night Sector Community Vigilance', 'Night Vigilance Beat',
    'Joint night patrol monitoring commercial hubs and ATMs.',
    'Prevent late-night thefts and verify street lighting.',
    'Pending Approval', '2026-12-08', '22:00:00', '02:00:00', '4 Hours',
    1, 1, 2, 3, 4,
    'Road No. 1 to Road No. 12 Commercial Stretch', NULL,
    18, '2026-12-07',
    'Verified night-beat volunteers',
    'Carry flashlight and keep mobile GPS check-in active.',
    'Banjara Hills Control — 100 / +91 98490 51290',
    NULL,
    0, 4, NULL
  ),
  (
    3, 'OP-303', 'School Zone Road Safety Drive', 'Community Awareness',
    'Morning school crossing assistance and helmet awareness.',
    'Safe student drop-off and zero wrong-side driving.',
    'Approved', '2026-12-09', '07:30:00', '10:30:00', '3 Hours',
    2, 3, 4, 5, 6,
    'Uppal X Roads & School Corridor', NULL,
    15, '2026-12-08',
    'All active Uppal PS agents',
    'Wear high-visibility vests.',
    'Uppal PS — +91 98490 67712',
    NULL,
    1, 5, 2
  ),
  (
    4, 'OP-304', 'Uppal Stadium Event Perimeter Check', 'Crowd & Traffic Control',
    'Gate security and parking guidance around Uppal Stadium.',
    'Smooth entry/exit for 25,000 attendees.',
    'Completed', '2026-11-25', '14:00:00', '22:30:00', '8.5 Hours',
    2, 3, 4, 5, 6,
    'Uppal Municipal Stadium Gates 1-4', NULL,
    30, '2026-11-24',
    'Verified agents',
    'Gate duty roster issued at briefing.',
    'Uppal PS — +91 98490 67712',
    NULL,
    1, 5, 2
  );

INSERT INTO operation_agents (operation_id, agent_id, registration_status, confirmed, attendance_status) VALUES
  (1, 1, 'Accepted', 1, 'Present'),
  (1, 4, 'Accepted', 1, 'Present'),
  (1, 5, 'Declined', 0, 'Absent'),
  (2, 2, 'No Response', 0, 'Absent'),
  (3, 3, 'Accepted', 1, 'Absent'),
  (3, 6, 'Accepted', 0, 'Absent'),
  (4, 3, 'Accepted', 1, 'Present'),
  (4, 6, 'Accepted', 1, 'Present');

INSERT INTO operation_messages (operation_id, sender_user_id, sender_name, message_text) VALUES
  (1, 3, 'Inspector R. Sharma', 'All confirmed agents assemble at Gate 1 by 16:30.'),
  (3, 5, 'DSP M. Srinivas', 'Registration open! Please confirm participation by Dec 8.');

INSERT INTO operation_approval_history (operation_id, actor_user_id, actor_name, action, comment) VALUES
  (1, 3, 'Inspector R. Sharma', 'Submitted for approval', NULL),
  (1, 2, 'SP V. Rao', 'Approved operation', 'Approved for West Division rollout'),
  (2, 4, 'SI K. Reddy', 'Submitted for Admin approval', NULL),
  (3, 5, 'DSP M. Srinivas', 'Submitted operation', NULL),
  (3, 2, 'SP V. Rao', 'Approved & opened registration', NULL),
  (4, 5, 'DSP M. Srinivas', 'Completed & filed report', NULL);

INSERT INTO operation_reports (operation_id, submitted_by_user_id, summary, outcomes, challenges, total_registered, total_attended) VALUES
  (4, 5, 'Stadium perimeter traffic and pedestrian entry managed without major bottlenecks.', 'Zero safety incidents across Gates 1-4.', 'Heavy post-match dispersal between 21:45 and 22:15.', 2, 2);

-- Notifications
INSERT INTO notifications (
  title, message, category, sender_type, sender_user_id, sender_agent_id,
  recipient_user_id, operation_id, incident_id, district_id, division_id, police_station_id, is_read
) VALUES
  ('High-Priority Incident #INC-1250', 'Suspect vehicle flagged near Jubilee Hills Checkpost.', 'urgent', 'Agent', NULL, 4, 3, NULL, 1, 1, 1, 1, 0),
  ('Patrol Shift Check-In', '14 officers & agents checked in for West Zone Night Beat.', 'live', 'Police Officer', 3, NULL, 2, 1, NULL, 1, 1, 1, 0),
  ('Operation Pending Approval #OP-302', 'Night Sector Community Vigilance submitted by SI K. Reddy.', 'info', 'Police Officer', 4, NULL, 2, 2, NULL, 1, 1, 4, 0),
  ('Landmark Verification Pending', 'Sector 4 commercial beat scan overdue by 15 mins.', 'warning', 'System', NULL, NULL, 3, NULL, NULL, 1, 1, 1, 0);

-- Audit Logs
INSERT INTO audit_logs (user_id, username, role_name, action, entity_type, entity_id, description, ip_address) VALUES
  (1, 'superadmin', 'Super Admin', 'LOGIN', 'Session', 'USR-001', 'Super Admin logged into AICOP portal.', '127.0.0.1'),
  (2, 'admin.hyd', 'Admin', 'APPROVE', 'Operation', 'OP-301', 'Approved Festival Traffic & Crowd Corridor operation.', '127.0.0.1'),
  (3, 'r.sharma.jh', 'Police Officer', 'ASSIGN', 'Incident', 'INC-1250', 'Assigned INC-1250 to Inspector R. Sharma.', '127.0.0.1');
