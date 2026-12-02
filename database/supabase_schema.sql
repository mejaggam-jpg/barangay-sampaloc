-- Barangay Sampaloc I — Supabase PostgreSQL Schema & Seed Data
-- Run this entire script in: Supabase Dashboard -> SQL Editor -> New Query -> Run

DROP TABLE IF EXISTS activity_logs CASCADE;
DROP TABLE IF EXISTS resident_documents CASCADE;
DROP TABLE IF EXISTS announcements CASCADE;
DROP TABLE IF EXISTS blotter_records CASCADE;
DROP TABLE IF EXISTS certificate_requests CASCADE;
DROP TABLE IF EXISTS residents CASCADE;
DROP TABLE IF EXISTS staff_users CASCADE;

CREATE TABLE staff_users (
  id BIGSERIAL PRIMARY KEY,
  user_code VARCHAR(20) NOT NULL UNIQUE,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  first_name VARCHAR(60) NOT NULL,
  middle_initial VARCHAR(5) DEFAULT '',
  last_name VARCHAR(60) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  position VARCHAR(120) NOT NULL,
  role VARCHAR(40) NOT NULL DEFAULT 'Staff',
  email VARCHAR(120) DEFAULT '',
  contact VARCHAR(40) DEFAULT '',
  avatar_path TEXT DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'Active',
  last_login VARCHAR(60) DEFAULT 'Never',
  mfa_enabled SMALLINT NOT NULL DEFAULT 0,
  mfa_method VARCHAR(20) NOT NULL DEFAULT 'none',
  totp_secret VARCHAR(128) NULL,
  email_otp_hash VARCHAR(255) NULL,
  email_otp_expires_at TIMESTAMPTZ NULL,
  email_otp_attempts INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE residents (
  id BIGSERIAL PRIMARY KEY,
  resident_code VARCHAR(20) NOT NULL UNIQUE,
  first_name VARCHAR(60) NOT NULL,
  middle_initial VARCHAR(5) DEFAULT '',
  last_name VARCHAR(60) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  dob DATE DEFAULT NULL,
  gender VARCHAR(15) NOT NULL DEFAULT 'Male',
  civil_status VARCHAR(20) NOT NULL DEFAULT 'Single',
  occupation VARCHAR(100) DEFAULT '',
  citizenship VARCHAR(60) DEFAULT 'Filipino',
  is_voter SMALLINT NOT NULL DEFAULT 1,
  contact VARCHAR(40) DEFAULT '',
  email VARCHAR(120) DEFAULT '',
  household_no VARCHAR(20) NOT NULL,
  avatar_path TEXT DEFAULT '',
  purok VARCHAR(40) NOT NULL,
  is_household_head SMALLINT NOT NULL DEFAULT 0,
  household_members INT NOT NULL DEFAULT 1,
  status VARCHAR(20) NOT NULL DEFAULT 'Active',
  portal_pin VARCHAR(255) NOT NULL DEFAULT '1234',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE certificate_requests (
  id BIGSERIAL PRIMARY KEY,
  request_code VARCHAR(20) NOT NULL UNIQUE,
  control_no VARCHAR(40) DEFAULT NULL UNIQUE,
  resident_code VARCHAR(20) DEFAULT NULL,
  name_override VARCHAR(120) DEFAULT NULL,
  cert_type VARCHAR(80) NOT NULL,
  purpose VARCHAR(255) NOT NULL DEFAULT 'Employment requirement',
  copies INT NOT NULL DEFAULT 1,
  valid_until VARCHAR(60) DEFAULT 'December 31, 2026',
  release_date DATE DEFAULT NULL,
  request_source VARCHAR(30) NOT NULL DEFAULT 'Walk-In',
  status VARCHAR(30) NOT NULL DEFAULT 'Pending',
  admin_remarks VARCHAR(255) DEFAULT '',
  date_requested DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE blotter_records (
  id BIGSERIAL PRIMARY KEY,
  blotter_code VARCHAR(20) NOT NULL UNIQUE,
  resident_code VARCHAR(20) DEFAULT NULL,
  complainant VARCHAR(120) NOT NULL,
  respondent VARCHAR(120) NOT NULL,
  incident_type VARCHAR(100) NOT NULL,
  incident_location VARCHAR(150) DEFAULT 'Barangay Sampaloc I',
  narrative TEXT DEFAULT NULL,
  filing_source VARCHAR(30) NOT NULL DEFAULT 'Walk-In',
  status VARCHAR(30) NOT NULL DEFAULT 'Pending',
  resolution_notes TEXT DEFAULT NULL,
  date_filed DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE announcements (
  id BIGSERIAL PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'Advisory',
  content TEXT NOT NULL,
  is_pinned SMALLINT NOT NULL DEFAULT 0,
  posted_by VARCHAR(120) NOT NULL DEFAULT 'Barangay Secretariat',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE resident_documents (
  id BIGSERIAL PRIMARY KEY,
  doc_code VARCHAR(30) NOT NULL UNIQUE,
  resident_code VARCHAR(20) NOT NULL,
  doc_category VARCHAR(80) NOT NULL,
  doc_label VARCHAR(120) NOT NULL,
  id_number VARCHAR(80) DEFAULT '',
  expires_on DATE DEFAULT NULL,
  original_filename VARCHAR(255) NOT NULL,
  stored_filename TEXT NOT NULL,
  file_data_url TEXT DEFAULT NULL,
  file_size_bytes INT NOT NULL DEFAULT 0,
  verification_status VARCHAR(40) NOT NULL DEFAULT 'Pending Verification',
  admin_notes VARCHAR(255) DEFAULT '',
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE activity_logs (
  id BIGSERIAL PRIMARY KEY,
  actor_name VARCHAR(120) NOT NULL,
  actor_role VARCHAR(60) NOT NULL DEFAULT 'Staff',
  title VARCHAR(160) NOT NULL,
  detail VARCHAR(255) DEFAULT '',
  module VARCHAR(60) NOT NULL DEFAULT 'System',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed Staff Users
INSERT INTO staff_users (user_code, username, password, first_name, middle_initial, last_name, full_name, position, role, email, contact, status, last_login) VALUES
('USR-000', 'admin', '1234', 'Russell Ivan', 'S.', 'Lopez', 'Russell Ivan S. Lopez', 'IT Administrator', 'Administrator', 'russell.lopez@sampaloc1.gov.ph', '0917 555 0192', 'Active', 'Never'),
('USR-001', 'rvillamor', 'Villamor@2026', 'Roberto', 'M.', 'Villamor', 'Roberto M. Villamor', 'Punong Barangay', 'Punong Barangay', 'roberto.villamor@sampaloc1.gov.ph', '0917 801 1001', 'Active', 'Never'),
('USR-002', 'jreyes', 'Reyes@2026', 'Juan', 'D.', 'Reyes', 'Juan D. Reyes', 'Barangay Secretary', 'Secretary', 'juan.reyes@sampaloc1.gov.ph', '0917 801 1002', 'Active', 'Never'),
('USR-003', 'clopez', 'Lopez@2026', 'Cristina', 'A.', 'Lopez', 'Cristina A. Lopez', 'Barangay Treasurer', 'Treasurer', 'cristina.lopez@sampaloc1.gov.ph', '0917 801 1003', 'Active', 'Never'),
('USR-004', 'dramos', 'Ramos@2026', 'Danilo', 'P.', 'Ramos', 'Danilo P. Ramos', 'Kagawad — Committee on Peace & Order', 'Kagawad', 'danilo.ramos@sampaloc1.gov.ph', '0917 801 1004', 'Active', 'Never'),
('USR-005', 'sdizon', 'Dizon@2026', 'Sheila', 'R.', 'Dizon', 'Sheila R. Dizon', 'Administrative Staff', 'Staff', 'sheila.dizon@sampaloc1.gov.ph', '0917 801 1005', 'Active', 'Never');

-- Seed Residents
INSERT INTO residents (resident_code, first_name, middle_initial, last_name, full_name, dob, gender, civil_status, occupation, citizenship, is_voter, contact, email, household_no, purok, is_household_head, household_members, status, portal_pin) VALUES
('RS-00814', 'Anna', 'R.', 'Santos', 'Anna R. Santos', '2004-08-19', 'Female', 'Single', 'College Student', 'Filipino', 1, '0917 234 5568', 'anna.santos@email.com', 'HH-00231', 'Purok 3', 0, 3, 'Active', '1234'),
('RS-00813', 'Jose', 'M.', 'Santos', 'Jose M. Santos', '1988-05-22', 'Male', 'Married', 'Civil Engineer', 'Filipino', 1, '0917 234 5567', 'jose.santos@email.com', 'HH-00231', 'Purok 3', 0, 3, 'Active', '1234'),
('RS-00812', 'Maria', 'C.', 'Santos', 'Maria C. Santos', '1990-03-14', 'Female', 'Married', 'Public School Teacher', 'Filipino', 1, '0917 234 5566', 'maria.santos@email.com', 'HH-00231', 'Purok 3', 1, 3, 'Active', '1234'),
('RS-00811', 'Ramon', 'B.', 'Cruz', 'Ramon B. Cruz', '1995-07-11', 'Male', 'Single', 'Private Employee', 'Filipino', 1, '0928 112 4478', 'ramon.cruz@email.com', 'HH-00198', 'Purok 1', 1, 2, 'Active', '1234'),
('RS-00810', 'Ana', 'L.', 'Villareal', 'Ana L. Villareal', '1968-11-04', 'Female', 'Widowed', 'Sari-Sari Store Owner', 'Filipino', 1, '0908 765 3321', 'ana.villareal@email.com', 'HH-00205', 'Purok 2', 1, 4, 'Active', '1234'),
('RS-00809', 'Pedro', 'G.', 'Alonzo', 'Pedro G. Alonzo', '1984-02-18', 'Male', 'Married', 'Tricycle Driver', 'Filipino', 1, '0917 890 2244', 'pedro.alonzo@email.com', 'HH-00177', 'Purok 4', 1, 3, 'Moved Out', '1234'),
('RS-00808', 'Liza', 'T.', 'Bautista', 'Liza T. Bautista', '1998-09-25', 'Female', 'Single', 'Office Clerk', 'Filipino', 1, '0995 443 1120', 'liza.bautista@email.com', 'HH-00160', 'Purok 1', 1, 2, 'Active', '1234'),
('RS-00807', 'Carlos', 'E.', 'Mendoza', 'Carlos E. Mendoza', '1981-06-12', 'Male', 'Married', 'Self-Employed', 'Filipino', 0, '0917 556 8890', 'carlos.mendoza@email.com', 'HH-00142', 'Purok 2', 1, 5, 'Active', '1234'),
('RS-00806', 'Josefina', 'S.', 'Ramos', 'Josefina S. Ramos', '1963-01-30', 'Female', 'Widowed', 'Retired Teacher', 'Filipino', 1, '0928 771 2245', 'josefina.ramos@email.com', 'HH-00133', 'Purok 3', 1, 2, 'Active', '1234'),
('RS-00805', 'Manuel', 'F.', 'Torres', 'Manuel F. Torres', '1993-04-09', 'Male', 'Single', 'Delivery Rider', 'Filipino', 1, '0917 334 5521', 'manuel.torres@email.com', 'HH-00120', 'Purok 4', 1, 3, 'Active', '1234'),
('RS-00804', 'Corazon', 'M.', 'Dela Peña', 'Corazon M. Dela Peña', '1979-12-15', 'Female', 'Married', 'Sari-Sari Store Owner', 'Filipino', 1, '0908 224 3390', 'corazon.delapena@email.com', 'HH-00118', 'Purok 1', 1, 4, 'Active', '1234'),
('RS-00803', 'Rodrigo', 'A.', 'Flores', 'Rodrigo A. Flores', '1991-08-03', 'Male', 'Single', 'Factory Worker', 'Filipino', 1, '0995 667 8812', 'rodrigo.flores@email.com', 'HH-00109', 'Purok 2', 1, 1, 'Moved Out', '1234'),
('RS-00802', 'Estrella', 'V.', 'Navarro', 'Estrella V. Navarro', '1986-05-27', 'Female', 'Married', 'Public School Teacher', 'Filipino', 0, '0917 445 2210', 'estrella.navarro@email.com', 'HH-00098', 'Purok 3', 1, 4, 'Active', '1234'),
('RS-00801', 'Bienvenido', 'D.', 'Aquino', 'Bienvenido D. Aquino', '1960-10-14', 'Male', 'Widowed', 'Retired', 'Filipino', 1, '0928 118 9932', 'bienvenido.aquino@email.com', 'HH-00087', 'Purok 4', 1, 2, 'Active', '1234'),
('RS-00800', 'Teresita', 'P.', 'Gonzales', 'Teresita P. Gonzales', '1975-03-21', 'Female', 'Married', 'Self-Employed', 'Filipino', 1, '0917 662 1145', 'teresita.gonzales@email.com', 'HH-00076', 'Purok 1', 1, 5, 'Active', '1234'),
('RS-00799', 'Alfredo', 'N.', 'Marasigan', 'Alfredo N. Marasigan', '1997-07-08', 'Male', 'Single', 'IT Technician', 'Filipino', 1, '0908 331 7765', 'alfredo.marasigan@email.com', 'HH-00065', 'Purok 2', 1, 3, 'Active', '1234'),
('RS-00798', 'Remedios', 'O.', 'Castillo', 'Remedios O. Castillo', '1983-09-17', 'Female', 'Married', 'Office Clerk', 'Filipino', 1, '0995 224 6631', 'remedios.castillo@email.com', 'HH-00058', 'Purok 3', 1, 4, 'Active', '1234'),
('RS-00797', 'Danilo', 'R.', 'Ilagan', 'Danilo R. Ilagan', '1990-11-29', 'Male', 'Single', 'Tricycle Driver', 'Filipino', 0, '0917 889 3320', 'danilo.ilagan@email.com', 'HH-00047', 'Purok 4', 1, 2, 'Moved Out', '1234'),
('RS-00796', 'Perlita', 'C.', 'Salazar', 'Perlita C. Salazar', '1966-02-05', 'Female', 'Widowed', 'Dressmaker', 'Filipino', 1, '0928 556 1189', 'perlita.salazar@email.com', 'HH-00039', 'Purok 1', 1, 3, 'Active', '1234'),
('RS-00795', 'Rogelio', 'H.', 'Buenaventura', 'Rogelio H. Buenaventura', '1977-06-19', 'Male', 'Married', 'Electrician', 'Filipino', 1, '0917 220 4456', 'rogelio.buenaventura@email.com', 'HH-00032', 'Purok 2', 1, 4, 'Active', '1234'),
('RS-00794', 'Adoracion', 'B.', 'Vergara', 'Adoracion B. Vergara', '2001-04-12', 'Female', 'Single', 'Nurse', 'Filipino', 1, '0908 778 9921', 'adoracion.vergara@email.com', 'HH-00025', 'Purok 3', 1, 3, 'Active', '1234'),
('RS-00793', 'Ernesto', 'T.', 'Padilla', 'Ernesto T. Padilla', '1972-08-24', 'Male', 'Married', 'Security Officer', 'Filipino', 1, '0995 331 2264', 'ernesto.padilla@email.com', 'HH-00018', 'Purok 4', 1, 5, 'Active', '1234'),
('RS-00792', 'Concepcion', 'G.', 'Rivera', 'Concepcion G. Rivera', '1964-12-02', 'Female', 'Widowed', 'Vendor', 'Filipino', 0, '0917 445 8873', 'concepcion.rivera@email.com', 'HH-00011', 'Purok 1', 1, 2, 'Active', '1234');

-- Seed Certificate Requests
INSERT INTO certificate_requests (request_code, control_no, resident_code, cert_type, purpose, copies, request_source, status, admin_remarks, date_requested) VALUES
('CR-1042', 'BSI-2026-1042', 'RS-00811', 'Barangay Clearance', 'Employment requirement', 1, 'Citizen Portal', 'Approved', 'Verified & signed. Ready for claiming at Window 1.', '2026-11-28'),
('CR-1041', 'BSI-2026-1041', 'RS-00810', 'Certificate of Indigency', 'Medical and hospital financial assistance', 1, 'Citizen Portal', 'Pending', '', '2026-11-29'),
('CR-1040', 'BSI-2026-1040', 'RS-00809', 'Certificate of Residency', 'Bank account opening requirement', 1, 'Walk-In', 'Approved', 'Issued at Barangay Hall.', '2026-11-25'),
('CR-1039', 'BSI-2026-1039', 'RS-00808', 'Business Clearance', 'Sari-sari store renewal permit', 1, 'Citizen Portal', 'Rejected', 'Please attach DTI Business Name Registration first.', '2026-11-24'),
('CR-1038', 'BSI-2026-1038', 'RS-00812', 'Barangay Clearance', 'PRC License renewal requirement', 1, 'Citizen Portal', 'Pending', '', '2026-11-29'),
('CR-1037', 'BSI-2026-1037', 'RS-00807', 'Certificate of Good Moral Character', 'Scholarship application requirement', 1, 'Walk-In', 'Approved', 'Released to applicant.', '2026-11-20'),
('CR-1036', 'BSI-2026-1036', 'RS-00806', 'Certificate of No Objection', 'Home renovation permit', 1, 'Citizen Portal', 'Pending', '', '2026-11-27'),
('CR-1035', 'BSI-2026-1035', 'RS-00805', 'Barangay Clearance', 'NBI Clearance requirement', 1, 'Walk-In', 'Approved', 'Released.', '2026-11-18'),
('CR-1034', 'BSI-2026-1034', 'RS-00804', 'Certificate of Residency', 'Postal ID application', 1, 'Walk-In', 'Pending', '', '2026-11-26'),
('CR-1033', 'BSI-2026-1033', 'RS-00803', 'Certificate of Indigency', 'DSWD Educational Assistance', 1, 'Walk-In', 'Approved', 'Released.', '2026-11-15'),
('CR-1032', 'BSI-2026-1032', 'RS-00812', 'Certificate of Residency', 'Pag-IBIG Loyalty Card Plus requirement', 1, 'Citizen Portal', 'Approved', 'Claimed on Nov 14, 2026.', '2026-11-12');

-- Seed Blotter Records
INSERT INTO blotter_records (blotter_code, resident_code, complainant, respondent, incident_type, incident_location, narrative, filing_source, status, resolution_notes, date_filed) VALUES
('BLT-0231', 'RS-00812', 'Maria C. Santos', 'Unidentified Karaoke Group (Purok 3)', 'Noise Complaint', 'Purok 3, Sampaloc I', 'Loud videoke past 11:30 PM on weeknights disturbing nearby households.', 'Citizen Portal', 'Pending', 'Scheduled for Barangay Tanod patrol inspection tonight.', '2026-11-29'),
('BLT-0230', NULL, 'Rico Fernandez', 'Unknown Individual', 'Theft', 'Purok 2 Alleyway', 'Missing bicycle parked outside residence gate around 4:00 AM.', 'Walk-In', 'Ongoing', 'Reviewing Purok 2 CCTV footage with Kagawad Danilo Ramos.', '2026-11-24'),
('BLT-0229', NULL, 'Grace Dimaano', 'Former Tenant', 'Property Dispute', 'Purok 1, Sampaloc I', 'Unsettled utility bills and minor gate repair disagreement.', 'Walk-In', 'Resolved', 'Amicably settled before Lupon Tagapamayapa.', '2026-11-20'),
('BLT-0228', NULL, 'Mark Villanueva', 'Delivery Rider', 'Physical Altercation', 'Main Road, Purok 4', 'Traffic right-of-way dispute escalating into minor scuffle.', 'Walk-In', 'Endorsed to Police', 'Issued Certificate to File Action (CFA) to PNP Dasmariñas.', '2026-11-18');

-- Seed Announcements
INSERT INTO announcements (title, category, content, is_pinned, posted_by) VALUES
('Free Anti-Rabies Vaccination & Pet Registration Drive', 'Health & Safety', 'All pet owners in Puroks 1–4 are invited to the Barangay Sampaloc I Covered Court this Saturday from 8:00 AM to 12:00 NN. Please bring your pet''s previous vaccination card.', 1, 'Hon. Roberto M. Villamor'),
('Online Certificate Requesting Now Available 24/7', 'Advisory', 'Residents can now submit requests for Barangay Clearance, Certificate of Residency, and Certificate of Indigency online via the Citizen e-Services Portal before picking up at the Barangay Hall.', 1, 'Russell Ivan S. Lopez'),
('Scheduled Water Interruption Notice — Purok 2 & Purok 3', 'Public Notice', 'Dasmariñas Water District will conduct pipeline maintenance on December 3, 2026 from 9:00 AM to 4:00 PM. Please store sufficient water ahead of time.', 0, 'Juan D. Reyes'),
('Senior Citizen & PWD Social Pension Payout Schedule', 'Community Event', 'Distribution will take place at the Barangay Multi-Purpose Hall. Bring your Senior Citizen / PWD ID and two photocopies.', 0, 'Cristina A. Lopez');

-- Seed Activity Logs
INSERT INTO activity_logs (actor_name, actor_role, title, detail, module) VALUES
('Maria C. Santos', 'Citizen', 'Online certificate request submitted', 'Barangay Clearance (CR-1038) via Citizen Portal', 'Certificates'),
('Maria C. Santos', 'Citizen', 'Online blotter report filed', 'Noise Complaint (BLT-0231) via Citizen Portal', 'Blotter'),
('Juan D. Reyes', 'Secretary', 'Certificate request approved', 'CR-1042 — Ramon B. Cruz', 'Certificates'),
('Russell Ivan S. Lopez', 'Administrator', 'System initialized for Supabase', 'Database synced with PostgreSQL', 'System');

-- Allow anon access for direct static frontend (tighten RLS policies for production)
ALTER TABLE staff_users DISABLE ROW LEVEL SECURITY;
ALTER TABLE residents DISABLE ROW LEVEL SECURITY;
ALTER TABLE certificate_requests DISABLE ROW LEVEL SECURITY;
ALTER TABLE blotter_records DISABLE ROW LEVEL SECURITY;
ALTER TABLE announcements DISABLE ROW LEVEL SECURITY;
ALTER TABLE resident_documents DISABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs DISABLE ROW LEVEL SECURITY;
