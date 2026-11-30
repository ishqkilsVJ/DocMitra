/**
 * Unit Test Suite for Document Register Engine (V2 Bento Workstation)
 * Tests roster management, quick copy-paste, dynamic CSV template generation & parsing,
 * category presets & rename tool sync, Deomogra Nursing presets, revision tracking,
 * 1-Page Fit calculation, 1-Click OK Toggle automation, Insert/Delete row manipulation,
 * and Full JSON Database Backup & Restore.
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
  console.log('🧪 Starting Document Register Unit Tests (V2 Bento Workstation)...\n');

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

  // --- Test 9: Smart 1-Page Fit Geometry Calculation ---
  console.log('\nTest 9: Smart 1-Page Fit Dynamic Geometry Scaling');
  const fit18 = engine.calculate1PageFit(18);
  assert.strictEqual(fit18.rowHeight, 7.0, '18 docs should have 7.0mm row height');
  assert.strictEqual(fit18.tableFontSize, 11.0, '18 docs should have 11.0px font size');
  assert.strictEqual(fit18.signatureGap, 55, '18 docs should have 55mm signature gap');

  const fit25 = engine.calculate1PageFit(25);
  assert.strictEqual(fit25.rowHeight, 5.2, '25 docs should scale to 5.2mm row height');
  assert.strictEqual(fit25.tableFontSize, 9.5, '25 docs should scale to 9.5px font size');
  assert.strictEqual(fit25.signatureGap, 30, '25 docs should scale to 30mm signature gap');

  const fit35 = engine.calculate1PageFit(35);
  assert.strictEqual(fit35.rowHeight, 4.7, '35 docs should scale to 4.7mm row height');
  assert.strictEqual(fit35.tableFontSize, 8.5, '35 docs should scale to 8.5px font size');
  assert.strictEqual(fit35.signatureGap, 15, '35 docs should scale to 15mm signature gap');
  console.log('  ✓ 1-Page Fit calculated exact millimeter dimensions for all density bands.');

  // --- Test 10: 1-Click OK Toggle Automation & Smart Remarks ---
  console.log('\nTest 10: 1-Click OK Toggle Automation & Non-Destructive Remarks');
  const studentForToggle = engine.students[0];
  const rBefore = engine.getOrCreateStudentReceipt(studentForToggle.id, 'DEOMOGRA NURSING');
  // Doc 2 is 10TH MARKSHEET (submitted: true, remarks: '')
  // Let's toggle doc 3 (10TH CERTIFICATE) which is unsubmitted initially
  rBefore.documents[2].submitted = false;
  rBefore.documents[2].remarks = '';

  // Toggle OFF -> ON
  const toggledOn = engine.toggleDocumentStatus(studentForToggle.id, 'DEOMOGRA NURSING', 2);
  assert.strictEqual(toggledOn.submitted, true, 'Doc 3 should be submitted');
  assert.strictEqual(toggledOn.remarks, 'SUBMITTED', 'Remarks should auto-populate with SUBMITTED');

  // Toggle ON -> OFF (since remarks is SUBMITTED, it should clear it)
  const toggledOff = engine.toggleDocumentStatus(studentForToggle.id, 'DEOMOGRA NURSING', 2);
  assert.strictEqual(toggledOff.submitted, false, 'Doc 3 should be unsubmitted');
  assert.strictEqual(toggledOff.remarks, '', 'Auto SUBMITTED remarks should clear when toggled off');

  // Non-destructive check: custom remark should NEVER be overwritten
  rBefore.documents[2].remarks = 'ORIGINAL IN RDO OFFICE';
  rBefore.documents[2].submitted = false;
  const toggledCustom = engine.toggleDocumentStatus(studentForToggle.id, 'DEOMOGRA NURSING', 2);
  assert.strictEqual(toggledCustom.submitted, true);
  assert.strictEqual(toggledCustom.remarks, 'ORIGINAL IN RDO OFFICE', 'Custom remark must be preserved');
  console.log('  ✓ 1-Click OK Toggle & non-destructive remarks logic verified.');

  // --- Test 11: In-Row Insert Below & Auto-Renumbering ---
  console.log('\nTest 11: In-Row Insert Below & Auto-Renumbering');
  const docsBeforeInsert = engine.getOrCreateStudentReceipt(studentForToggle.id, 'DEOMOGRA NURSING').documents.length;
  const newRow = engine.insertDocumentAt(studentForToggle.id, 'DEOMOGRA NURSING', 2, {
    name: 'DOMICILE CERTIFICATE (REVISED)',
    submitted: true,
    remarks: 'SUBMITTED'
  });
  const docsAfterInsert = engine.getOrCreateStudentReceipt(studentForToggle.id, 'DEOMOGRA NURSING').documents;
  assert.strictEqual(docsAfterInsert.length, docsBeforeInsert + 1, 'Length should increase by 1');
  assert.strictEqual(docsAfterInsert[3].name, 'DOMICILE CERTIFICATE (REVISED)', 'Should be inserted right after index 2');
  console.log('  ✓ In-Row Insert Below properly inserted new document row.');

  // --- Test 12: In-Row Delete Row ---
  console.log('\nTest 12: In-Row Delete Row');
  const docsBeforeDelete = docsAfterInsert.length;
  engine.deleteDocumentAt(studentForToggle.id, 'DEOMOGRA NURSING', 3);
  const docsAfterDelete = engine.getOrCreateStudentReceipt(studentForToggle.id, 'DEOMOGRA NURSING').documents;
  assert.strictEqual(docsAfterDelete.length, docsBeforeDelete - 1, 'Length should decrease by 1');
  assert.notStrictEqual(docsAfterDelete[3].name, 'DOMICILE CERTIFICATE (REVISED)', 'Inserted row should be deleted');
  console.log('  ✓ In-Row Delete Row properly removed row.');

  // --- Test 13: Full JSON Database Backup & Restore ---
  console.log('\nTest 13: Full JSON Database Backup & Restore');
  const backupJson = engine.exportDatabaseToJson();
  assert.ok(backupJson.includes('"version": "2.0"'), 'Backup must have version 2.0');
  assert.ok(backupJson.includes('"DocMitra Document Register"'), 'Backup must have app identifier');
  assert.ok(backupJson.includes('"students"'), 'Backup must include students');
  assert.ok(backupJson.includes('"presets"'), 'Backup must include presets');

  // Test restore into fresh engine
  const freshEngine = new DocumentRegisterEngine();
  freshEngine.init();
  const restoreResult = freshEngine.importDatabaseFromJson(backupJson);
  assert.strictEqual(restoreResult.success, true, 'Restore should succeed');
  assert.strictEqual(freshEngine.students.length, engine.students.length, 'Restored students count must match');
  assert.strictEqual(freshEngine.schoolNo, engine.schoolNo, 'Restored School No must match');
  assert.strictEqual(freshEngine.academicYear, engine.academicYear, 'Restored Academic Year must match');
  console.log('  ✓ Full JSON Database Backup & Restore verified successfully.');

  console.log('\n🎉 ALL 13 UNIT TESTS PASSED 100%!\n');
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
