import bcrypt from 'bcryptjs';
import { db } from './database.js';
import { encryptSensitiveField } from '../services/cryptoService.js';

export async function seedDatabase() {
  // Auto-purge any legacy demo records if found in existing databases
  try {
    const demoFound = await db.prepare(`
      SELECT id FROM users 
      WHERE email IN ('student@ua.edu.ph', 'beatrice.p@ua.edu.ph', 'joshua.m@ua.edu.ph')
         OR student_id IN ('2022-10492', '2023-08814', '2021-04512')
         OR full_name LIKE '%Miguel Angelo%'
    `).get();

    const demoAppFound = await db.prepare(`
      SELECT id FROM applications WHERE application_code IN ('APP-UA-2026-001', 'APP-UA-2026-002')
    `).get();

    const demoTokenFound = await db.prepare(`
      SELECT token_id FROM qr_tokens WHERE token_id = 'UA-TKN-DEMO2026ACTIVE'
    `).get();

    if (demoFound || demoAppFound || demoTokenFound) {
      console.log('Detected legacy demo data in database. Purging demo records...');
      await db.prepare(`DELETE FROM certificates WHERE certificate_id LIKE '%UA-CERT-2026-R8F2A%' OR student_id IN (SELECT id FROM users WHERE role = 'student')`).run();
      await db.prepare(`DELETE FROM evaluations WHERE student_id IN (SELECT id FROM users WHERE role = 'student')`).run();
      await db.prepare(`DELETE FROM attendance WHERE student_id IN (SELECT id FROM users WHERE role = 'student')`).run();
      await db.prepare(`DELETE FROM qr_tokens WHERE token_id = 'UA-TKN-DEMO2026ACTIVE' OR student_id IN (SELECT id FROM users WHERE role = 'student')`).run();
      await db.prepare(`DELETE FROM assignments WHERE student_id IN (SELECT id FROM users WHERE role = 'student')`).run();
      await db.prepare(`DELETE FROM applications WHERE student_id IN (SELECT id FROM users WHERE role = 'student')`).run();
      await db.prepare(`DELETE FROM audit_logs WHERE details LIKE '%DEMO%' OR user_email IN ('student@ua.edu.ph', 'beatrice.p@ua.edu.ph', 'joshua.m@ua.edu.ph')`).run();
      await db.prepare(`DELETE FROM users WHERE role = 'student' OR email = 'student@ua.edu.ph'`).run();
      await db.prepare(`UPDATE activities SET volunteers_assigned = 0`).run();
      console.log('Legacy demo records purged successfully.');
    }
  } catch (err) {
    console.warn('Demo purge check note:', err.message);
  }

  // Remove deprecated 'School Assistance Program' category from existing databases
  try {
    const schoolCat = await db.prepare(`SELECT id FROM categories WHERE name = 'School Assistance Program'`).get();
    if (schoolCat) {
      const fallbackCat =
        (await db.prepare(`SELECT id, name FROM categories WHERE name = 'Community Outreach'`).get()) ||
        (await db.prepare(`SELECT id, name FROM categories WHERE name != 'School Assistance Program' LIMIT 1`).get());
      if (fallbackCat) {
        await db.prepare(`
          UPDATE activities
          SET category_id = ?, category_name = ?
          WHERE category_id = ? OR category_name = 'School Assistance Program'
        `).run(fallbackCat.id, fallbackCat.name, schoolCat.id);
      }
      await db.prepare(`DELETE FROM categories WHERE id = ?`).run(schoolCat.id);
    }
  } catch (err) {
    console.warn('Category cleanup note:', err.message);
  }

  const countRow = await db.prepare(`SELECT COUNT(*) as count FROM users`).get();
  if ((countRow?.count || 0) > 0) {
    return; // Already initialized
  }

  console.log('Initializing University of the Assumption Volunteer Management System master data...');

  // 1. Master Categories
  const categories = [
    { name: 'Medical Mission', icon: 'HeartPulse', color: '#DC2626', desc: 'Health checkups, triage, and medicine distribution for underserved communities.' },
    { name: 'Community Outreach', icon: 'Users', color: '#2563EB', desc: 'Direct engagement, feeding programs, and family support initiatives in Pampanga.' },
    { name: 'Disaster Relief Activities', icon: 'ShieldAlert', color: '#D97706', desc: 'Rapid emergency response, donation triage, and relief goods packing.' },
    { name: 'Tree Planting', icon: 'Trees', color: '#16A34A', desc: 'Environmental conservation and watershed reforestation projects.' },
    { name: 'Campus Clean-Up', icon: 'Sparkles', color: '#0891B2', desc: 'Waste segregation, campus beautification, and recycling campaigns at UA.' },
    { name: 'Donation Drive', icon: 'Gift', color: '#EA580C', desc: 'Collection, sorting, and inventory of clothes, books, and disaster essentials.' }
  ];

  for (const c of categories) {
    await db.prepare(`
      INSERT INTO categories (name, description, icon, badge_color) VALUES (?, ?, ?, ?)
    `).run(c.name, c.desc, c.icon, c.color);
  }

  // 2. Master Skills
  const skills = [
    'First Aid & Emergency Response',
    'Communication & Public Speaking',
    'Organization & Logistics',
    'Teaching & Mentoring',
    'Heavy Lifting & Physical Labor',
    'Food Preparation & Packaging',
    'Driving & Transport',
    'Photography & Media',
    'Technical Support & IT',
    'Empathy & Counseling'
  ];

  for (const s of skills) {
    await db.prepare(`INSERT INTO skills_master (name, category) VALUES (?, 'General')`).run(s);
  }

  // 3. Official System Staff Accounts
  const adminPassHash = await bcrypt.hash('AdminPassword123!', 10);
  const coordPassHash = await bcrypt.hash('CoordPassword123!', 10);

  // System Administrator
  const adminRes = await db.prepare(`
    INSERT INTO users (
      full_name, email, password_hash, role, course_section,
      contact_number_encrypted, skills, interests, account_status
    ) VALUES (?, ?, ?, 'admin', 'CEVSO Administration', ?, '[]', '[]', 'active')
  `).run(
    'CEVSO Administrator',
    'admin@ua.edu.ph',
    adminPassHash,
    encryptSensitiveField('0917-123-4567')
  );
  const adminId = Number(adminRes.lastInsertRowid) || 1;

  // Outreach Coordinator
  const coordRes = await db.prepare(`
    INSERT INTO users (
      full_name, email, password_hash, role, course_section,
      contact_number_encrypted, skills, interests, account_status
    ) VALUES (?, ?, ?, 'coordinator', 'Community Extension & Outreach', ?, '[]', '[]', 'active')
  `).run(
    'Prof. Maria Teresa Guinto',
    'coordinator@ua.edu.ph',
    coordPassHash,
    encryptSensitiveField('0920-555-8899')
  );
  const coordId = Number(coordRes.lastInsertRowid) || 2;

  const getCategoryId = async (name) => {
    const row = await db.prepare(`SELECT id FROM categories WHERE name = ?`).get(name);
    return row?.id;
  };

  // 4. Initial Active Outreach Initiatives
  await db.prepare(`
    INSERT INTO activities (
      activity_code, name, description, category_id, category_name,
      date, start_time, end_time, service_hours, location,
      volunteers_required, volunteers_assigned, application_deadline,
      required_skills, required_tasks, coordinator_id, coordinator_name, status
    ) VALUES (?, ?, ?, ?, 'Medical Mission', '2026-11-20', '07:30', '13:30', 6.0, ?, 20, 0, '2026-11-19 17:00', ?, ?, ?, 'Prof. Maria Teresa Guinto', 'Published')
  `).run(
    'ACT-UA-2026-001',
    'Oplan Lingap Kalusugan: Barangay San Jose Medical Mission',
    'Community outreach providing free medical consultations, vital signs triage, and prescription dispensing for local residents in Pampanga.',
    await getCategoryId('Medical Mission'),
    'Brgy. San Jose Covered Court, City of San Fernando, Pampanga',
    JSON.stringify(['First Aid & Emergency Response', 'Communication & Public Speaking', 'Organization & Logistics']),
    JSON.stringify(['Triage & Vital Signs Assistance', 'Patient Queue Flow Management', 'Medicine Pack Dispensing', 'Volunteer Registration Desk']),
    coordId
  );

  await db.prepare(`
    INSERT INTO activities (
      activity_code, name, description, category_id, category_name,
      date, start_time, end_time, service_hours, location,
      volunteers_required, volunteers_assigned, application_deadline,
      required_skills, required_tasks, coordinator_id, coordinator_name, status
    ) VALUES (?, ?, ?, ?, 'Tree Planting', '2026-11-25', '06:00', '12:00', 6.0, ?, 25, 0, '2026-11-24 12:00', ?, ?, ?, 'Prof. Maria Teresa Guinto', 'Published')
  `).run(
    'ACT-UA-2026-002',
    'UA Greener Future: Mt. Arayat Reforestation & Watershed Protection',
    'Environmental conservation initiative planting 500 native saplings in partnership with DENR to restore critical watershed vegetation around Mt. Arayat.',
    await getCategoryId('Tree Planting'),
    'Mt. Arayat National Park Foothills, Arayat, Pampanga',
    JSON.stringify(['Heavy Lifting & Physical Labor', 'Organization & Logistics']),
    JSON.stringify(['Seedling Transport & Hauling', 'Digging & Planting Operations', 'Soil Conditioning & Mulching']),
    coordId
  );

  await db.prepare(`
    INSERT INTO activities (
      activity_code, name, description, category_id, category_name,
      date, start_time, end_time, service_hours, location,
      volunteers_required, volunteers_assigned, application_deadline,
      required_skills, required_tasks, coordinator_id, coordinator_name, status
    ) VALUES (?, ?, ?, ?, 'Community Outreach', '2026-12-02', '08:00', '12:00', 4.0, ?, 15, 0, '2026-12-01 17:00', ?, ?, ?, 'Prof. Maria Teresa Guinto', 'Published')
  `).run(
    'ACT-UA-2026-003',
    'Assumption Dunong Eskwela: Grade School Literacy & Reading Camp',
    'Peer tutoring, reading comprehension exercises, and creative storytelling sessions for elementary school pupils.',
    await getCategoryId('Community Outreach'),
    'Dolores Elementary School, City of San Fernando, Pampanga',
    JSON.stringify(['Teaching & Mentoring', 'Communication & Public Speaking', 'Empathy & Counseling']),
    JSON.stringify(['Interactive Storytelling Group Lead', 'Reading Comprehension Worksheets', 'Educational Games Facilitator']),
    coordId
  );

  await db.prepare(`
    INSERT INTO activities (
      activity_code, name, description, category_id, category_name,
      date, start_time, end_time, service_hours, location,
      volunteers_required, volunteers_assigned, application_deadline,
      required_skills, required_tasks, coordinator_id, coordinator_name, status
    ) VALUES (?, ?, ?, ?, 'Campus Clean-Up', '2026-12-05', '13:00', '17:00', 4.0, ?, 20, 0, '2026-12-04 15:00', ?, ?, ?, 'Prof. Maria Teresa Guinto', 'Published')
  `).run(
    'ACT-UA-2026-004',
    'Clean Campus, Green Assumption: Midterm Solid Waste Audit & Clean-Up',
    'Campus-wide sustainability drive categorizing recyclable plastics and conducting e-waste collection across university buildings.',
    await getCategoryId('Campus Clean-Up'),
    'UA Main Quadrangle & Student Center, University of the Assumption',
    JSON.stringify(['Communication & Public Speaking', 'Organization & Logistics']),
    JSON.stringify(['Waste Classification Station', 'Information Desk & Flier Distribution', 'Collection Bin Inventory']),
    coordId
  );

  // 5. System Audit Log
  await db.prepare(`
    INSERT INTO audit_logs (user_id, user_email, user_role, action, category, details, ip_address, severity, created_at)
    VALUES (
      ?, 'admin@ua.edu.ph', 'admin', 'SYSTEM_INITIALIZATION', 'SYSTEM',
      'UA Volunteer System initialized with AES-256-GCM cipher suite and active master categories.',
      '127.0.0.1', 'INFO', datetime('now')
    )
  `).run(adminId);

  console.log('Database master tables and institutional staff accounts initialized successfully.');
}
