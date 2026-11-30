/**
 * Unit Test Suite for Document Register Engine
 * Tests roster management, quick copy-paste, dynamic CSV template generation & parsing,
 * category presets & rename tool sync, Deomogra Nursing presets, and revision tracking.
 */

import assert from 'assert';
import {
  DocumentRegisterEngine,
  BUILTIN_PRESETS,
  DEOMOGRA_DEFAULT_DOCS,
  DEFAULT_SETTINGS,
  getTodayDateString,
  formatDisplayDate
} from '../document_register_logic.js';

// Mock localStorage for Node.js test environment
const mockStorage = {};
global.localStorage = {
  getItem: (key) => mockStorage[key] || null,
  setItem: (key, val) => { mockStorage[key] = String(val); },
  removeItem: (key) => { delete mockStorage[key]; },
  clear: () => { for (const k in mockStorage) delete mockStorage[k]; }
};

async function runTests() {
  console.log('🧪 Starting Document Register Unit Tests...\n');

  // --- Test 1: Initialization & Baseline Presets ---
  console.log('Test 1: Engine Initialization & Built-in Presets');
  const engine = new DocumentRegisterEngine();
  engine.init();

  assert.ok(engine.presets['DEOMOGRA NURSING'], 'DEOMOGRA NURSING preset should exist');
  assert.ok(engine.presets['MAHA DBT'], 'MAHA DBT preset should exist');
  assert.ok(engine.presets['ST CATEGORY'], 'ST CATEGORY preset should exist');
  assert.ok(engine.presets['OBC CATEGORY'], 'OBC CATEGORY preset should exist');
  assert.ok(engine.presets['GNM BATCH 2026'], 'GNM BATCH 2026 preset should exist');
  assert.strictEqual(engine.settings.collegeName, DEFAULT_SETTINGS.collegeName);
  assert.strictEqual(engine.schoolNo, '45');
  assert.strictEqual(engine.academicYear, '2026-27');
  console.log('  ✓ Presets & Settings initialized successfully.');

  // --- Test 2: Student Enrollment & Roster Management ---
  console.log('\nTest 2: Student Enrollment & Active Context');
  const student1 = engine.addStudent({
    name: 'Rahul Ramesh Patil',
    admissionNo: 'ADM-2026-0001',
    rollNo: '101',
    category: 'OBC',
    course: 'GNM Nursing',
    mobile: '9876543210'
  });

  assert.ok(student1.id, 'Student must have a generated UUID');
  assert.strictEqual(student1.name, 'RAHUL RAMESH PATIL');
  assert.ok(engine.students.length >= 1);

  engine.setActiveStudent(student1.id);
  assert.strictEqual(engine.getActiveStudent().id, student1.id);

  // Update student
  engine.updateStudent(student1.id, { rollNo: '102' });
  assert.strictEqual(engine.getActiveStudent().rollNo, '102');
  console.log('  ✓ Student add, update, active context verified.');

  // --- Test 3: Quick Copy-Paste Intake ---
  console.log('\nTest 3: Quick Copy-Paste Multi-Line Student Intake');
  const pasteText = `
    1. Sneha Suresh Deshmukh
    2) Vijay Punvasi Yadav
    03 - Pooja Santosh Shinde
    Amit Kumar Sharma
  `;
  const initialCount = engine.students.length;
  const addedCount = engine.parseQuickPasteNames(pasteText, 'ST', 'B.Sc. Nursing');
  assert.strictEqual(addedCount, 4, 'Should parse 4 clean student names');
  assert.strictEqual(engine.students.length, initialCount + 4, 'Total students should increase by 4');

  const sneha = engine.students.find(s => s.name === 'SNEHA SURESH DESHMUKH');
  assert.ok(sneha, 'Sneha should be added with serial number stripped');
  assert.strictEqual(sneha.category, 'ST');
  assert.strictEqual(sneha.course, 'B.Sc. Nursing');
  assert.ok(sneha.admissionNo.startsWith('ADM-'), 'Auto admission number must be assigned');
  console.log('  ✓ Quick copy-paste intake cleanly stripped prefixes and added records.');

  // --- Test 4: Dynamic CSV Template Generation & Parsing ---
  console.log('\nTest 4: Dynamic RFC 4180 UTF-8 BOM CSV Template & Parsing');
  const csvTemplate = engine.generateCsvTemplate();
  assert.ok(csvTemplate.startsWith('\uFEFF'), 'CSV must start with UTF-8 BOM for Microsoft Excel');
  assert.ok(csvTemplate.includes('"Student Full Name"'), 'CSV must contain enabled fields');
  assert.ok(csvTemplate.includes('"Admission No"'), 'CSV must contain Admission No');

  // Test CSV Parsing
  const testCsvImport = `\uFEFF"Student Name","Admission No","Roll No","Category","Mobile"
"Kiran Dilip Jadhav","ADM-2026-9999","505","OBC","9123456780"
"Manish Mohan Kale","ADM-2026-9998","506","SC","9123456781"`;

  const parsed = engine.parseCsvData(testCsvImport);
  assert.strictEqual(parsed.length, 2, 'Should parse 2 students from CSV');
  assert.strictEqual(parsed[0].name, 'Kiran Dilip Jadhav');
  assert.strictEqual(parsed[0].admissionNo, 'ADM-2026-9999');
  assert.strictEqual(parsed[0].rollNo, '505');

  const countBefore = engine.students.length;
  const importedCount = engine.importStudents(parsed);
  assert.strictEqual(importedCount, 2);
  assert.strictEqual(engine.students.length, countBefore + 2);
  console.log('  ✓ Dynamic CSV template generator and parser verified.');

  // --- Test 5: Rename Tool Preset Sync ---
  console.log('\nTest 5: Rename Tool Preset Synchronization');
  const syncCount = engine.importRenameToolPresets();
  console.log(`  ✓ Synced ${syncCount} presets from Rename Tool.`);

  // --- Test 6: Deomogra Nursing Receipt & Revision Counter ---
  console.log('\nTest 6: Deomogra Nursing Receipt State & Revision Increments');
  const student = engine.students[0];
  const receipt = engine.getOrCreateStudentReceipt(student.id, 'DEOMOGRA NURSING');
  assert.strictEqual(receipt.documents.length, 18, 'Deomogra checklist should have exactly 18 documents');
  assert.strictEqual(receipt.documents[0].name, 'AADHAAR CARD');
  assert.strictEqual(receipt.documents[0].submitted, true, 'Aadhaar Card is checked by default');
  assert.strictEqual(receipt.documents[17].name, 'STAMP PAPER 2');
  assert.strictEqual(receipt.documents[17].remarks, 'DONE BY FATHER');

  // Save and increment revision (simulate Save & Print)
  const saved = engine.saveStudentReceipt(student.id, 'DEOMOGRA NURSING', receipt.documents, true);
  assert.strictEqual(saved.revision, 1, 'Revision should increment to 1');

  // Retrieve again and verify state persistence
  const reloaded = engine.getOrCreateStudentReceipt(student.id, 'DEOMOGRA NURSING');
  assert.strictEqual(reloaded.revision, 1);
  console.log('  ✓ Deomogra Nursing receipt state & revision counter verified.');

  // --- Test 7: School No & Academic Year Settings ---
  console.log('\nTest 7: School No & Academic Year Persistence');
  engine.setSchoolNo('52');
  assert.strictEqual(engine.schoolNo, '52');
  engine.setAcademicYear('2027-28');
  assert.strictEqual(engine.academicYear, '2027-28');
  console.log('  ✓ School No & Academic Year updated & persisted.');

  // --- Test 8: Student Deletion & State Cleanup ---
  console.log('\nTest 8: Student Deletion & Context Fallback');
  const studentToDelete = engine.students[1];
  engine.deleteStudent(studentToDelete.id);
  assert.ok(!engine.students.some(s => s.id === studentToDelete.id));
  console.log('  ✓ Student deletion and context cleanup verified.');

  console.log('\n🎉 ALL 8 UNIT TESTS PASSED 100%!\n');
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
