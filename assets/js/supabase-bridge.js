(function () {
  'use strict';

  const SUPABASE_URL = (window.SUPABASE_URL || '').trim();
  const SUPABASE_ANON_KEY = (window.SUPABASE_ANON_KEY || '').trim();
  const USE_SUPABASE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase && typeof window.supabase.createClient === 'function');
  const sb = USE_SUPABASE ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

  const LS_DB_KEY = 'bsi_static_db_v1';
  const LS_STAFF_KEY = 'bsi_staff_user';
  const LS_CITIZEN_KEY = 'bsi_citizen_user';
  const LS_PENDING_MFA_KEY = 'bsi_pending_mfa_user';

  function getSession(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
  }
  function setSession(key, val) {
    if (val === null || val === undefined) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(val));
  }

  function todayIso() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function addDaysIso(days) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  function nowTimeLabel() {
    const d = new Date();
    let h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return `Today, ${h}:${m} ${ampm}`;
  }
  function formatLongDate(val) {
    if (!val) return 'December 31, 2026';
    const dt = new Date(val + (String(val).length === 10 ? 'T00:00:00' : ''));
    if (isNaN(dt.getTime())) return String(val);
    return dt.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  }
  function normalizeSpaces(v) { return String(v || '').replace(/\s+/g, ' ').trim(); }
  function formatMi(v) {
    const c = String(v || '').replace(/[^a-zA-Z]/g, '').trim();
    return c ? c.slice(0, 2).toUpperCase() + '.' : '';
  }
  function composeFullName(f, m, l) {
    const mi = formatMi(m);
    return mi ? `${normalizeSpaces(f)} ${mi} ${normalizeSpaces(l)}` : `${normalizeSpaces(f)} ${normalizeSpaces(l)}`;
  }
  function formatPhMobile(v) {
    const d = String(v || '').replace(/\D/g, '');
    let digits = d;
    if (digits.startsWith('639') && digits.length === 12) digits = '0' + digits.slice(2);
    if (digits.length === 10 && digits.startsWith('9')) digits = '0' + digits;
    if (digits.length === 11 && digits.startsWith('09')) {
      return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7, 11)}`;
    }
    return String(v || '').trim();
  }
  function stripPhPrefix(v) {
    const d = String(v || '').replace(/\D/g, '');
    return d.replace(/^(?:63(?=\d{9,})|0)/, '').slice(0, 10);
  }
  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read file.'));
      reader.readAsDataURL(file);
    });
  }

  // ==================== SEED DATA (LOCAL DEMO FALLBACK) ====================
  function getSeedData() {
    return {
      staff_users: [
        { id: 1, user_code: 'USR-000', username: 'admin', password: '1234', first_name: 'Russell Ivan', middle_initial: 'S.', last_name: 'Lopez', full_name: 'Russell Ivan S. Lopez', position: 'IT Administrator', role: 'Administrator', email: 'russell.lopez@sampaloc1.gov.ph', contact: '0917 555 0192', avatar_path: '', status: 'Active', last_login: 'Never', mfa_enabled: 0, mfa_method: 'none', totp_secret: null },
        { id: 2, user_code: 'USR-001', username: 'rvillamor', password: 'Villamor@2026', first_name: 'Roberto', middle_initial: 'M.', last_name: 'Villamor', full_name: 'Roberto M. Villamor', position: 'Punong Barangay', role: 'Punong Barangay', email: 'roberto.villamor@sampaloc1.gov.ph', contact: '0917 801 1001', avatar_path: '', status: 'Active', last_login: 'Never', mfa_enabled: 0, mfa_method: 'none', totp_secret: null },
        { id: 3, user_code: 'USR-002', username: 'jreyes', password: 'Reyes@2026', first_name: 'Juan', middle_initial: 'D.', last_name: 'Reyes', full_name: 'Juan D. Reyes', position: 'Barangay Secretary', role: 'Secretary', email: 'juan.reyes@sampaloc1.gov.ph', contact: '0917 801 1002', avatar_path: '', status: 'Active', last_login: 'Never', mfa_enabled: 0, mfa_method: 'none', totp_secret: null },
        { id: 4, user_code: 'USR-003', username: 'clopez', password: 'Lopez@2026', first_name: 'Cristina', middle_initial: 'A.', last_name: 'Lopez', full_name: 'Cristina A. Lopez', position: 'Barangay Treasurer', role: 'Treasurer', email: 'cristina.lopez@sampaloc1.gov.ph', contact: '0917 801 1003', avatar_path: '', status: 'Active', last_login: 'Never', mfa_enabled: 0, mfa_method: 'none', totp_secret: null },
        { id: 5, user_code: 'USR-004', username: 'dramos', password: 'Ramos@2026', first_name: 'Danilo', middle_initial: 'P.', last_name: 'Ramos', full_name: 'Danilo P. Ramos', position: 'Kagawad — Committee on Peace & Order', role: 'Kagawad', email: 'danilo.ramos@sampaloc1.gov.ph', contact: '0917 801 1004', avatar_path: '', status: 'Active', last_login: 'Never', mfa_enabled: 0, mfa_method: 'none', totp_secret: null },
        { id: 6, user_code: 'USR-005', username: 'sdizon', password: 'Dizon@2026', first_name: 'Sheila', middle_initial: 'R.', last_name: 'Dizon', full_name: 'Sheila R. Dizon', position: 'Administrative Staff', role: 'Staff', email: 'sheila.dizon@sampaloc1.gov.ph', contact: '0917 801 1005', avatar_path: '', status: 'Active', last_login: 'Never', mfa_enabled: 0, mfa_method: 'none', totp_secret: null }
      ],
      residents: [
        { id: 1, resident_code: 'RS-00814', first_name: 'Anna', middle_initial: 'R.', last_name: 'Santos', full_name: 'Anna R. Santos', dob: '2004-08-19', gender: 'Female', civil_status: 'Single', occupation: 'College Student', citizenship: 'Filipino', is_voter: 1, contact: '0917 234 5568', email: 'anna.santos@email.com', household_no: 'HH-00231', avatar_path: '', purok: 'Purok 3', is_household_head: 0, household_members: 3, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 2, resident_code: 'RS-00813', first_name: 'Jose', middle_initial: 'M.', last_name: 'Santos', full_name: 'Jose M. Santos', dob: '1988-05-22', gender: 'Male', civil_status: 'Married', occupation: 'Civil Engineer', citizenship: 'Filipino', is_voter: 1, contact: '0917 234 5567', email: 'jose.santos@email.com', household_no: 'HH-00231', avatar_path: '', purok: 'Purok 3', is_household_head: 0, household_members: 3, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 3, resident_code: 'RS-00812', first_name: 'Maria', middle_initial: 'C.', last_name: 'Santos', full_name: 'Maria C. Santos', dob: '1990-03-14', gender: 'Female', civil_status: 'Married', occupation: 'Public School Teacher', citizenship: 'Filipino', is_voter: 1, contact: '0917 234 5566', email: 'maria.santos@email.com', household_no: 'HH-00231', avatar_path: '', purok: 'Purok 3', is_household_head: 1, household_members: 3, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 4, resident_code: 'RS-00811', first_name: 'Ramon', middle_initial: 'B.', last_name: 'Cruz', full_name: 'Ramon B. Cruz', dob: '1995-07-11', gender: 'Male', civil_status: 'Single', occupation: 'Private Employee', citizenship: 'Filipino', is_voter: 1, contact: '0928 112 4478', email: 'ramon.cruz@email.com', household_no: 'HH-00198', avatar_path: '', purok: 'Purok 1', is_household_head: 1, household_members: 2, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 5, resident_code: 'RS-00810', first_name: 'Ana', middle_initial: 'L.', last_name: 'Villareal', full_name: 'Ana L. Villareal', dob: '1968-11-04', gender: 'Female', civil_status: 'Widowed', occupation: 'Sari-Sari Store Owner', citizenship: 'Filipino', is_voter: 1, contact: '0908 765 3321', email: 'ana.villareal@email.com', household_no: 'HH-00205', avatar_path: '', purok: 'Purok 2', is_household_head: 1, household_members: 4, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 6, resident_code: 'RS-00809', first_name: 'Pedro', middle_initial: 'G.', last_name: 'Alonzo', full_name: 'Pedro G. Alonzo', dob: '1984-02-18', gender: 'Male', civil_status: 'Married', occupation: 'Tricycle Driver', citizenship: 'Filipino', is_voter: 1, contact: '0917 890 2244', email: 'pedro.alonzo@email.com', household_no: 'HH-00177', avatar_path: '', purok: 'Purok 4', is_household_head: 1, household_members: 3, status: 'Moved Out', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 7, resident_code: 'RS-00808', first_name: 'Liza', middle_initial: 'T.', last_name: 'Bautista', full_name: 'Liza T. Bautista', dob: '1998-09-25', gender: 'Female', civil_status: 'Single', occupation: 'Office Clerk', citizenship: 'Filipino', is_voter: 1, contact: '0995 443 1120', email: 'liza.bautista@email.com', household_no: 'HH-00160', avatar_path: '', purok: 'Purok 1', is_household_head: 1, household_members: 2, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 8, resident_code: 'RS-00807', first_name: 'Carlos', middle_initial: 'E.', last_name: 'Mendoza', full_name: 'Carlos E. Mendoza', dob: '1981-06-12', gender: 'Male', civil_status: 'Married', occupation: 'Self-Employed', citizenship: 'Filipino', is_voter: 0, contact: '0917 556 8890', email: 'carlos.mendoza@email.com', household_no: 'HH-00142', avatar_path: '', purok: 'Purok 2', is_household_head: 1, household_members: 5, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 9, resident_code: 'RS-00806', first_name: 'Josefina', middle_initial: 'S.', last_name: 'Ramos', full_name: 'Josefina S. Ramos', dob: '1963-01-30', gender: 'Female', civil_status: 'Widowed', occupation: 'Retired Teacher', citizenship: 'Filipino', is_voter: 1, contact: '0928 771 2245', email: 'josefina.ramos@email.com', household_no: 'HH-00133', avatar_path: '', purok: 'Purok 3', is_household_head: 1, household_members: 2, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 10, resident_code: 'RS-00805', first_name: 'Manuel', middle_initial: 'F.', last_name: 'Torres', full_name: 'Manuel F. Torres', dob: '1993-04-09', gender: 'Male', civil_status: 'Single', occupation: 'Delivery Rider', citizenship: 'Filipino', is_voter: 1, contact: '0917 334 5521', email: 'manuel.torres@email.com', household_no: 'HH-00120', avatar_path: '', purok: 'Purok 4', is_household_head: 1, household_members: 3, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 11, resident_code: 'RS-00804', first_name: 'Corazon', middle_initial: 'M.', last_name: 'Dela Peña', full_name: 'Corazon M. Dela Peña', dob: '1979-12-15', gender: 'Female', civil_status: 'Married', occupation: 'Sari-Sari Store Owner', citizenship: 'Filipino', is_voter: 1, contact: '0908 224 3390', email: 'corazon.delapena@email.com', household_no: 'HH-00118', avatar_path: '', purok: 'Purok 1', is_household_head: 1, household_members: 4, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 12, resident_code: 'RS-00803', first_name: 'Rodrigo', middle_initial: 'A.', last_name: 'Flores', full_name: 'Rodrigo A. Flores', dob: '1991-08-03', gender: 'Male', civil_status: 'Single', occupation: 'Factory Worker', citizenship: 'Filipino', is_voter: 1, contact: '0995 667 8812', email: 'rodrigo.flores@email.com', household_no: 'HH-00109', avatar_path: '', purok: 'Purok 2', is_household_head: 1, household_members: 1, status: 'Moved Out', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 13, resident_code: 'RS-00802', first_name: 'Estrella', middle_initial: 'V.', last_name: 'Navarro', full_name: 'Estrella V. Navarro', dob: '1986-05-27', gender: 'Female', civil_status: 'Married', occupation: 'Public School Teacher', citizenship: 'Filipino', is_voter: 0, contact: '0917 445 2210', email: 'estrella.navarro@email.com', household_no: 'HH-00098', avatar_path: '', purok: 'Purok 3', is_household_head: 1, household_members: 4, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 14, resident_code: 'RS-00801', first_name: 'Bienvenido', middle_initial: 'D.', last_name: 'Aquino', full_name: 'Bienvenido D. Aquino', dob: '1960-10-14', gender: 'Male', civil_status: 'Widowed', occupation: 'Retired', citizenship: 'Filipino', is_voter: 1, contact: '0928 118 9932', email: 'bienvenido.aquino@email.com', household_no: 'HH-00087', avatar_path: '', purok: 'Purok 4', is_household_head: 1, household_members: 2, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 15, resident_code: 'RS-00800', first_name: 'Teresita', middle_initial: 'P.', last_name: 'Gonzales', full_name: 'Teresita P. Gonzales', dob: '1975-03-21', gender: 'Female', civil_status: 'Married', occupation: 'Self-Employed', citizenship: 'Filipino', is_voter: 1, contact: '0917 662 1145', email: 'teresita.gonzales@email.com', household_no: 'HH-00076', avatar_path: '', purok: 'Purok 1', is_household_head: 1, household_members: 5, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 16, resident_code: 'RS-00799', first_name: 'Alfredo', middle_initial: 'N.', last_name: 'Marasigan', full_name: 'Alfredo N. Marasigan', dob: '1997-07-08', gender: 'Male', civil_status: 'Single', occupation: 'IT Technician', citizenship: 'Filipino', is_voter: 1, contact: '0908 331 7765', email: 'alfredo.marasigan@email.com', household_no: 'HH-00065', avatar_path: '', purok: 'Purok 2', is_household_head: 1, household_members: 3, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 17, resident_code: 'RS-00798', first_name: 'Remedios', middle_initial: 'O.', last_name: 'Castillo', full_name: 'Remedios O. Castillo', dob: '1983-09-17', gender: 'Female', civil_status: 'Married', occupation: 'Office Clerk', citizenship: 'Filipino', is_voter: 1, contact: '0995 224 6631', email: 'remedios.castillo@email.com', household_no: 'HH-00058', avatar_path: '', purok: 'Purok 3', is_household_head: 1, household_members: 4, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 18, resident_code: 'RS-00797', first_name: 'Danilo', middle_initial: 'R.', last_name: 'Ilagan', full_name: 'Danilo R. Ilagan', dob: '1990-11-29', gender: 'Male', civil_status: 'Single', occupation: 'Tricycle Driver', citizenship: 'Filipino', is_voter: 0, contact: '0917 889 3320', email: 'danilo.ilagan@email.com', household_no: 'HH-00047', avatar_path: '', purok: 'Purok 4', is_household_head: 1, household_members: 2, status: 'Moved Out', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 19, resident_code: 'RS-00796', first_name: 'Perlita', middle_initial: 'C.', last_name: 'Salazar', full_name: 'Perlita C. Salazar', dob: '1966-02-05', gender: 'Female', civil_status: 'Widowed', occupation: 'Dressmaker', citizenship: 'Filipino', is_voter: 1, contact: '0928 556 1189', email: 'perlita.salazar@email.com', household_no: 'HH-00039', avatar_path: '', purok: 'Purok 1', is_household_head: 1, household_members: 3, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 20, resident_code: 'RS-00795', first_name: 'Rogelio', middle_initial: 'H.', last_name: 'Buenaventura', full_name: 'Rogelio H. Buenaventura', dob: '1977-06-19', gender: 'Male', civil_status: 'Married', occupation: 'Electrician', citizenship: 'Filipino', is_voter: 1, contact: '0917 220 4456', email: 'rogelio.buenaventura@email.com', household_no: 'HH-00032', avatar_path: '', purok: 'Purok 2', is_household_head: 1, household_members: 4, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 21, resident_code: 'RS-00794', first_name: 'Adoracion', middle_initial: 'B.', last_name: 'Vergara', full_name: 'Adoracion B. Vergara', dob: '2001-04-12', gender: 'Female', civil_status: 'Single', occupation: 'Nurse', citizenship: 'Filipino', is_voter: 1, contact: '0908 778 9921', email: 'adoracion.vergara@email.com', household_no: 'HH-00025', avatar_path: '', purok: 'Purok 3', is_household_head: 1, household_members: 3, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 22, resident_code: 'RS-00793', first_name: 'Ernesto', middle_initial: 'T.', last_name: 'Padilla', full_name: 'Ernesto T. Padilla', dob: '1972-08-24', gender: 'Male', civil_status: 'Married', occupation: 'Security Officer', citizenship: 'Filipino', is_voter: 1, contact: '0995 331 2264', email: 'ernesto.padilla@email.com', household_no: 'HH-00018', avatar_path: '', purok: 'Purok 4', is_household_head: 1, household_members: 5, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' },
        { id: 23, resident_code: 'RS-00792', first_name: 'Concepcion', middle_initial: 'G.', last_name: 'Rivera', full_name: 'Concepcion G. Rivera', dob: '1964-12-02', gender: 'Female', civil_status: 'Widowed', occupation: 'Vendor', citizenship: 'Filipino', is_voter: 0, contact: '0917 445 8873', email: 'concepcion.rivera@email.com', household_no: 'HH-00011', avatar_path: '', purok: 'Purok 1', is_household_head: 1, household_members: 2, status: 'Active', portal_pin: '1234', created_at: '2026-11-01T08:00:00Z' }
      ],
      certificate_requests: [
        { id: 1, request_code: 'CR-1042', control_no: 'BSI-2026-1042', resident_code: 'RS-00811', name_override: null, cert_type: 'Barangay Clearance', purpose: 'Employment requirement', copies: 1, valid_until: 'December 31, 2026', release_date: '2026-12-05', request_source: 'Citizen Portal', status: 'Approved', admin_remarks: 'Verified & signed. Ready for claiming at Window 1.', date_requested: '2026-11-28' },
        { id: 2, request_code: 'CR-1041', control_no: 'BSI-2026-1041', resident_code: 'RS-00810', name_override: null, cert_type: 'Certificate of Indigency', purpose: 'Medical and hospital financial assistance', copies: 1, valid_until: 'December 31, 2026', release_date: '2026-12-06', request_source: 'Citizen Portal', status: 'Pending', admin_remarks: '', date_requested: '2026-11-29' },
        { id: 3, request_code: 'CR-1040', control_no: 'BSI-2026-1040', resident_code: 'RS-00809', name_override: null, cert_type: 'Certificate of Residency', purpose: 'Bank account opening requirement', copies: 1, valid_until: 'December 31, 2026', release_date: '2026-12-02', request_source: 'Walk-In', status: 'Approved', admin_remarks: 'Issued at Barangay Hall.', date_requested: '2026-11-25' },
        { id: 4, request_code: 'CR-1039', control_no: 'BSI-2026-1039', resident_code: 'RS-00808', name_override: null, cert_type: 'Business Clearance', purpose: 'Sari-sari store renewal permit', copies: 1, valid_until: 'December 31, 2026', release_date: '2026-12-01', request_source: 'Citizen Portal', status: 'Rejected', admin_remarks: 'Please attach DTI Business Name Registration first.', date_requested: '2026-11-24' },
        { id: 5, request_code: 'CR-1038', control_no: 'BSI-2026-1038', resident_code: 'RS-00812', name_override: null, cert_type: 'Barangay Clearance', purpose: 'PRC License renewal requirement', copies: 1, valid_until: 'December 31, 2026', release_date: '2026-12-06', request_source: 'Citizen Portal', status: 'Pending', admin_remarks: '', date_requested: '2026-11-29' },
        { id: 6, request_code: 'CR-1037', control_no: 'BSI-2026-1037', resident_code: 'RS-00807', name_override: null, cert_type: 'Certificate of Good Moral Character', purpose: 'Scholarship application requirement', copies: 1, valid_until: 'December 31, 2026', release_date: '2026-11-27', request_source: 'Walk-In', status: 'Approved', admin_remarks: 'Released to applicant.', date_requested: '2026-11-20' },
        { id: 7, request_code: 'CR-1036', control_no: 'BSI-2026-1036', resident_code: 'RS-00806', name_override: null, cert_type: 'Certificate of No Objection', purpose: 'Home renovation permit', copies: 1, valid_until: 'December 31, 2026', release_date: '2026-12-04', request_source: 'Citizen Portal', status: 'Pending', admin_remarks: '', date_requested: '2026-11-27' },
        { id: 8, request_code: 'CR-1035', control_no: 'BSI-2026-1035', resident_code: 'RS-00805', name_override: null, cert_type: 'Barangay Clearance', purpose: 'NBI Clearance requirement', copies: 1, valid_until: 'December 31, 2026', release_date: '2026-11-25', request_source: 'Walk-In', status: 'Approved', admin_remarks: 'Released.', date_requested: '2026-11-18' },
        { id: 9, request_code: 'CR-1034', control_no: 'BSI-2026-1034', resident_code: 'RS-00804', name_override: null, cert_type: 'Certificate of Residency', purpose: 'Postal ID application', copies: 1, valid_until: 'December 31, 2026', release_date: '2026-12-03', request_source: 'Walk-In', status: 'Pending', admin_remarks: '', date_requested: '2026-11-26' },
        { id: 10, request_code: 'CR-1033', control_no: 'BSI-2026-1033', resident_code: 'RS-00803', name_override: null, cert_type: 'Certificate of Indigency', purpose: 'DSWD Educational Assistance', copies: 1, valid_until: 'December 31, 2026', release_date: '2026-11-22', request_source: 'Walk-In', status: 'Approved', admin_remarks: 'Released.', date_requested: '2026-11-15' },
        { id: 11, request_code: 'CR-1032', control_no: 'BSI-2026-1032', resident_code: 'RS-00812', name_override: null, cert_type: 'Certificate of Residency', purpose: 'Pag-IBIG Loyalty Card Plus requirement', copies: 1, valid_until: 'December 31, 2026', release_date: '2026-11-19', request_source: 'Citizen Portal', status: 'Approved', admin_remarks: 'Claimed on Nov 14, 2026.', date_requested: '2026-11-12' }
      ],
      blotter_records: [
        { id: 1, blotter_code: 'BLT-0231', resident_code: 'RS-00812', complainant: 'Maria C. Santos', respondent: 'Unidentified Karaoke Group (Purok 3)', incident_type: 'Noise Complaint', incident_location: 'Purok 3, Sampaloc I', narrative: 'Loud videoke past 11:30 PM on weeknights disturbing nearby households.', filing_source: 'Citizen Portal', status: 'Pending', resolution_notes: 'Scheduled for Barangay Tanod patrol inspection tonight.', date_filed: '2026-11-29' },
        { id: 2, blotter_code: 'BLT-0230', resident_code: null, complainant: 'Rico Fernandez', respondent: 'Unknown Individual', incident_type: 'Theft', incident_location: 'Purok 2 Alleyway', narrative: 'Missing bicycle parked outside residence gate around 4:00 AM.', filing_source: 'Walk-In', status: 'Ongoing', resolution_notes: 'Reviewing Purok 2 CCTV footage with Kagawad Danilo Ramos.', date_filed: '2026-11-24' },
        { id: 3, blotter_code: 'BLT-0229', resident_code: null, complainant: 'Grace Dimaano', respondent: 'Former Tenant', incident_type: 'Property Dispute', incident_location: 'Purok 1, Sampaloc I', narrative: 'Unsettled utility bills and minor gate repair disagreement.', filing_source: 'Walk-In', status: 'Resolved', resolution_notes: 'Amicably settled before Lupon Tagapamayapa.', date_filed: '2026-11-20' },
        { id: 4, blotter_code: 'BLT-0228', resident_code: null, complainant: 'Mark Villanueva', respondent: 'Delivery Rider', incident_type: 'Physical Altercation', incident_location: 'Main Road, Purok 4', narrative: 'Traffic right-of-way dispute escalating into minor scuffle.', filing_source: 'Walk-In', status: 'Endorsed to Police', resolution_notes: 'Issued Certificate to File Action (CFA) to PNP Dasmariñas.', date_filed: '2026-11-18' }
      ],
      announcements: [
        { id: 1, title: 'Free Anti-Rabies Vaccination & Pet Registration Drive', category: 'Health & Safety', content: "All pet owners in Puroks 1–4 are invited to the Barangay Sampaloc I Covered Court this Saturday from 8:00 AM to 12:00 NN. Please bring your pet's previous vaccination card.", is_pinned: 1, posted_by: 'Hon. Roberto M. Villamor', created_at: '2026-11-25T08:00:00Z' },
        { id: 2, title: 'Online Certificate Requesting Now Available 24/7', category: 'Advisory', content: 'Residents can now submit requests for Barangay Clearance, Certificate of Residency, and Certificate of Indigency online via the Citizen e-Services Portal before picking up at the Barangay Hall.', is_pinned: 1, posted_by: 'Russell Ivan S. Lopez', created_at: '2026-11-24T08:00:00Z' },
        { id: 3, title: 'Scheduled Water Interruption Notice — Purok 2 & Purok 3', category: 'Public Notice', content: 'Dasmariñas Water District will conduct pipeline maintenance on December 3, 2026 from 9:00 AM to 4:00 PM. Please store sufficient water ahead of time.', is_pinned: 0, posted_by: 'Juan D. Reyes', created_at: '2026-11-23T08:00:00Z' },
        { id: 4, title: 'Senior Citizen & PWD Social Pension Payout Schedule', category: 'Community Event', content: 'Distribution will take place at the Barangay Multi-Purpose Hall. Bring your Senior Citizen / PWD ID and two photocopies.', is_pinned: 0, posted_by: 'Cristina A. Lopez', created_at: '2026-11-22T08:00:00Z' }
      ],
      resident_documents: [],
      activity_logs: [
        { id: 1, actor_name: 'Maria C. Santos', actor_role: 'Citizen', title: 'Online certificate request submitted', detail: 'Barangay Clearance (CR-1038) via Citizen Portal', module: 'Certificates', created_at: '2026-11-29T09:00:00Z' },
        { id: 2, actor_name: 'Maria C. Santos', actor_role: 'Citizen', title: 'Online blotter report filed', detail: 'Noise Complaint (BLT-0231) via Citizen Portal', module: 'Blotter', created_at: '2026-11-29T09:10:00Z' },
        { id: 3, actor_name: 'Juan D. Reyes', actor_role: 'Secretary', title: 'Certificate request approved', detail: 'CR-1042 — Ramon B. Cruz', module: 'Certificates', created_at: '2026-11-28T14:00:00Z' },
        { id: 4, actor_name: 'Russell Ivan S. Lopez', actor_role: 'Administrator', title: 'System initialized', detail: 'Static HTML + Supabase Bridge ready', module: 'System', created_at: '2026-11-28T08:00:00Z' }
      ]
    };
  }

  function loadLocalDb() {
    try {
      const raw = localStorage.getItem(LS_DB_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    const seed = getSeedData();
    localStorage.setItem(LS_DB_KEY, JSON.stringify(seed));
    return seed;
  }
  function saveLocalDb(db) {
    localStorage.setItem(LS_DB_KEY, JSON.stringify(db));
  }

  // ==================== UNIFIED DATA LAYER ====================
  async function dbSelect(table) {
    if (USE_SUPABASE) {
      const { data, error } = await sb.from(table).select('*');
      if (error) throw new Error(error.message);
      return data || [];
    }
    return [...(loadLocalDb()[table] || [])];
  }

  async function dbInsert(table, row) {
    if (USE_SUPABASE) {
      const { data, error } = await sb.from(table).insert(row).select().single();
      if (error) throw new Error(error.message);
      return data;
    }
    const db = loadLocalDb();
    const list = db[table] || [];
    const nextId = list.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1;
    const newRow = { id: nextId, created_at: new Date().toISOString(), ...row };
    list.push(newRow);
    db[table] = list;
    saveLocalDb(db);
    return newRow;
  }

  async function dbUpdate(table, matchCol, matchVal, patch) {
    if (USE_SUPABASE) {
      const { data, error } = await sb.from(table).update(patch).eq(matchCol, matchVal).select();
      if (error) throw new Error(error.message);
      return data && data[0] ? data[0] : null;
    }
    const db = loadLocalDb();
    const list = db[table] || [];
    let updated = null;
    for (let i = 0; i < list.length; i++) {
      if (String(list[i][matchCol]) === String(matchVal)) {
        list[i] = { ...list[i], ...patch };
        updated = list[i];
      }
    }
    db[table] = list;
    saveLocalDb(db);
    return updated;
  }

  async function dbDelete(table, matchCol, matchVal) {
    if (USE_SUPABASE) {
      const { error } = await sb.from(table).delete().eq(matchCol, matchVal);
      if (error) throw new Error(error.message);
      return true;
    }
    const db = loadLocalDb();
    db[table] = (db[table] || []).filter((r) => String(r[matchCol]) !== String(matchVal));
    saveLocalDb(db);
    return true;
  }

  async function logActivity(actorName, actorRole, title, detail = '', moduleName = 'System') {
    try {
      await dbInsert('activity_logs', {
        actor_name: actorName || 'System',
        actor_role: actorRole || 'Staff',
        title,
        detail,
        module: moduleName
      });
    } catch {}
  }

  function makeResponse(payload, status = 200) {
    return new Response(JSON.stringify(payload), {
      status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    });
  }

  async function parseBody(init) {
    if (!init || !init.body) return { data: {}, formData: null };
    if (init.body instanceof FormData) {
      const obj = {};
      for (const [k, v] of init.body.entries()) {
        if (!(v instanceof File)) obj[k] = v;
      }
      return { data: obj, formData: init.body };
    }
    if (typeof init.body === 'string') {
      try { return { data: JSON.parse(init.body), formData: null }; } catch { return { data: {}, formData: null }; }
    }
    return { data: {}, formData: null };
  }

  // ==================== API ROUTE HANDLERS ====================
  async function handleAdvisories(params) {
    let limit = parseInt(params.get('limit') || '6', 10);
    if (isNaN(limit) || limit < 1) limit = 6;
    if (limit > 50) limit = 50;
    const category = (params.get('category') || '').trim();
    const all = await dbSelect('announcements');
    all.sort((a, b) => (Number(b.is_pinned) - Number(a.is_pinned)) || (Number(b.id) - Number(a.id)));
    const filtered = category ? all.filter((a) => a.category === category) : all;
    const rows = filtered.slice(0, limit).map((a) => ({
      ...a,
      posted_at: a.created_at || new Date().toISOString()
    }));
    return makeResponse({ ok: true, advisories: rows, shown_limit: limit, total_count: all.length });
  }

  async function handleAuth(action, params, data) {
    async function sendEmailOtp(user) {
      const pubKey = (window.EMAILJS_PUBLIC_KEY || '').trim();
      const svcId = (window.EMAILJS_SERVICE_ID || '').trim();
      const tplId = (window.EMAILJS_TEMPLATE_ID || '').trim();
      if (!pubKey || !svcId || !tplId || !window.emailjs) {
        throw new Error('EmailJS is not configured. Add your EmailJS keys in assets/js/supabase-config.js.');
      }
      if (!user.email) {
        throw new Error('No email address is set on this staff account.');
      }
      const otp = String(Math.floor(100000 + Math.random() * 900000));
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

      await dbUpdate('staff_users', 'id', user.id, {
        email_otp_hash: otp,
        email_otp_expires_at: expiresAt,
        email_otp_attempts: 0
      });

      window.emailjs.init({ publicKey: pubKey });
      await window.emailjs.send(svcId, tplId, {
        to_email: user.email,
        to_name: user.full_name || user.username,
        otp_code: otp
      });

      return { email_otp_hash: otp, email_otp_expires_at: expiresAt };
    }

    if (action === 'staff_login') {
      const username = String(data.username || '').trim();
      const password = String(data.password || '');
      if (!username || !password) return makeResponse({ ok: false, error: 'Please enter both username and password.' }, 400);
      const users = await dbSelect('staff_users');
      const user = users.find((u) => String(u.username).toLowerCase() === username.toLowerCase());
      if (!user || String(user.password) !== password) {
        return makeResponse({ ok: false, error: 'Invalid staff username or password.' }, 401);
      }
      if (user.status !== 'Active') {
        return makeResponse({ ok: false, error: 'This staff account is disabled. Contact the administrator.' }, 403);
      }
      const lastLogin = nowTimeLabel();
      await dbUpdate('staff_users', 'id', user.id, { last_login: lastLogin });
      const cleanUser = { ...user, last_login: lastLogin };
      delete cleanUser.password;

      if (Number(user.mfa_enabled) === 1 && user.mfa_method && user.mfa_method !== 'none') {
        if (user.mfa_method === 'email' || user.mfa_method === 'both') {
          try {
            const otpData = await sendEmailOtp(cleanUser);
            cleanUser.email_otp_hash = otpData.email_otp_hash;
            cleanUser.email_otp_expires_at = otpData.email_otp_expires_at;
          } catch (err) {
            return makeResponse({ ok: false, error: err.message || 'Could not send Email OTP.' }, 500);
          }
        }
        setSession(LS_PENDING_MFA_KEY, cleanUser);
        return makeResponse({ ok: true, mfa_required: true, mfa_method: user.mfa_method, redirect: 'verify_mfa.html' });
      }
      setSession(LS_STAFF_KEY, cleanUser);
      await logActivity(cleanUser.full_name, cleanUser.role, 'Signed in to Admin Portal', cleanUser.position, 'Authentication');
      return makeResponse({ ok: true, redirect: 'admin.html', user: cleanUser });
    }

    if (action === 'resend_email_otp') {
      const pending = getSession(LS_PENDING_MFA_KEY);
      if (!pending) return makeResponse({ ok: false, error: 'Session expired. Please sign in again.' }, 401);
      try {
        const otpData = await sendEmailOtp(pending);
        pending.email_otp_hash = otpData.email_otp_hash;
        pending.email_otp_expires_at = otpData.email_otp_expires_at;
        setSession(LS_PENDING_MFA_KEY, pending);
        return makeResponse({ ok: true });
      } catch (err) {
        return makeResponse({ ok: false, error: err.message || 'Failed to resend Email OTP.' }, 500);
      }
    }

    if (action === 'citizen_login') {
      const identifier = String(data.identifier || '').trim();
      const pin = String(data.pin || '').trim();
      if (!identifier || !pin) return makeResponse({ ok: false, error: 'Enter your Resident ID (e.g., RS-00812) or Email and your PIN/Password.' }, 400);
      const residents = await dbSelect('residents');
      const res = residents.find(
        (r) => String(r.resident_code).toLowerCase() === identifier.toLowerCase() || String(r.email).toLowerCase() === identifier.toLowerCase()
      );
      if (!res || String(res.portal_pin) !== pin) {
        return makeResponse({ ok: false, error: 'Invalid Resident ID/Email or Portal PIN.' }, 401);
      }
      if (res.status === 'Archived') {
        return makeResponse({ ok: false, error: 'This resident profile is archived. Please visit the Barangay Hall.' }, 403);
      }
      const clean = { ...res };
      delete clean.portal_pin;
      setSession(LS_CITIZEN_KEY, clean);
      await logActivity(clean.full_name, 'Citizen', 'Signed in to Citizen e-Services', clean.resident_code, 'Citizen Portal');
      return makeResponse({ ok: true, redirect: 'citizen.html', resident: clean });
    }

    if (action === 'citizen_register') {
      const firstName = normalizeSpaces(data.first_name);
      const mi = formatMi(data.middle_initial);
      const lastName = normalizeSpaces(data.last_name);
      const email = String(data.email || '').trim();
      const pin = String(data.pin || '').trim();
      if (!firstName || !lastName || !email || pin.length < 4) {
        return makeResponse({ ok: false, error: 'Please complete all required registration fields.' }, 400);
      }
      const residents = await dbSelect('residents');
      if (residents.some((r) => String(r.email).toLowerCase() === email.toLowerCase())) {
        return makeResponse({ ok: false, error: 'An account with this email already exists. Try signing in instead.' }, 409);
      }
      const maxRes = residents.reduce((m, r) => Math.max(m, parseInt(String(r.resident_code || '').replace(/\D/g, ''), 10) || 0), 814);
      const residentCode = 'RS-' + String(maxRes + 1).padStart(5, '0');
      const hhRaw = String(data.household_no || '').trim();
      let householdNo = '';
      let isHead = 1;
      if (hhRaw) {
        householdNo = hhRaw.toUpperCase().startsWith('HH-') ? hhRaw.toUpperCase() : 'HH-' + hhRaw;
        const exists = residents.some((r) => r.household_no === householdNo);
        isHead = exists ? (data.is_household_head ? 1 : 0) : 1;
      } else {
        const maxHh = residents.reduce((m, r) => Math.max(m, parseInt(String(r.household_no || '').replace(/\D/g, ''), 10) || 0), 231);
        householdNo = 'HH-' + String(maxHh + 1).padStart(5, '0');
      }
      const fullName = composeFullName(firstName, mi, lastName);
      const created = await dbInsert('residents', {
        resident_code: residentCode,
        first_name: firstName,
        middle_initial: mi,
        last_name: lastName,
        full_name: fullName,
        dob: data.dob || null,
        gender: data.gender || 'Male',
        civil_status: data.civil_status || 'Single',
        occupation: normalizeSpaces(data.occupation),
        citizenship: 'Filipino',
        is_voter: 1,
        contact: formatPhMobile(data.contact),
        email,
        household_no: householdNo,
        avatar_path: '',
        purok: data.purok || 'Purok 1',
        is_household_head: isHead,
        household_members: 1,
        status: 'Active',
        portal_pin: pin
      });
      const clean = { ...created };
      delete clean.portal_pin;
      setSession(LS_CITIZEN_KEY, clean);
      await logActivity(fullName, 'Citizen', 'New resident registered online', `${residentCode} · ${householdNo} (${clean.purok})`, 'Residents');
      return makeResponse({ ok: true, redirect: 'citizen.html', resident: clean });
    }

    if (action === 'verify_certificate') {
      const code = String(params.get('code') || data.code || '').trim().toUpperCase();
      if (!code) return makeResponse({ ok: false, error: 'Please enter a Control Number or Request ID.' }, 400);
      const certs = await dbSelect('certificate_requests');
      const residents = await dbSelect('residents');
      const cert = certs.find(
        (c) => String(c.control_no || '').toUpperCase() === code || String(c.request_code || '').toUpperCase() === code
      );
      if (!cert) return makeResponse({ ok: false, error: `No certificate found matching "${code}".` }, 404);
      const res = residents.find((r) => r.resident_code === cert.resident_code);
      return makeResponse({
        ok: true,
        certificate: {
          ...cert,
          resident_name: res ? res.full_name : (cert.name_override || 'Unknown'),
          purok: res ? res.purok : 'Sampaloc I'
        }
      });
    }

    return makeResponse({ ok: false, error: 'Unknown auth action.' }, 400);
  }

  async function handleCitizen(action, params, data, formData) {
    const sess = getSession(LS_CITIZEN_KEY);
    if (!sess) return makeResponse({ ok: false, error: 'Unauthorized. Please log in to the Citizen Portal.' }, 401);

    const residents = await dbSelect('residents');
    const resident = residents.find((r) => r.resident_code === sess.resident_code);
    if (!resident) {
      setSession(LS_CITIZEN_KEY, null);
      return makeResponse({ ok: false, error: 'Resident record not found.' }, 404);
    }
    const cleanRes = { ...resident };
    delete cleanRes.portal_pin;
    setSession(LS_CITIZEN_KEY, cleanRes);

    if (action === 'dashboard') {
      const household_members = residents
        .filter((r) => r.household_no === cleanRes.household_no)
        .sort((a, b) => (Number(b.is_household_head) - Number(a.is_household_head)) || (Number(a.id) - Number(b.id)));
      const certificates = (await dbSelect('certificate_requests'))
        .filter((c) => c.resident_code === cleanRes.resident_code)
        .sort((a, b) => Number(b.id) - Number(a.id));
      const blotters = (await dbSelect('blotter_records'))
        .filter((b) => b.resident_code === cleanRes.resident_code || String(b.complainant || '').toLowerCase() === String(cleanRes.full_name || '').toLowerCase())
        .sort((a, b) => Number(b.id) - Number(a.id));
      const announcements = (await dbSelect('announcements'))
        .sort((a, b) => (Number(b.is_pinned) - Number(a.is_pinned)) || (Number(b.id) - Number(a.id)))
        .slice(0, 10);
      const documents = (await dbSelect('resident_documents'))
        .filter((d) => d.resident_code === cleanRes.resident_code)
        .sort((a, b) => Number(b.id) - Number(a.id));
      return makeResponse({ ok: true, resident: cleanRes, household_members, certificates, blotters, announcements, documents });
    }

    if (action === 'request_certificate') {
      const certs = await dbSelect('certificate_requests');
      const maxNum = certs.reduce((m, c) => Math.max(m, parseInt(String(c.request_code || '').replace(/\D/g, ''), 10) || 0), 1042);
      const nextNum = maxNum + 1;
      const reqCode = `CR-${nextNum}`;
      const controlNo = `BSI-${new Date().getFullYear()}-${nextNum}`;
      await dbInsert('certificate_requests', {
        request_code: reqCode,
        control_no: controlNo,
        resident_code: cleanRes.resident_code,
        cert_type: data.cert_type || 'Barangay Clearance',
        purpose: normalizeSpaces(data.purpose || 'Personal requirement'),
        copies: Math.max(1, Math.min(5, parseInt(data.copies || 1, 10) || 1)),
        valid_until: formatLongDate(data.valid_until),
        release_date: data.release_date || addDaysIso(7),
        request_source: 'Citizen Portal',
        status: 'Pending',
        admin_remarks: '',
        date_requested: todayIso()
      });
      await logActivity(cleanRes.full_name, 'Citizen', 'Online certificate request submitted', `${data.cert_type} (${reqCode}) via Citizen Portal`, 'Certificates');
      return makeResponse({ ok: true, request_code: reqCode, control_no: controlNo });
    }

    if (action === 'file_blotter') {
      const blotters = await dbSelect('blotter_records');
      const maxNum = blotters.reduce((m, b) => Math.max(m, parseInt(String(b.blotter_code || '').replace(/\D/g, ''), 10) || 0), 231);
      const blotterCode = 'BLT-' + String(maxNum + 1).padStart(4, '0');
      await dbInsert('blotter_records', {
        blotter_code: blotterCode,
        resident_code: cleanRes.resident_code,
        complainant: cleanRes.full_name,
        respondent: normalizeSpaces(data.respondent) || 'To be identified',
        incident_type: data.incident_type || 'Noise Complaint',
        incident_location: normalizeSpaces(data.incident_location || cleanRes.purok),
        narrative: normalizeSpaces(data.narrative),
        filing_source: 'Citizen Portal',
        status: 'Pending',
        resolution_notes: '',
        date_filed: todayIso()
      });
      await logActivity(cleanRes.full_name, 'Citizen', 'Online blotter concern filed', `${data.incident_type} (${blotterCode}) via Citizen Portal`, 'Blotter');
      return makeResponse({ ok: true, blotter_code: blotterCode });
    }

    if (action === 'upload_avatar') {
      const file = formData ? formData.get('avatar') : null;
      if (!file || !(file instanceof File)) return makeResponse({ ok: false, error: 'No profile photo selected.' }, 400);
      const dataUrl = await fileToDataUrl(file);
      await dbUpdate('residents', 'resident_code', cleanRes.resident_code, { avatar_path: dataUrl });
      cleanRes.avatar_path = dataUrl;
      setSession(LS_CITIZEN_KEY, cleanRes);
      await logActivity(cleanRes.full_name, 'Citizen', 'Updated resident profile photo', cleanRes.resident_code, 'Residents');
      return makeResponse({ ok: true, avatar_path: dataUrl });
    }

    if (action === 'update_profile') {
      const patch = {
        contact: formatPhMobile(data.contact),
        email: String(data.email || '').trim(),
        occupation: normalizeSpaces(data.occupation),
        civil_status: data.civil_status || cleanRes.civil_status
      };
      if (data.new_pin && String(data.new_pin).trim().length >= 4) {
        patch.portal_pin = String(data.new_pin).trim();
      }
      await dbUpdate('residents', 'resident_code', cleanRes.resident_code, patch);
      const updated = { ...cleanRes, ...patch };
      delete updated.portal_pin;
      setSession(LS_CITIZEN_KEY, updated);
      await logActivity(cleanRes.full_name, 'Citizen', 'Updated resident contact details', cleanRes.resident_code, 'Residents');
      return makeResponse({ ok: true });
    }

    if (action === 'upload_pdf') {
      const file = formData ? formData.get('pdf_file') : null;
      if (!file || !(file instanceof File)) return makeResponse({ ok: false, error: 'Please select a PDF file to upload.' }, 400);
      const dataUrl = await fileToDataUrl(file);
      const docs = await dbSelect('resident_documents');
      const nextId = docs.reduce((m, d) => Math.max(m, Number(d.id) || 0), 0) + 1;
      const docCode = `DOC-${new Date().getFullYear()}-${String(nextId).padStart(4, '0')}`;
      await dbInsert('resident_documents', {
        doc_code: docCode,
        resident_code: cleanRes.resident_code,
        doc_category: data.doc_category || 'Valid ID',
        doc_label: normalizeSpaces(data.doc_label || file.name),
        id_number: normalizeSpaces(data.id_number),
        expires_on: data.expires_on || null,
        original_filename: file.name || `${docCode}.pdf`,
        stored_filename: `${docCode}.pdf`,
        file_data_url: dataUrl,
        file_size_bytes: file.size || 0,
        verification_status: 'Pending Verification',
        admin_notes: '',
        uploaded_at: new Date().toISOString()
      });
      await logActivity(cleanRes.full_name, 'Citizen', 'Uploaded PDF to personal vault', `${data.doc_category} — ${data.doc_label} (${docCode})`, 'Residents');
      return makeResponse({ ok: true, doc_code: docCode });
    }

    if (action === 'delete_pdf') {
      const docId = parseInt(data.id || params.get('id') || '0', 10);
      await dbDelete('resident_documents', 'id', docId);
      await logActivity(cleanRes.full_name, 'Citizen', 'Removed PDF from personal vault', `Doc #${docId}`, 'Residents');
      return makeResponse({ ok: true });
    }

    return makeResponse({ ok: false, error: 'Unknown citizen action.' }, 400);
  }

  async function handleAdmin(action, params, data, formData) {
    const sess = getSession(LS_STAFF_KEY);
    if (!sess) return makeResponse({ ok: false, error: 'Unauthorized. Staff session required.' }, 401);

    const staffList = await dbSelect('staff_users');
    const staff = staffList.find((u) => Number(u.id) === Number(sess.id)) || sess;
    const cleanStaff = { ...staff };
    delete cleanStaff.password;
    setSession(LS_STAFF_KEY, cleanStaff);

    if (action === 'bootstrap') {
      const residents = (await dbSelect('residents')).sort((a, b) => Number(b.id) - Number(a.id));
      const resMap = Object.fromEntries(residents.map((r) => [r.resident_code, r]));
      const certificates = (await dbSelect('certificate_requests'))
        .sort((a, b) => Number(b.id) - Number(a.id))
        .map((c) => ({
          ...c,
          resident_name: (resMap[c.resident_code] && resMap[c.resident_code].full_name) || c.name_override || 'Unknown Resident',
          purok: (resMap[c.resident_code] && resMap[c.resident_code].purok) || 'Sampaloc I',
          resident_civil: (resMap[c.resident_code] && resMap[c.resident_code].civil_status) || 'Single'
        }));
      const blotters = (await dbSelect('blotter_records')).sort((a, b) => Number(b.id) - Number(a.id));
      const announcements = (await dbSelect('announcements')).sort((a, b) => (Number(b.is_pinned) - Number(a.is_pinned)) || (Number(b.id) - Number(a.id)));
      const users = staffList.sort((a, b) => Number(a.id) - Number(b.id)).map((u) => { const c = { ...u }; delete c.password; return c; });
      const logs = (await dbSelect('activity_logs')).sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 150);
      const resident_documents = (await dbSelect('resident_documents')).sort((a, b) => Number(b.id) - Number(a.id));
      return makeResponse({ ok: true, current_user: cleanStaff, residents, certificates, blotters, announcements, users, logs, resident_documents });
    }

    if (action === 'resident_profile') {
      const code = params.get('code') || data.code || '';
      const residents = await dbSelect('residents');
      const r = residents.find((x) => x.resident_code === code);
      if (!r) return makeResponse({ ok: false, error: 'Resident not found.' }, 404);
      const family = residents.filter((x) => x.household_no === r.household_no);
      const cert_history = (await dbSelect('certificate_requests')).filter((c) => c.resident_code === code).sort((a, b) => Number(b.id) - Number(a.id));
      return makeResponse({ ok: true, resident: r, family, cert_history });
    }

    if (action === 'save_resident') {
      const residents = await dbSelect('residents');
      const code = String(data.resident_code || '').trim();
      const firstName = normalizeSpaces(data.first_name);
      const mi = formatMi(data.middle_initial);
      const lastName = normalizeSpaces(data.last_name);
      const fullName = composeFullName(firstName, mi, lastName);
      const hhRaw = String(data.household_num || data.household_no || '').trim();
      const householdNo = hhRaw ? (hhRaw.toUpperCase().startsWith('HH-') ? hhRaw.toUpperCase() : 'HH-' + hhRaw.padStart(5, '0')) : 'HH-00232';

      const payload = {
        first_name: firstName,
        middle_initial: mi,
        last_name: lastName,
        full_name: fullName,
        dob: data.dob || null,
        gender: data.gender || 'Male',
        civil_status: data.civil_status || 'Single',
        occupation: normalizeSpaces(data.occupation),
        citizenship: normalizeSpaces(data.citizenship || 'Filipino'),
        is_voter: Number(data.is_voter) ? 1 : 0,
        contact: formatPhMobile(data.contact),
        email: String(data.email || '').trim(),
        household_no: householdNo,
        purok: data.purok || 'Purok 1',
        is_household_head: Number(data.is_household_head) ? 1 : 0,
        household_members: parseInt(data.household_members || 1, 10) || 1
      };

      if (code) {
        await dbUpdate('residents', 'resident_code', code, payload);
        await logActivity(cleanStaff.full_name, cleanStaff.role, 'Updated resident record', `${fullName} (${code})`, 'Residents');
        return makeResponse({ ok: true, resident_code: code });
      } else {
        const maxNum = residents.reduce((m, r) => Math.max(m, parseInt(String(r.resident_code || '').replace(/\D/g, ''), 10) || 0), 814);
        const newCode = 'RS-' + String(maxNum + 1).padStart(5, '0');
        await dbInsert('residents', { ...payload, resident_code: newCode, avatar_path: '', status: 'Active', portal_pin: '1234' });
        await logActivity(cleanStaff.full_name, cleanStaff.role, 'Added new resident', `${fullName} (${newCode})`, 'Residents');
        return makeResponse({ ok: true, resident_code: newCode });
      }
    }

    if (action === 'upload_resident_avatar') {
      const code = String(data.resident_code || '').trim();
      const file = formData ? formData.get('avatar') : null;
      if (!code || !file || !(file instanceof File)) return makeResponse({ ok: false, error: 'Missing resident code or image.' }, 400);
      const dataUrl = await fileToDataUrl(file);
      await dbUpdate('residents', 'resident_code', code, { avatar_path: dataUrl });
      return makeResponse({ ok: true, resident_code: code, avatar_path: dataUrl });
    }

    if (action === 'upload_staff_avatar') {
      const file = formData ? formData.get('avatar') : null;
      if (!file || !(file instanceof File)) return makeResponse({ ok: false, error: 'No image selected.' }, 400);
      const dataUrl = await fileToDataUrl(file);
      await dbUpdate('staff_users', 'id', cleanStaff.id, { avatar_path: dataUrl });
      cleanStaff.avatar_path = dataUrl;
      setSession(LS_STAFF_KEY, cleanStaff);
      return makeResponse({ ok: true, avatar_path: dataUrl });
    }

    if (action === 'toggle_resident_status') {
      const code = String(data.resident_code || '').trim();
      const status = String(data.status || 'Active');
      await dbUpdate('residents', 'resident_code', code, { status });
      await logActivity(cleanStaff.full_name, cleanStaff.role, 'Updated resident status', `${code} → ${status}`, 'Residents');
      return makeResponse({ ok: true, status });
    }

    if (action === 'create_certificate') {
      const certs = await dbSelect('certificate_requests');
      const maxNum = certs.reduce((m, c) => Math.max(m, parseInt(String(c.request_code || '').replace(/\D/g, ''), 10) || 0), 1042);
      const nextNum = maxNum + 1;
      const reqCode = `CR-${nextNum}`;
      const controlNo = `BSI-${new Date().getFullYear()}-${nextNum}`;
      await dbInsert('certificate_requests', {
        request_code: reqCode,
        control_no: controlNo,
        resident_code: data.resident_code || null,
        name_override: normalizeSpaces(data.name_override) || null,
        cert_type: data.cert_type || 'Barangay Clearance',
        purpose: normalizeSpaces(data.purpose || 'Personal requirement'),
        copies: parseInt(data.copies || 1, 10) || 1,
        valid_until: formatLongDate(data.valid_until),
        release_date: data.release_date || addDaysIso(7),
        request_source: 'Walk-In',
        status: data.status || 'Approved',
        admin_remarks: '',
        date_requested: todayIso()
      });
      await logActivity(cleanStaff.full_name, cleanStaff.role, 'Issued certificate', `${data.cert_type} (${reqCode})`, 'Certificates');
      return makeResponse({ ok: true, request_code: reqCode, control_no: controlNo });
    }

    if (action === 'update_certificate_status') {
      await dbUpdate('certificate_requests', 'request_code', data.request_code, {
        status: data.status,
        admin_remarks: normalizeSpaces(data.admin_remarks)
      });
      await logActivity(cleanStaff.full_name, cleanStaff.role, 'Updated certificate status', `${data.request_code} → ${data.status}`, 'Certificates');
      return makeResponse({ ok: true });
    }

    if (action === 'delete_certificate') {
      await dbDelete('certificate_requests', 'request_code', data.request_code);
      await logActivity(cleanStaff.full_name, cleanStaff.role, 'Deleted certificate record', data.request_code, 'Certificates');
      return makeResponse({ ok: true });
    }

    if (action === 'bulk_delete_certificates') {
      const codes = Array.isArray(data.request_codes) ? data.request_codes : [];
      for (const c of codes) await dbDelete('certificate_requests', 'request_code', c);
      await logActivity(cleanStaff.full_name, cleanStaff.role, 'Bulk deleted certificates', `${codes.length} record(s)`, 'Certificates');
      return makeResponse({ ok: true, deleted_count: codes.length });
    }

    if (action === 'save_blotter') {
      const blotters = await dbSelect('blotter_records');
      const maxNum = blotters.reduce((m, b) => Math.max(m, parseInt(String(b.blotter_code || '').replace(/\D/g, ''), 10) || 0), 231);
      const blotterCode = 'BLT-' + String(maxNum + 1).padStart(4, '0');
      const complainant = composeFullName(data.complainant_first, data.complainant_mi, data.complainant_last);
      await dbInsert('blotter_records', {
        blotter_code: blotterCode,
        resident_code: null,
        complainant,
        respondent: normalizeSpaces(data.respondent || 'To be identified'),
        incident_type: data.incident_type || 'Noise Complaint',
        incident_location: normalizeSpaces(data.incident_location || 'Barangay Sampaloc I'),
        narrative: normalizeSpaces(data.narrative),
        filing_source: 'Walk-In',
        status: 'Pending',
        resolution_notes: '',
        date_filed: todayIso()
      });
      await logActivity(cleanStaff.full_name, cleanStaff.role, 'Recorded walk-in blotter', `${blotterCode} — ${data.incident_type}`, 'Blotter');
      return makeResponse({ ok: true, blotter_code: blotterCode });
    }

    if (action === 'update_blotter_status') {
      await dbUpdate('blotter_records', 'blotter_code', data.blotter_code, {
        status: data.status,
        resolution_notes: normalizeSpaces(data.resolution_notes)
      });
      await logActivity(cleanStaff.full_name, cleanStaff.role, 'Updated blotter case', `${data.blotter_code} → ${data.status}`, 'Blotter');
      return makeResponse({ ok: true });
    }

    if (action === 'save_announcement') {
      await dbInsert('announcements', {
        title: normalizeSpaces(data.title),
        category: data.category || 'Advisory',
        content: normalizeSpaces(data.content),
        is_pinned: Number(data.is_pinned) ? 1 : 0,
        posted_by: cleanStaff.full_name
      });
      await logActivity(cleanStaff.full_name, cleanStaff.role, 'Published barangay advisory', normalizeSpaces(data.title), 'Announcements');
      return makeResponse({ ok: true });
    }

    if (action === 'update_announcement') {
      await dbUpdate('announcements', 'id', data.id, {
        title: normalizeSpaces(data.title),
        category: data.category || 'Advisory',
        content: normalizeSpaces(data.content),
        is_pinned: Number(data.is_pinned) ? 1 : 0
      });
      await logActivity(cleanStaff.full_name, cleanStaff.role, 'Updated barangay advisory', normalizeSpaces(data.title), 'Announcements');
      return makeResponse({ ok: true });
    }

    if (action === 'delete_announcement') {
      await dbDelete('announcements', 'id', data.id);
      await logActivity(cleanStaff.full_name, cleanStaff.role, 'Deleted barangay advisory', `ID #${data.id}`, 'Announcements');
      return makeResponse({ ok: true });
    }

    if (action === 'create_user') {
      const username = String(data.username || '').trim();
      if (staffList.some((u) => String(u.username).toLowerCase() === username.toLowerCase())) {
        return makeResponse({ ok: false, error: 'That username is already taken.' }, 409);
      }
      const maxNum = staffList.reduce((m, u) => Math.max(m, parseInt(String(u.user_code || '').replace(/\D/g, ''), 10) || 0), 5);
      const userCode = 'USR-' + String(maxNum + 1).padStart(3, '0');
      const fullName = composeFullName(data.first_name, data.middle_initial, data.last_name);
      await dbInsert('staff_users', {
        user_code: userCode,
        username,
        password: String(data.password || '1234'),
        first_name: normalizeSpaces(data.first_name),
        middle_initial: formatMi(data.middle_initial),
        last_name: normalizeSpaces(data.last_name),
        full_name: fullName,
        position: normalizeSpaces(data.position || 'Administrative Staff'),
        role: data.role || 'Staff',
        email: '',
        contact: '',
        avatar_path: '',
        status: 'Active',
        last_login: 'Never',
        mfa_enabled: 0,
        mfa_method: 'none'
      });
      await logActivity(cleanStaff.full_name, cleanStaff.role, 'Created staff account', `${fullName} (${userCode})`, 'Users');
      return makeResponse({ ok: true, user_code: userCode });
    }

    if (action === 'delete_user') {
      if (data.user_code === cleanStaff.user_code) {
        return makeResponse({ ok: false, error: 'You cannot delete your own active account.' }, 400);
      }
      await dbDelete('staff_users', 'user_code', data.user_code);
      await logActivity(cleanStaff.full_name, cleanStaff.role, 'Deleted staff account', data.user_code, 'Users');
      return makeResponse({ ok: true });
    }

    if (action === 'update_profile') {
      const fullName = composeFullName(data.first_name, data.middle_initial, data.last_name);
      const patch = {
        first_name: normalizeSpaces(data.first_name),
        middle_initial: formatMi(data.middle_initial),
        last_name: normalizeSpaces(data.last_name),
        full_name: fullName,
        position: data.position || cleanStaff.position,
        email: String(data.email || '').trim(),
        contact: formatPhMobile(data.contact)
      };
      await dbUpdate('staff_users', 'id', cleanStaff.id, patch);
      const updated = { ...cleanStaff, ...patch };
      setSession(LS_STAFF_KEY, updated);
      await logActivity(fullName, cleanStaff.role, 'Updated staff profile', updated.position, 'Settings');
      return makeResponse({ ok: true, user: updated });
    }

    if (action === 'change_password') {
      if (String(staff.password) !== String(data.current_password || '')) {
        return makeResponse({ ok: false, error: 'Current password is incorrect.' }, 400);
      }
      if (String(data.new_password || '') === String(data.current_password || '')) {
        return makeResponse({ ok: false, error: 'New password must be different from your current password.' }, 400);
      }
      await dbUpdate('staff_users', 'id', cleanStaff.id, { password: String(data.new_password) });
      await logActivity(cleanStaff.full_name, cleanStaff.role, 'Changed account password', cleanStaff.username, 'Settings');
      return makeResponse({ ok: true });
    }

    if (action === 'verify_resident_pdf') {
      await dbUpdate('resident_documents', 'id', data.id, {
        verification_status: data.verification_status || 'Verified',
        admin_notes: normalizeSpaces(data.admin_notes)
      });
      await logActivity(cleanStaff.full_name, cleanStaff.role, 'Reviewed resident PDF', `Doc #${data.id} → ${data.verification_status}`, 'Residents');
      return makeResponse({ ok: true });
    }

    if (action === 'save_mfa') {
      const method = data.mfa_method !== undefined ? data.mfa_method : (cleanStaff.mfa_method || 'none');
      const enabled = method === 'none' ? 0 : 1;
      const patch = {
        mfa_enabled: enabled,
        mfa_method: method,
        email: data.email !== undefined ? String(data.email).trim() : cleanStaff.email,
        contact: data.contact !== undefined ? formatPhMobile(data.contact) : cleanStaff.contact
      };
      if (data.totp_secret !== undefined) {
        patch.totp_secret = data.totp_secret;
      }
      await dbUpdate('staff_users', 'id', cleanStaff.id, patch);
      setSession(LS_STAFF_KEY, { ...cleanStaff, ...patch });
      return makeResponse({ ok: true, mfa_enabled: enabled, mfa_method: method, totp_secret: patch.totp_secret ?? cleanStaff.totp_secret });
    }

    return makeResponse({ ok: false, error: 'Unknown admin action.' }, 400);
  }

  // ==================== FETCH INTERCEPTOR ====================
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const urlStr = typeof input === 'string' ? input : (input && input.url ? input.url : '');
    if (urlStr.includes('api/advisories.php') || urlStr.includes('api/auth.php') || urlStr.includes('api/citizen.php') || urlStr.includes('api/admin.php')) {
      try {
        const u = new URL(urlStr, window.location.href);
        const { data, formData } = await parseBody(init);
        const action = u.searchParams.get('action') || data.action || '';
        if (u.pathname.endsWith('api/advisories.php')) return await handleAdvisories(u.searchParams);
        if (u.pathname.endsWith('api/auth.php')) return await handleAuth(action, u.searchParams, data);
        if (u.pathname.endsWith('api/citizen.php')) return await handleCitizen(action, u.searchParams, data, formData);
        if (u.pathname.endsWith('api/admin.php')) return await handleAdmin(action, u.searchParams, data, formData);
      } catch (err) {
        return makeResponse({ ok: false, error: err && err.message ? err.message : 'Bridge error.' }, 500);
      }
    }
    return nativeFetch(input, init);
  };

  // ==================== PDF VIEWER INTERCEPTOR ====================
  async function openStoredPdf(docId) {
    const docs = await dbSelect('resident_documents');
    const doc = docs.find((d) => Number(d.id) === Number(docId));
    if (!doc || !doc.file_data_url) {
      alert('PDF file not found.');
      return;
    }
    const res = await nativeFetch(doc.file_data_url);
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, '_blank', 'noopener');
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href*="resident_pdf.php"], a[href*="action=view_pdf"]');
    if (!a) return;
    e.preventDefault();
    const u = new URL(a.getAttribute('href'), window.location.href);
    const id = u.searchParams.get('id');
    if (id) openStoredPdf(id);
  });

  // ==================== PAGE HYDRATION & ROUTE GUARDS ====================
  const page = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();

  if (page === '' || page === 'index.html') {
    if (getSession(LS_STAFF_KEY)) { window.location.replace('admin.html'); return; }
    if (getSession(LS_CITIZEN_KEY)) { window.location.replace('citizen.html'); return; }
    document.addEventListener('DOMContentLoaded', async () => {
      const yEl = document.getElementById('gwYear');
      if (yEl) yEl.textContent = String(new Date().getFullYear());
      try {
        const [residents, certs] = await Promise.all([dbSelect('residents'), dbSelect('certificate_requests')]);
        const hhSet = new Set(residents.map((r) => r.household_no).filter(Boolean));
        const rEl = document.getElementById('gwMetricResidents');
        const hEl = document.getElementById('gwMetricHouseholds');
        const cEl = document.getElementById('gwMetricCerts');
        if (rEl) { rEl.dataset.target = String(residents.length); rEl.textContent = String(residents.length); }
        if (hEl) { hEl.dataset.target = String(hhSet.size); hEl.textContent = String(hhSet.size); }
        if (cEl) { cEl.dataset.target = String(certs.length); cEl.textContent = String(certs.length); }
      } catch {}
    });
  }

  if (page === 'citizen.html') {
    const cit = getSession(LS_CITIZEN_KEY);
    if (!cit) { window.location.replace('index.html'); return; }
    document.addEventListener('DOMContentLoaded', () => {
      const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
      setText('topCitName', cit.full_name || '');
      setText('topCitCode', `${cit.resident_code || ''} · ${cit.purok || ''}`);
      setText('citWelcomeTitle', `Welcome back, ${cit.full_name || ''}`);
      setText('eidName', cit.full_name || '');
      setText('eidAddress', `${cit.purok || ''}, Barangay Sampaloc I`);
      setText('eidOccupation', cit.occupation || 'Registered Resident');
      setText('eidCode', cit.resident_code || '');
      setText('eidHousehold', cit.household_no || '');
      setText('eidVoter', Number(cit.is_voter) ? 'Registered Voter' : 'Non-Voter');
      setVal('citBltLocation', `${cit.purok || ''}, Sampaloc I`);
      setText('hhHeaderCode', cit.household_no || '');
      setText('profFullName', cit.full_name || '');
      setText('profCode', cit.resident_code || '');
      setText('profDob', cit.dob || '—');
      setText('profAddress', `${cit.purok || ''}, Sampaloc I`);
      setText('profHouseholdNo', cit.household_no || '');
      setText('profHouseholdRole', Number(cit.is_household_head) ? 'Household Head' : 'Household Member');
      setVal('profContact', stripPhPrefix(cit.contact));
      setVal('profEmail', cit.email || '');
      setVal('profCivil', cit.civil_status || 'Single');
      setVal('profOccupation', cit.occupation || '');
    });
  }

  if (page === 'admin.html') {
    const staff = getSession(LS_STAFF_KEY);
    if (!staff) { window.location.replace('index.html'); return; }
    document.addEventListener('DOMContentLoaded', () => {
      const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
      const navUsers = document.getElementById('navUsersItem');
      if (navUsers) navUsers.style.display = staff.role === 'Administrator' ? '' : 'none';
      setText('topStaffName', staff.full_name || '');
      setText('topStaffRole', staff.position || '');
      setVal('cgReleaseDate', addDaysIso(7));
      setVal('aePostedBy', staff.full_name || '');
      setVal('stFirstName', staff.first_name || '');
      setVal('stMiddleInitial', staff.middle_initial || '');
      setVal('stLastName', staff.last_name || '');
      setVal('stPosition', staff.position || 'Administrative Staff');
      setVal('stContact', stripPhPrefix(staff.contact));
      setVal('stEmail', staff.email || '');
      setVal('mfaEmail', staff.email || '');
      setVal('mfaContact', stripPhPrefix(staff.contact));
      setVal('mfaMethodSelect', staff.mfa_method || 'none');

      // Intercept MFA form submission in static mode
      const mfaForm = document.querySelector('#page-mfa-settings form');
      if (mfaForm) {
        mfaForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const res = await fetch('api/admin.php?action=save_mfa', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mfa_method: document.getElementById('mfaMethodSelect')?.value || 'none',
              email: document.getElementById('mfaEmail')?.value || '',
              contact: document.getElementById('mfaContact')?.value || ''
            })
          });
          const json = await res.json();
          const banner = document.getElementById('mfaFlashBanner');
          const txt = document.getElementById('mfaFlashText');
          if (banner && txt) {
            banner.style.display = 'flex';
            banner.className = 'mfa-banner ' + (json.ok ? 'ok' : 'err');
            txt.textContent = json.ok ? 'MFA settings saved successfully.' : (json.error || 'Could not save MFA settings.');
          }
        });
      }
    });
  }
})();
