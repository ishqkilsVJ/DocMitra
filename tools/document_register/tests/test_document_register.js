/**
 * Unit Test Suite for Document Register Engine (V3 Master Workstation)
 * Tests roster management, 10 pre-loaded Maharashtrian student dummies,
 * In-Row photo linking, 2-way College Name & Header Line 1 sync,
 * quick copy-paste, dynamic CSV template generation & parsing,
 * category presets & rename tool sync, Deomogra Nursing presets, revision tracking,
 * 1-Page Fit calculation, 1-Click OK Toggle automation, submission date tracking & editing,
 * Insert/Delete row manipulation, and Full JSON Database Backup & Restore.
 */

import assert from 'assert';
import fs from 'fs';
import path from 'path';
import writeXlsxFile from 'write-excel-file/universal';
import readXlsxFile from 'read-excel-file/universal';
import {
  DocumentRegisterEngine,
  BUILTIN_PRESETS,
  DEOMOGRA_DEFAULT_DOCS,
  DEFAULT_SETTINGS,
  DEFAULT_STUDENTS_LIST,
  STORAGE_KEYS,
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
  console.log('🧪 Starting Document Register Unit Tests (V3 Master Workstation)...\n');

  // --- Test 1: Initialization & Baseline Presets ---
  console.log('Test 1: Engine Initialization & Built-in Presets');
  const engine = new DocumentRegisterEngine();
  engine.init();

  assert.ok(engine.presets['ADMISSION'], 'ADMISSION preset should exist');
  assert.ok(engine.presets['EXTRA'], 'EXTRA preset should exist');
  assert.strictEqual(Object.keys(engine.presets).length, 2, 'Only ADMISSION & EXTRA built-in presets should exist initially');
  assert.strictEqual(engine.presets['ADMISSION'].length, 13, 'ADMISSION preset must contain exact 13 official documents');
  assert.strictEqual(engine.presets['EXTRA'].length, 19, 'EXTRA preset must contain exact 19 official documents');
  assert.strictEqual(engine.presets['ADMISSION'][1], '10TH MARKSHEET CERTIFICATE');
  assert.strictEqual(engine.presets['ADMISSION'][3], '12TH MARKSHEET CERTIFICATE');
  assert.strictEqual(engine.presets['ADMISSION'][5], '12TH LEAVING CERTIFICATE');
  assert.strictEqual(engine.settings.collegeName, DEFAULT_SETTINGS.collegeName);
  assert.strictEqual(engine.schoolNo, '45');
  assert.strictEqual(engine.academicYear, '2026-27');
  console.log('  ✓ Presets & Settings initialized successfully.');

  // --- Test 2: 10 Pre-loaded Maharashtrian Student Dummies ---
  console.log('\nTest 2: 10 Pre-loaded Maharashtrian Student Dummies');
  assert.strictEqual(engine.students.length, 10, 'Should initialize with 10 default students');
  const names = engine.students.map(s => s.name);
  assert.ok(names.includes('RAHUL RAMESH PATIL'), 'Must contain Rahul Ramesh Patil');
  assert.ok(names.includes('SNEHA SURESH DESHMUKH'), 'Must contain Sneha Suresh Deshmukh');
  assert.ok(names.includes('ANJALI SURESH PADVI'), 'Must contain Anjali Suresh Padvi');
  assert.ok(names.includes('KAVITA SANJAY SHINDE'), 'Must contain Kavita Sanjay Shinde');
  console.log('  ✓ 10 realistic Maharashtrian student records verified.');

  // --- Test 3: Active Context & Student Update ---
  console.log('\nTest 3: Active Context & Student Update');
  const student1 = engine.students[0];
  engine.setActiveStudent(student1.id);
  assert.strictEqual(engine.getActiveStudent().id, student1.id);

  engine.updateStudent(student1.id, { rollNo: '101-A' });
  assert.strictEqual(engine.getActiveStudent().rollNo, '101-A');
  console.log('  ✓ Student update & active context verified.');

  // --- Test 4: In-Row Student Photo Linking ---
  console.log('\nTest 4: In-Row Student Photo Linking');
  const mockPhotoDataUrl = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD...';
  engine.updateStudentPhoto(student1.id, mockPhotoDataUrl);
  assert.strictEqual(engine.getActiveStudent().photoDataUrl, mockPhotoDataUrl, 'Student photo must be attached');
  console.log('  ✓ Student photo successfully linked and persisted.');

  // --- Test 5: 2-Way Synchronized College Name & Header Line 1 ---
  console.log('\nTest 5: 2-Way Synchronized College Name & Header Line 1');
  engine.saveSettings({ collegeName: 'GOVERNMENT COLLEGE OF NURSING, PUNE' });
  assert.strictEqual(engine.settings.collegeName, 'GOVERNMENT COLLEGE OF NURSING, PUNE');
  assert.strictEqual(engine.settings.headerLines[0].text, 'GOVERNMENT COLLEGE OF NURSING, PUNE', 'Line 1 must auto-sync with collegeName');

  // Reverse sync: change headerLines[0].text
  const lines = [...engine.settings.headerLines];
  lines[0].text = 'BHARATI VIDYAPEETH INSTITUTE OF PHARMACY';
  engine.saveSettings({ headerLines: lines });
  assert.strictEqual(engine.settings.collegeName, 'BHARATI VIDYAPEETH INSTITUTE OF PHARMACY', 'College name must auto-sync from Line 1');
  console.log('  ✓ 2-Way College Name & Header Line 1 sync verified.');

  // --- Test 6: Quick Copy-Paste Intake ---
  console.log('\nTest 6: Quick Copy-Paste Multi-Line Student Intake');
  const pasteText = `
    1. Vinod Ashok Chavan
    2) Meena Baban Rathod
  `;
  const initialCount = engine.students.length;
  const addedCount = engine.parseQuickPasteNames(pasteText, 'ST', 'GNM Nursing');
  assert.strictEqual(addedCount, 2, 'Should parse 2 clean student names');
  assert.strictEqual(engine.students.length, initialCount + 2);
  console.log('  ✓ Quick copy-paste intake verified.');

  // --- Test 7: Dynamic CSV Template & Parser ---
  console.log('\nTest 7: Dynamic RFC 4180 UTF-8 BOM CSV Template & Parser');
  const csvTemplate = engine.generateCsvTemplate();
  assert.ok(csvTemplate.startsWith('\uFEFF'), 'CSV must start with UTF-8 BOM');
  assert.ok(csvTemplate.includes('"NAME OF STUDENT"'));

  const testCsv = `\uFEFF"Student Name","Admission No","Roll No","Category"
"Dinesh Vilas More","ADM-2026-8888","701","OBC"`;
  const parsed = engine.parseCsvData(testCsv);
  assert.strictEqual(parsed.length, 1);
  assert.strictEqual(parsed[0].name, 'Dinesh Vilas More');
  console.log('  ✓ Dynamic CSV template generator and parser verified.');

  // --- Test 8: Master Registry Preset Synchronization ---
  console.log('\nTest 8: Master Registry Preset Synchronization');
  const syncCount = engine.syncFromMasterRegistryPresets();
  assert.ok(syncCount >= 2, 'Master Registry should provide ADMISSION and EXTRA presets');
  console.log(`  ✓ Synced ${syncCount} presets from Unified Master Registry.`);

  // --- Test 9: Standard Preset Receipt & Revision Counter ---
  console.log('\nTest 9: Standard Preset Receipt State & Revision Increments');
  const student = engine.students[0];
  const receipt = engine.getOrCreateStudentReceipt(student.id, 'ADMISSION');
  assert.strictEqual(receipt.documents.length, 13);
  assert.strictEqual(receipt.documents[0].name, 'AADHAAR CARD');

  const saved = engine.saveStudentReceipt(student.id, 'ADMISSION', receipt.documents, true);
  assert.strictEqual(saved.revision, 1);
  console.log('  ✓ Standard Preset receipt state & revision counter verified.');

  // --- Test 10: 1-Page Fit Dynamic Geometry Scaling ---
  console.log('\nTest 10: 1-Page Fit Dynamic Geometry Scaling');
  const fit18 = engine.calculate1PageFit(18);
  assert.strictEqual(fit18.rowHeight, 7.0);
  assert.strictEqual(fit18.tableFontSize, 11.0);
  assert.strictEqual(fit18.signatureGap, 55);

  const fit25 = engine.calculate1PageFit(25);
  assert.strictEqual(fit25.rowHeight, 5.2);
  assert.strictEqual(fit25.tableFontSize, 9.5);
  assert.strictEqual(fit25.signatureGap, 30);
  console.log('  ✓ 1-Page Fit calculated exact millimeter dimensions.');

  // --- Test 11: 1-Click OK Toggle & Dedicated Submission Date Stamping ---
  console.log('\nTest 11: 1-Click OK Toggle & Submission Date Stamping');
  engine.saveSettings({ showDateColumn: true });
  const studentForToggle = engine.students[0];
  const rBefore = engine.getOrCreateStudentReceipt(studentForToggle.id, 'ADMISSION');
  rBefore.documents[2].submitted = false;
  rBefore.documents[2].remarks = '';
  rBefore.documents[2].date = '';

  // Toggle OFF -> ON
  const toggledOn = engine.toggleDocumentStatus(studentForToggle.id, 'ADMISSION', 2);
  assert.strictEqual(toggledOn.submitted, true);
  assert.strictEqual(toggledOn.remarks, 'SUBMITTED');
  assert.strictEqual(toggledOn.date, getTodayDateString(), 'Must auto-stamp today date');

  // Custom Date Edit via updateDocumentDate
  engine.updateDocumentDate(studentForToggle.id, 'ADMISSION', 2, '2026-11-15');
  const rUpdated = engine.getOrCreateStudentReceipt(studentForToggle.id, 'ADMISSION');
  assert.strictEqual(rUpdated.documents[2].date, '2026-11-15', 'Date must be customized to 2026-11-15');

  // Toggle ON -> OFF
  const toggledOff = engine.toggleDocumentStatus(studentForToggle.id, 'ADMISSION', 2);
  assert.strictEqual(toggledOff.submitted, false);
  assert.strictEqual(toggledOff.remarks, '');
  assert.strictEqual(toggledOff.date, '');
  engine.saveSettings({ showDateColumn: false });
  console.log('  ✓ 1-Click OK Toggle & Submission Date stamping verified.');

  // --- Test 12: In-Row Insert & Delete ---
  console.log('\nTest 12: In-Row Insert & Delete');
  const countBefore = engine.getOrCreateStudentReceipt(studentForToggle.id, 'ADMISSION').documents.length;
  engine.insertDocumentAt(studentForToggle.id, 'ADMISSION', 2, 'DOMICILE CERTIFICATE (REVISED)');
  const docsAfter = engine.getOrCreateStudentReceipt(studentForToggle.id, 'ADMISSION').documents;
  assert.strictEqual(docsAfter.length, countBefore + 1);
  assert.strictEqual(docsAfter[3].name, 'DOMICILE CERTIFICATE (REVISED)');

  engine.deleteDocumentAt(studentForToggle.id, 'ADMISSION', 3);
  const docsFinal = engine.getOrCreateStudentReceipt(studentForToggle.id, 'ADMISSION').documents;
  assert.strictEqual(docsFinal.length, countBefore);
  console.log('  ✓ In-Row Insert & Delete verified.');

  // --- Test 13: Full JSON Database Backup & Restore ---
  console.log('\nTest 13: Full JSON Database Backup & Restore');
  const backupJson = engine.exportDatabaseToJson();
  assert.ok(backupJson.includes('"version": "2.0"'));
  assert.ok(backupJson.includes('"DocMitra Document Register"'));
  assert.ok(backupJson.includes('"students"'));

  const freshEngine = new DocumentRegisterEngine();
  freshEngine.init();
  const res = freshEngine.importDatabaseFromJson(backupJson);
  assert.strictEqual(res.success, true);
  assert.strictEqual(freshEngine.students.length, engine.students.length);
  console.log('  ✓ Full JSON Database Backup & Restore verified.');

  // --- Test 14: Academic Year Distribution, Normalization & CSV Year Column ---
  console.log('\nTest 14: Academic Year Model, Normalization & CSV Sync');
  const yearEngine = new DocumentRegisterEngine();
  localStorage.clear();
  yearEngine.init();
  assert.strictEqual(yearEngine.students.filter(s => s.year === '1st Year').length, 4, 'Should have 4 students in 1st Year');
  assert.strictEqual(yearEngine.students.filter(s => s.year === '2nd Year').length, 3, 'Should have 3 students in 2nd Year');
  assert.strictEqual(yearEngine.students.filter(s => s.year === '3rd Year').length, 3, 'Should have 3 students in 3rd Year');
  assert.strictEqual(yearEngine.normalizeYear('SY'), '2nd Year');
  assert.strictEqual(yearEngine.normalizeYear('3rd'), '3rd Year');

  const csvWithYear = yearEngine.generateCsvTemplate();
  assert.ok(csvWithYear.includes('"Academic Year (1st/2nd/3rd)"'), 'CSV template must include Academic Year column');
  const parsedYearCsv = yearEngine.parseCsvData(`\uFEFF"Student Name","Academic Year (1st/2nd/3rd)","Admission No","Roll No"\n"Sagar Vijay More","2nd Year","ADM-2026-0999","210"`);
  assert.strictEqual(parsedYearCsv[0].year, '2nd Year');
  console.log('  ✓ Academic Year model, distribution (4/3/3), and CSV column verified.');

  // --- Test 15: Live Receipt Status Badges (Pending -> Partial/Rev -> Done) ---
  console.log('\nTest 15: Save-Triggered Receipt Status Badges (Choice 2-A)');
  const testStudent = yearEngine.students[0];
  const pendingStatus = yearEngine.getStudentReceiptStatus(testStudent.id, 'ADMISSION');
  assert.strictEqual(pendingStatus.state, 'pending', 'Unsaved student must report pending');
  assert.strictEqual(pendingStatus.label, 'Pending');

  // Calling getOrCreateStudentReceipt without saving must still remain Pending
  const rDraftOnly = yearEngine.getOrCreateStudentReceipt(testStudent.id, 'ADMISSION');
  assert.strictEqual(yearEngine.getStudentReceiptStatus(testStudent.id, 'ADMISSION').state, 'pending', 'Unsaved preview visit must remain pending');

  // Explicit Save Draft with partial docs
  yearEngine.saveStudentReceipt(testStudent.id, 'ADMISSION', rDraftOnly.documents, false, true);
  const partialDraftStatus = yearEngine.getStudentReceiptStatus(testStudent.id, 'ADMISSION');
  assert.strictEqual(partialDraftStatus.state, 'partial');
  assert.ok(partialDraftStatus.label.includes('/13 • Saved'));

  // Save & Print increments revision
  yearEngine.saveStudentReceipt(testStudent.id, 'ADMISSION', rDraftOnly.documents, true, true);
  const revStatus = yearEngine.getStudentReceiptStatus(testStudent.id, 'ADMISSION');
  assert.strictEqual(revStatus.state, 'partial');
  assert.ok(revStatus.label.includes('• Rev #1'));

  // Mark all documents submitted and save
  const allDoneDocs = rDraftOnly.documents.map(d => ({ ...d, submitted: true, status: '✓' }));
  yearEngine.saveStudentReceipt(testStudent.id, 'ADMISSION', allDoneDocs, false, true);
  const doneStatus = yearEngine.getStudentReceiptStatus(testStudent.id, 'ADMISSION');
  assert.strictEqual(doneStatus.state, 'done');
  assert.strictEqual(doneStatus.label, '13/13 Done');
  console.log('  ✓ Live Receipt Status Badges verified across Pending, Partial, Rev #1, and Done.');

  // --- Test 16: Custom Columns CRUD, CSV Sync & Receipt Field Toggle ---
  console.log('\nTest 16: Custom Columns CRUD, CSV Export/Import & Mail-Merge Field');
  const colMother = yearEngine.addCustomColumn("Mother Name");
  assert.ok(colMother, 'Should create custom column');
  assert.strictEqual(colMother.key, 'custom_mother_name');
  assert.strictEqual(yearEngine.settings.visibleReceiptFields[colMother.key], true, 'Should auto-enable in receipt fields');
  assert.ok(yearEngine.settings.canvasTemplate.elements[`field_${colMother.key}`], 'Should register canvas element slot');

  const csvCustomTpl = yearEngine.generateCsvTemplate();
  assert.ok(csvCustomTpl.includes('"Mother Name"'), 'CSV template must include custom column header');
  const parsedCustom = yearEngine.parseCsvData(`\uFEFF"Student Name","Academic Year (1st/2nd/3rd)","Mother Name"\n"Meera Ganesh More","1st Year","Suman More"`);
  assert.strictEqual(parsedCustom[0].customFields[colMother.key], 'Suman More', 'CSV import must populate customFields');

  yearEngine.importStudents(parsedCustom);
  const importedMeera = yearEngine.students.find(s => s.name === 'MEERA GANESH MORE');
  assert.strictEqual(importedMeera.customFields[colMother.key], 'Suman More');

  assert.strictEqual(yearEngine.deleteCustomColumn(colMother.id), true);
  assert.ok(!yearEngine.settings.customColumns.some(c => c.id === colMother.id));
  console.log('  ✓ Custom columns synced cleanly across settings, CSV export/import & student records.');

  // --- Test 17: MS Word / Mail-Merge Free-Style Canvas & Master Template Preset ---
  console.log('\nTest 17: Free-Style Canvas Drag Positioning & Master Template Save/Apply');
  yearEngine.setCanvasUnlocked(true);
  assert.strictEqual(yearEngine.settings.canvasTemplate.unlocked, true);

  yearEngine.updateCanvasElement('photo', { xMm: 14.5, yMm: 42.0, wMm: 28 });
  assert.strictEqual(yearEngine.settings.canvasTemplate.useCustomLayout, true);
  assert.strictEqual(yearEngine.settings.canvasTemplate.elements.photo.xMm, 14.5);

  yearEngine.saveMasterTemplate('Nursing Custom V4');
  assert.strictEqual(yearEngine.settings.canvasTemplate.unlocked, false, 'Save locks designer cleanly');
  assert.strictEqual(yearEngine.settings.canvasTemplate.activeMasterTemplateName, 'Nursing Custom V4');
  assert.ok(yearEngine.settings.savedTemplatePresets['Nursing Custom V4']);

  yearEngine.resetCanvasLayout();
  assert.strictEqual(yearEngine.settings.canvasTemplate.useCustomLayout, true);
  assert.strictEqual(yearEngine.settings.canvasTemplate.elements.photo.xMm, 176);

  yearEngine.applyMasterTemplatePreset('Nursing Custom V4');
  assert.strictEqual(yearEngine.settings.canvasTemplate.useCustomLayout, true);
  assert.strictEqual(yearEngine.settings.canvasTemplate.elements.photo.xMm, 14.5);
  console.log('  ✓ Free-style canvas positioning & Master Template Preset lifecycle verified.');

  // --- Test 18: Batch Generate Pending Receipts & isGenerated Flag ---
  console.log('\nTest 18: Batch Generate Pending Receipts & isGenerated Flag');
  const batchEngine = new DocumentRegisterEngine();
  localStorage.clear();
  batchEngine.init();
  const sA = batchEngine.students[0];
  const sB = batchEngine.students[1];
  const sC = batchEngine.students[2];

  assert.strictEqual(batchEngine.getStudentReceiptStatus(sA.id).isGenerated, false, 'Unsaved student A must report isGenerated=false');
  // Pre-save student A manually with revision 1
  const rA = batchEngine.getOrCreateStudentReceipt(sA.id);
  batchEngine.saveStudentReceipt(sA.id, batchEngine.activePreset, rA.documents, true, true);
  assert.strictEqual(batchEngine.getStudentReceiptStatus(sA.id).isGenerated, true, 'Saved student A must report isGenerated=true');

  // Batch generate pending for [sA, sB, sC]
  const batchRes = batchEngine.generatePendingReceipts([sA.id, sB.id, sC.id]);
  assert.strictEqual(batchRes.skippedCount, 1, 'Already generated student A must be skipped');
  assert.strictEqual(batchRes.initializedCount, 2, 'Pending students B and C must be initialized');
  assert.strictEqual(batchEngine.getStudentReceiptStatus(sA.id).revision, 1, 'Student A revision must remain intact');
  assert.strictEqual(batchEngine.getStudentReceiptStatus(sB.id).isGenerated, true, 'Student B must now report isGenerated=true');
  assert.strictEqual(batchEngine.getStudentReceiptStatus(sC.id).isGenerated, true, 'Student C must now report isGenerated=true');
  console.log('  ✓ Batch Generate Pending initialized pending records safely without overwriting existing revisions.');

  // --- Test 19: Default Excel Template (.xlsx) Export + Custom Columns Copy-Paste Round-Trip ---
  console.log('\nTest 19: Default Excel Template (.xlsx) + Custom Columns Round-Trip Import');
  const tplEngine = new DocumentRegisterEngine();
  localStorage.clear();
  tplEngine.init();
  const colBlood = tplEngine.addCustomColumn('Blood Group');
  const colHostel = tplEngine.addCustomColumn('Hostel Room');

  const tplExport = await tplEngine.generateTemplateXlsxBytes();
  assert.strictEqual(tplExport.sheetNames.length, 1, 'Default template must have 1 clean sheet');
  assert.strictEqual(tplExport.bytes[0], 0x50, 'Must be valid XLSX PK ZIP binary');
  assert.strictEqual(tplExport.bytes[1], 0x4B, 'Must be valid XLSX PK ZIP binary');
  assert.ok(tplExport.headers.includes('Blood Group'), 'Template headers must include Custom Column Blood Group');
  assert.ok(tplExport.headers.includes('Hostel Room'), 'Template headers must include Custom Column Hostel Room');

  // Write dummy copy-pasted file to scratch folder and re-read it
  const scratchDir = 'C:\\Users\\USER\\.gemini\\antigravity\\brain\\7e084dbe-dfc6-4703-97ec-12a1e896e294\\scratch';
  fs.mkdirSync(scratchDir, { recursive: true });
  const dummyTplPath = path.join(scratchDir, 'dummy_default_template_test.xlsx');
  fs.writeFileSync(dummyTplPath, tplExport.bytes);

  const readTplSheets = await readXlsxFile(fs.readFileSync(dummyTplPath));
  assert.strictEqual(readTplSheets.length, 1);
  // Build a copy-pasted version with 2 brand new students filling all columns incl. Custom Columns
  const copyPastedRows = [
    readTplSheets[0].data[0].map(v => ({ value: String(v || ''), type: String })),
    readTplSheets[0].data[0].map(hdr => {
      const h = String(hdr || '').toLowerCase();
      if (h.includes('name')) return { value: 'KAVITA RAMESH PAWAR', type: String };
      if (h.includes('adm')) return { value: 'ADM-2026-9001', type: String };
      if (h.includes('roll')) return { value: '901', type: String };
      if (h.includes('year')) return { value: '2nd Year', type: String };
      if (h.includes('cat')) return { value: 'ST', type: String };
      if (h.includes('dob') || h.includes('birth')) return { value: '2005-08-19', type: String };
      if (h.includes('aadhaar')) return { value: '4455 6677 8899', type: String };
      if (h.includes('mobile')) return { value: '9822001122', type: String };
      if (h.includes('course')) return { value: 'GNM Nursing', type: String };
      if (h === 'blood group') return { value: 'O+', type: String };
      if (h === 'hostel room') return { value: 'H-204', type: String };
      return { value: '', type: String };
    }),
    readTplSheets[0].data[0].map(hdr => {
      const h = String(hdr || '').toLowerCase();
      if (h.includes('name')) return { value: 'PRANALI VIJAY GAVIT', type: String };
      if (h.includes('adm')) return { value: 'ADM-2026-9002', type: String };
      if (h.includes('roll')) return { value: '902', type: String };
      if (h.includes('year')) return { value: '3rd Year', type: String };
      if (h === 'blood group') return { value: 'A+', type: String };
      if (h === 'hostel room') return { value: 'H-309', type: String };
      return { value: '', type: String };
    })
  ];
  const filledBlob = await writeXlsxFile([{ sheet: 'Student Import Template', data: copyPastedRows }]).toBlob();
  const filledBytes = new Uint8Array(await filledBlob.arrayBuffer());
  fs.writeFileSync(dummyTplPath, filledBytes);

  const importedTplRes = await tplEngine.parseXlsxData(fs.readFileSync(dummyTplPath));
  assert.strictEqual(importedTplRes.students.length, 2, 'Must parse 2 copy-pasted students from template');
  const upsertRes = tplEngine.importStudentsDetailed(importedTplRes.students);
  assert.strictEqual(upsertRes.addedCount, 2);

  const kavita = tplEngine.students.find(s => s.name === 'KAVITA RAMESH PAWAR');
  assert.ok(kavita, 'Kavita must be imported');
  assert.strictEqual(kavita.year, '2nd Year');
  assert.strictEqual(kavita.rollNo, '901');
  assert.strictEqual(kavita.customFields[colBlood.key], 'O+');
  assert.strictEqual(kavita.customFields[colHostel.key], 'H-204');
  console.log('  ✓ Default Excel Template (.xlsx) round-trip + custom columns verified.');

  // --- Test 20: Year-Wise Multi-Sheet Full Excel Export -> Edit -> Re-Import Verification ---
  console.log('\nTest 20: Multi-Sheet Year-Wise Excel Export & Re-Import Verification');
  // Generate 1 receipt so Receipt Status reflects in Excel
  tplEngine.generatePendingReceipts([kavita.id]);
  const fullExport = await tplEngine.exportRosterToXlsxBytes();
  assert.deepStrictEqual(fullExport.sheetNames, ['1st Year', '2nd Year', '3rd Year'], 'Must create exact 3 year-wise sheets');
  assert.strictEqual(fullExport.totalStudents, 12, '10 default + 2 imported = 12 total students');

  const dummyFullPath = path.join(scratchDir, 'dummy_yearwise_export_test.xlsx');
  fs.writeFileSync(dummyFullPath, fullExport.bytes);

  const reReadFull = await tplEngine.parseXlsxData(fs.readFileSync(dummyFullPath));
  assert.deepStrictEqual(reReadFull.sheetNames, ['1st Year', '2nd Year', '3rd Year'], 'Parsed Excel sheets match year structure');
  assert.strictEqual(reReadFull.students.length, 12, 'All 12 students across all 3 year tabs must parse cleanly');

  const reImportStats = tplEngine.importStudentsDetailed(reReadFull.students);
  assert.strictEqual(reImportStats.addedCount, 0, 'Re-importing same exported workbook must NOT create duplicate students');
  assert.strictEqual(reImportStats.updatedCount, 12, 'Re-importing same workbook safely updates matching records');
  assert.strictEqual(tplEngine.students.length, 12);
  console.log('  ✓ Multi-Sheet Year-Wise Export -> Re-Import verified (3 sheets, 0 duplicates, 100% custom column fidelity).');

  // --- Test 21: Clean Un-Generated Receipts & Custom Preset / Default Template Manager ---
  console.log('\nTest 21: Clean Un-Generated Receipts, Custom Presets & Default Template');
  const presetEngine = new DocumentRegisterEngine();
  localStorage.clear();
  presetEngine.init();
  const sFresh = presetEngine.students[0];
  const rFresh = presetEngine.getOrCreateStudentReceipt(sFresh.id, 'ADMISSION');
  assert.strictEqual(rFresh.documents.every(d => !d.submitted && !d.date && !d.remarks), true, 'Un-generated student must have 0 pre-checked docs or sample remarks');

  const saveRes = presetEngine.saveTableAsPreset('ANM Document Student', ['AADHAAR CARD', 'ANM MARKSHEET', 'INC REGISTRATION'], true);
  assert.strictEqual(saveRes.presetName, 'ANM Document Student');
  assert.strictEqual(presetEngine.getDefaultPresetName(), 'ANM Document Student', 'Saved preset must become active Default Template');
  assert.ok(presetEngine.addDocumentToPreset('ANM Document Student', 'FITNESS CERTIFICATE'));
  assert.strictEqual(presetEngine.presets['ANM Document Student'].length, 4);

  const sNext = presetEngine.students[1];
  const rNextAnm = presetEngine.getOrCreateStudentReceipt(sNext.id, presetEngine.activePreset);
  assert.strictEqual(rNextAnm.documents.length, 4, 'Next un-generated student inherits ANM preset rows cleanly');
  assert.strictEqual(rNextAnm.documents.every(d => !d.submitted), true, 'Next student rows stay unchecked');
  assert.strictEqual(sNext.name, presetEngine.students[1].name, 'Student profile details remain preserved on preset change');
  console.log('  ✓ Clean Un-Generated Receipts & Unlimited Custom Presets + Default Template verified.');

  // --- Test 22: Generated Receipt Date Tracking & Delete Receipt Reset ---
  console.log('\nTest 22: Receipt Save/Generate Status & Delete Receipt Reset');
  presetEngine.toggleDocumentStatus(sFresh.id, 'ANM Document Student', 0);
  const rGen = presetEngine.getOrCreateStudentReceipt(sFresh.id, 'ANM Document Student');
  const savedGen = presetEngine.saveStudentReceipt(sFresh.id, 'ANM Document Student', rGen.documents, true, true);
  assert.strictEqual(savedGen.revision, 1);
  const genStatus = presetEngine.getStudentReceiptStatus(sFresh.id, 'ANM Document Student');
  assert.strictEqual(genStatus.isGenerated, true);
  assert.ok(genStatus.lastSaved, 'Generated receipt status must include lastSaved timestamp');

  assert.strictEqual(presetEngine.deleteStudentReceipt(sFresh.id, 'ANM Document Student'), true, 'Delete receipt must remove saved record');
  const afterDelStatus = presetEngine.getStudentReceiptStatus(sFresh.id, 'ANM Document Student');
  assert.strictEqual(afterDelStatus.isGenerated, false, 'Deleted receipt must revert student back to Not Generated');
  assert.strictEqual(afterDelStatus.state, 'pending');
  const rReset = presetEngine.getOrCreateStudentReceipt(sFresh.id, 'ANM Document Student');
  assert.strictEqual(rReset.documents.every(d => !d.submitted), true, 'Reset student table must start cleanly unchecked again');
  assert.ok(presetEngine.students.some(s => s.id === sFresh.id), 'Student profile must remain untouched after deleting receipt');
  console.log('  ✓ Receipt lifecycle Save -> Generated Date -> Delete & Reset Empty verified.');

  // --- Test 23: Recycle Bin Lifecycle (Move -> Restore -> Permanent Purge) ---
  console.log('\nTest 23: Recycle Bin Lifecycle (Receipt & Student Soft Delete, Restore, Permanent Purge)');
  assert.strictEqual(presetEngine.getRecycleBinItems().length, 1, 'Deleted receipt must be archived in Recycle Bin');
  const binItem = presetEngine.getRecycleBinItems()[0];
  assert.strictEqual(binItem.type, 'receipt');
  const restoredRes = presetEngine.restoreFromRecycleBin(binItem.binId);
  assert.strictEqual(restoredRes.success, true, 'Recycle Bin must restore archived receipt');
  assert.strictEqual(presetEngine.getRecycleBinItems().length, 0);
  assert.strictEqual(presetEngine.getStudentReceiptStatus(sFresh.id, 'ANM Document Student').isGenerated, true, 'Restored receipt must regain generated status');

  const delAgain = presetEngine.moveReceiptToRecycleBin(sFresh.id, 'ANM Document Student');
  assert.ok(delAgain && delAgain.binId);
  assert.strictEqual(presetEngine.permanentlyDeleteFromRecycleBin(delAgain.binId), true);
  assert.strictEqual(presetEngine.getRecycleBinItems().length, 0, 'Permanent delete must purge item completely');
  console.log('  ✓ Recycle Bin soft-delete -> restore -> permanent delete verified.');

  // --- Test 24: Badge Value Source & Custom Columns 1-to-1 Sync ---
  console.log('\nTest 24: Dynamic Badge Value Source & Custom Column Sync');
  const customCol = presetEngine.addCustomColumn('Mother Name');
  assert.ok(customCol && customCol.key === 'custom_mother_name');
  assert.strictEqual(presetEngine.settings.labels[customCol.key], 'MOTHER NAME');
  assert.ok(presetEngine.settings.enabledFields.some(f => f.key === customCol.key && f.isCustom), 'Custom column must sync into enabledFields');
  assert.ok(presetEngine.settings.canvasTemplate.elements[`field_${customCol.key}`], 'Custom column must sync into Canvas elements');

  presetEngine.updateStudent(sFresh.id, {
    rollNo: '777',
    customFields: { ...(sFresh.customFields || {}), [customCol.key]: 'SUNITA' }
  });
  presetEngine.saveSettings({ badgeValueSource: 'rollNo' });
  assert.strictEqual(presetEngine.getBadgeDisplayValue(presetEngine.students.find(s => s.id === sFresh.id)), '777');
  presetEngine.saveSettings({ badgeValueSource: customCol.key });
  assert.strictEqual(presetEngine.getBadgeDisplayValue(presetEngine.students.find(s => s.id === sFresh.id)), 'SUNITA');
  assert.strictEqual(presetEngine.updateCustomColumnLabel(customCol.key, 'Mothers Full Name'), true);
  assert.strictEqual(presetEngine.settings.labels[customCol.key], 'MOTHERS FULL NAME');
  console.log('  ✓ Dynamic Badge Value Source & Custom Column 1-to-1 sync verified.');

  // --- Test 25: 14 Built-in Premium White-Paper Designer Themes + Unlimited Custom Studio Presets ---
  console.log('\nTest 25: White-Paper Designer Studio Themes & Custom Preset Persistence');
  const { PREMIUM_LAYOUT_TEMPLATES } = await import('../document_register_logic.js');
  assert.ok(Array.isArray(PREMIUM_LAYOUT_TEMPLATES) && PREMIUM_LAYOUT_TEMPLATES.length >= 12, 'Must ship at least 12 curated premium A4 templates');
  assert.strictEqual(PREMIUM_LAYOUT_TEMPLATES.every(t => t.sheetBg === '#ffffff'), true, 'All studio templates keep crisp #ffffff white paper background');
  const appliedTpl = presetEngine.applyBuiltInPremiumTemplate('royal-sapphire');
  assert.strictEqual(appliedTpl.sheetTheme.id, 'royal-sapphire');
  assert.strictEqual(appliedTpl.sheetTheme.sheetBg, '#ffffff');
  assert.strictEqual(appliedTpl.sheetTheme.tableHeaderBg, '#1e40af');
  presetEngine.saveMasterTemplate('College Annual Blue Edition');
  assert.ok(presetEngine.settings.savedTemplatePresets['College Annual Blue Edition'], 'Custom studio layout must persist cleanly');
  assert.strictEqual(presetEngine.deleteSavedMasterTemplate('College Annual Blue Edition'), true);
  console.log('  ✓ 14 Premium Layout Templates & unlimited custom Studio Presets verified.');

  // --- Test 26: V5.2 Footer Order, 2-Way Field Rename/Delete/Restore, Label vs Value Styling & Smart PDF Naming ---
  console.log('\nTest 26: V5.2 2-Way Field CRUD, Date Below Clerk, Studio Split Style & Smart PDF Naming');
  const { DEFAULT_CANVAS_ELEMENTS } = await import('../document_register_logic.js');
  assert.ok(DEFAULT_CANVAS_ELEMENTS.dateRow.yMm > DEFAULT_CANVAS_ELEMENTS.sigClerk.yMm, 'Canvas dateRow must render strictly below Clerk signature');

  const addedBlood = presetEngine.addCustomColumn('Blood Group');
  assert.ok(addedBlood && addedBlood.key === 'custom_blood_group');
  assert.strictEqual(presetEngine.renameReceiptField('rollNo', 'Enrollment No.'), true);
  assert.strictEqual(presetEngine.settings.fieldColumnLabels.rollNo, 'Enrollment No.');
  assert.strictEqual(presetEngine.settings.labels.rollNo, 'ENROLLMENT NO.');

  assert.strictEqual(presetEngine.deleteReceiptField('category'), true);
  assert.ok(presetEngine.settings.deletedBuiltInFields.includes('category'));
  const schemaAfterDelete = presetEngine._getExcelColumnsSchema(false);
  assert.strictEqual(schemaAfterDelete.some(c => c.key === 'category'), false, 'Deleted built-in field must disappear from Excel/Student List schema');
  assert.strictEqual(presetEngine.restoreBuiltInField('category'), true);
  assert.strictEqual(presetEngine.settings.deletedBuiltInFields.includes('category'), false);

  presetEngine.updateCanvasFieldStyle('field_course', 'label', { color: '#1e40af', bold: true, fontSize: 13 });
  presetEngine.updateCanvasFieldStyle('field_course', 'value', { color: '#047857', italic: true, underline: false });
  const courseEl = presetEngine.settings.canvasTemplate.elements.field_course;
  assert.strictEqual(courseEl.labelStyle.color, '#1e40af');
  assert.strictEqual(courseEl.valueStyle.color, '#047857');
  assert.strictEqual(courseEl.valueStyle.italic, true);
  assert.strictEqual(courseEl.valueStyle.underline, false);

  const s1 = { name: 'SNEHA SURESH DESHMUKH', rollNo: '102' };
  const s2 = { name: 'VIJAY PUNVASI YADAV', rollNo: '103' };
  assert.strictEqual(presetEngine.buildSmartPdfFileNames([s1], 'combined', 'all').fileName, 'SNEHA_SURESH_DESHMUKH.pdf');
  assert.strictEqual(presetEngine.buildSmartPdfFileNames([s1, s2], 'combined', '1st Year').fileName, '1st_Year_Students_Receipts.pdf');
  const sep = presetEngine.buildSmartPdfFileNames([s1, s2], 'separate', 'all');
  assert.strictEqual(sep.files[0].fileName, '01_SNEHA_SURESH_DESHMUKH.pdf');
  assert.strictEqual(sep.files[1].fileName, '02_VIJAY_PUNVASI_YADAV.pdf');
  console.log('  ✓ V5.2 Footer Date order, 2-Way Field CRUD, Label/Value independent style & Smart PDF naming verified.');

  // --- Test 27: V5.3 Full-Palette 14 Themes, Line 1 Name + 1/2-Col, Symmetric Footer, Master Registry, Priority Badges & Date Col OFF ---
  console.log('\nTest 27: V5.3 Theme Palettes, Symmetric Footer, Line-1 Name Lock, Master Registry Badges & Date Col Toggle');
  assert.strictEqual(
    PREMIUM_LAYOUT_TEMPLATES.every(t => t.sheetBg === '#ffffff' && Boolean(t.fieldLabelColor) && Boolean(t.fieldValueColor)),
    true,
    'All 14 White-Paper themes must define harmonized fieldLabelColor & fieldValueColor'
  );
  const emSettings = presetEngine.applyBuiltInPremiumTemplate('emerald-clinical');
  assert.strictEqual(emSettings.canvasTemplate.elements.field_course.labelStyle.color, '#047857');
  assert.strictEqual(emSettings.canvasTemplate.elements.field_course.valueStyle.color, '#000000');
  assert.strictEqual(emSettings.canvasTemplate.elements.field_name.xMm, 12);
  assert.strictEqual(emSettings.canvasTemplate.elements.field_name.yMm, 37);
  assert.strictEqual(emSettings.canvasTemplate.elements.field_name.wMm, 158, 'Student Name must remain full-width on Line 1');

  // Symmetric signature footer auto-placement (2 vs 3 enabled)
  const sigTestEls = JSON.parse(JSON.stringify(DEFAULT_CANVAS_ELEMENTS));
  presetEngine.syncSignatureFooterPositions(sigTestEls, {
    clerk: { enabled: true }, student: { enabled: true }, principal: { enabled: false }
  });
  assert.strictEqual(sigTestEls.sigClerk.xMm, 14);
  assert.strictEqual(sigTestEls.sigStudent.xMm, 138, 'When Principal is OFF, Candidate Signature moves symmetrically to Right');
  presetEngine.syncSignatureFooterPositions(sigTestEls, {
    clerk: { enabled: true }, student: { enabled: true }, principal: { enabled: true }
  });
  assert.strictEqual(sigTestEls.sigStudent.xMm, 79, 'When all 3 signatures enabled, Candidate sits Center');
  assert.strictEqual(sigTestEls.sigPrincipal.xMm, 144);

  // Master Document Registry + Duplicate Guard + Global Priority Badges
  presetEngine.addMasterDocumentGlobal('ANTI RAGGING UNDERTAKING', 'optional');
  assert.strictEqual(presetEngine.getDocumentBadge('anti ragging undertaking'), 'optional');
  presetEngine.setDocumentBadgeGlobal('AADHAAR CARD', 'necessary');
  assert.strictEqual(presetEngine.getDocumentBadge('AADHAAR CARD'), 'necessary');
  assert.strictEqual(presetEngine.addDocumentToPreset('ADMISSION', 'AADHAAR CARD'), false, 'Preset duplicate doc must be blocked');
  assert.strictEqual(presetEngine.renameMasterDocumentGlobal('ANTI RAGGING UNDERTAKING', 'ANTI-RAGGING AFFIDAVIT'), true);
  assert.strictEqual(presetEngine.getDocumentBadge('ANTI-RAGGING AFFIDAVIT'), 'optional');

  // Date Column OFF toggle skips auto-stamping date on OK toggle while setting SUBMITTED
  const sDateOff = presetEngine.students[0];
  presetEngine.saveSettings({ showDateColumn: false });
  const toggledOffDoc = presetEngine.toggleDocumentStatus(sDateOff.id, presetEngine.activePreset, 0);
  assert.strictEqual(toggledOffDoc.submitted, true);
  assert.strictEqual(toggledOffDoc.remarks, 'SUBMITTED');
  assert.strictEqual(toggledOffDoc.date, '', 'Date must stay empty when Date Col is OFF');
  presetEngine.saveSettings({ showDateColumn: true });
  console.log('  ✓ V5.3 Themes, Symmetric Signatures, Line-1 Name Lock, Master Registry Badges & Date Col OFF verified.');

  // --- Test 28: V5.4 Copy Toggles, Custom Copy Labels, Strict Submit-Only Generated State & Legacy Empty Reset ---
  console.log('\nTest 28: V5.4 Copy Toggles, Custom Marathi/English Labels & Strict Submit-Only Generated Logic');
  const v54Engine = new DocumentRegisterEngine();
  localStorage.clear();
  v54Engine.init();
  const sCopy = v54Engine.students[0];
  const sEmptyAccidental = v54Engine.students[1];

  // Ticking a document row keeps receipt as Pending (draft) until explicit Submit / Print
  v54Engine.toggleDocumentStatus(sCopy.id, v54Engine.activePreset, 0);
  assert.strictEqual(v54Engine.getStudentReceiptStatus(sCopy.id).isGenerated, false, 'Row edit alone must NOT mark student Generated');

  // Explicit Submit marks student Generated
  const recCopy = v54Engine.getOrCreateStudentReceipt(sCopy.id);
  v54Engine.saveStudentReceipt(sCopy.id, v54Engine.activePreset, recCopy.documents, true, true);
  assert.strictEqual(v54Engine.getStudentReceiptStatus(sCopy.id).isGenerated, true, 'Explicit submit must mark student Generated');

  // Legacy accidental 0-submitted revision=0 saved record resets back to Pending on loadRecords
  const rawRecs = JSON.parse(localStorage.getItem(STORAGE_KEYS.RECORDS) || '{}');
  const accRec = v54Engine.getOrCreateStudentReceipt(sEmptyAccidental.id);
  rawRecs[`${sEmptyAccidental.id}_${v54Engine.activePreset}`] = {
    studentId: sEmptyAccidental.id,
    presetName: v54Engine.activePreset,
    documents: accRec.documents,
    revision: 0,
    isSaved: true,
    schemaVersion: 2
  };
  localStorage.setItem(STORAGE_KEYS.RECORDS, JSON.stringify(rawRecs));
  v54Engine.loadRecords();
  assert.strictEqual(v54Engine.getStudentReceiptStatus(sEmptyAccidental.id).isGenerated, false, 'Accidental empty saved record must reset to Pending on loadRecords');

  // Copy Toggles & Custom Marathi/English Labels (Both Copy 1 & Copy 2 enabled by default in V5.8)
  assert.deepStrictEqual(v54Engine.getActiveReceiptCopies().map(c => c.label), ['STUDENT COPY', 'COLLEGE COPY']);
  v54Engine.saveSettings({
    copyOptions: {
      studentCopyEnabled: true,
      studentCopyLabel: 'Customer Copy / विद्यार्थी प्रत',
      collegeCopyEnabled: true,
      collegeCopyLabel: 'महाविद्यालयीन प्रत'
    }
  });
  assert.deepStrictEqual(
    v54Engine.getActiveReceiptCopies().map(c => c.label),
    ['Customer Copy / विद्यार्थी प्रत', 'महाविद्यालयीन प्रत']
  );
  v54Engine.saveSettings({
    copyOptions: {
      studentCopyEnabled: false,
      studentCopyLabel: 'STUDENT COPY',
      collegeCopyEnabled: false,
      collegeCopyLabel: 'COLLEGE COPY'
    }
  });
  assert.deepStrictEqual(v54Engine.getActiveReceiptCopies().map(c => c.label), ['']);
  console.log('  ✓ V5.4 Copy Toggles, Custom Copy Labels & Strict Submit-Only Status verified.');

  // --- Test 29: V5.6 Direct Admission Date Persistence & Distinct Student/College Copy Keys ---
  console.log('\nTest 29: V5.6 Direct Admission Date Persistence & Distinct Copy Keys');
  v54Engine.updateStudent(sCopy.id, { admissionDate: '01/12/2026' });
  const updatedAdmStudent = v54Engine.students.find(st => st.id === sCopy.id);
  assert.strictEqual(updatedAdmStudent.admissionDate, '01/12/2026', 'Direct typed DD/MM/YYYY Admission Date must persist cleanly');
  v54Engine.saveSettings({
    copyOptions: {
      studentCopyEnabled: true,
      studentCopyLabel: 'STUDENT COPY',
      collegeCopyEnabled: true,
      collegeCopyLabel: 'COLLEGE COPY'
    }
  });
  const activeCopiesV56 = v54Engine.getActiveReceiptCopies();
  assert.deepStrictEqual(activeCopiesV56.map(c => c.key), ['student', 'college'], 'Must preserve student/college color keys cleanly');
  console.log('  ✓ V5.6 Direct Admission Date & Dual Colored Copy Keys verified.');

  // --- Test 30: V5.8 Master Defaults (20/20/12.5/10mm), Official 13 Docs + Badges, Modal API & Column Rename/Delete Sync ---
  console.log('\nTest 30: V5.8 Official 13 Docs, Updated Defaults, addOrUpdateDocumentWithPreset & Header Column Sync');
  const v57Engine = new DocumentRegisterEngine();
  localStorage.clear();
  v57Engine.init();
  assert.strictEqual(v57Engine.settings.rowHeight, 10.0, 'Default row height must be 10.0mm');
  assert.strictEqual(v57Engine.settings.tableFontSize, 12.5, 'Default table font must be 12.5px');
  assert.strictEqual(v57Engine.settings.headerLines[0].size, 20, 'College Name font size must be 20px');
  assert.strictEqual(v57Engine.settings.headerLines[1].size, 20, 'Document Title font size must be 20px');
  assert.strictEqual(v57Engine.settings.canvasTemplate.elements.field_name.fontSize, 12, 'Field font size must be 12px');
  assert.strictEqual(v57Engine.settings.canvasTemplate.elements.sigClerk.fontSize, 11, 'Footer signature font size must be 11px');

  // Official 13 Docs (10 necessary + 3 optional)
  assert.strictEqual(v57Engine.getDocumentBadge('AADHAAR CARD'), 'necessary');
  assert.strictEqual(v57Engine.getDocumentBadge('10TH MARKSHEET CERTIFICATE'), 'necessary');
  assert.strictEqual(v57Engine.getDocumentBadge('12TH MARKSHEET CERTIFICATE'), 'necessary');
  assert.strictEqual(v57Engine.getDocumentBadge('APAAR ID'), 'optional');
  assert.strictEqual(v57Engine.getDocumentBadge('CET ALLOTMENT LETTER'), 'optional');
  assert.strictEqual(v57Engine.getDocumentBadge('CET APPLICATION FORM'), 'optional');

  // Modal API: Add + Update
  assert.strictEqual(v57Engine.addOrUpdateDocumentWithPreset({ newTitle: 'DOMICILE & NATIONALITY CERT V2', badge: 'necessary', targetPreset: 'ADMISSION' }), true);
  assert.ok(v57Engine.presets['ADMISSION'].includes('DOMICILE & NATIONALITY CERT V2'));
  assert.strictEqual(v57Engine.getDocumentBadge('DOMICILE & NATIONALITY CERT V2'), 'necessary');

  assert.strictEqual(v57Engine.addOrUpdateDocumentWithPreset({ oldTitle: 'DOMICILE & NATIONALITY CERT V2', newTitle: 'BOND AFFIDAVIT', badge: 'optional', targetPreset: 'ADMISSION' }), true);
  assert.ok(v57Engine.presets['ADMISSION'].includes('BOND AFFIDAVIT'));
  assert.strictEqual(v57Engine.getDocumentBadge('BOND AFFIDAVIT'), 'optional');

  // Column Header Rename & Delete + Restore 2-way Sync
  assert.strictEqual(v57Engine.renameReceiptField('rollNo', 'Seat No'), true);
  assert.strictEqual(v57Engine.settings.fieldColumnLabels.rollNo, 'Seat No');
  assert.strictEqual(v57Engine.deleteReceiptField('dob'), true);
  assert.ok(v57Engine.settings.deletedBuiltInFields.includes('dob'));
  assert.strictEqual(v57Engine.restoreBuiltInField('dob'), true);
  assert.ok(!v57Engine.settings.deletedBuiltInFields.includes('dob'));
  console.log('  ✓ V5.8 Defaults, 13 Official Docs + Badges, Modal API & Column Sync verified.');

  // --- Test 31: Official 13-Doc Single Preset, Legacy Preset Pruning, Custom Copy Colors ---
  console.log('\nTest 31: Official 13-Doc Single Preset, Legacy Clutter Pruning & Custom Copy Colors');
  localStorage.clear();
  localStorage.setItem('docmitra_docreg_presets', JSON.stringify({
    'MAHA DBT': ['OLD DOC'],
    'GNM BATCH 2026': ['OLD DOC 2'],
    'ADMISSION': ['STALE1', 'STALE2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14'],
    'MY CUSTOM PRESET': ['AADHAAR CARD']
  }));
  const cp99 = new DocumentRegisterEngine();
  cp99.init();
  assert.strictEqual(cp99.presets['MAHA DBT'], undefined, 'Legacy MAHA DBT clutter preset must be pruned');
  assert.strictEqual(cp99.presets['GNM BATCH 2026'], undefined, 'Legacy GNM BATCH 2026 clutter preset must be pruned');
  assert.strictEqual(cp99.presets['ADMISSION'].length, 13, 'ADMISSION must have exact 13 official docs');
  assert.strictEqual(cp99.presets['EXTRA'].length, 19, 'EXTRA must have exact 19 official docs');
  assert.ok(cp99.presets['MY CUSTOM PRESET'], 'Custom user presets must be preserved');
  assert.strictEqual(cp99.settings.sheetTheme.id, 'heritage-gold', 'Default theme must be Imperial Gold Diploma');
  cp99.saveSettings({
    copyOptions: {
      studentCopyEnabled: true,
      studentCopyLabel: 'STUDENT COPY',
      studentCopyColor: '#15803d',
      collegeCopyEnabled: true,
      collegeCopyLabel: 'COLLEGE COPY',
      collegeCopyColor: '#b91c1c'
    }
  });
  const customColorCopies = cp99.getActiveReceiptCopies();
  assert.strictEqual(customColorCopies[0].color, '#15803d');
  assert.strictEqual(customColorCopies[1].color, '#b91c1c');
  console.log('  ✓ Official 13-Doc Preset, Pruning & Custom Copy Colors verified.');

  // --- Test 32: V5.8 Genericized Defaults, CET APP/AIR NO Columns, Corner Badge Style & Copy Pill Options ---
  console.log('\nTest 32: V5.8 Imperial Gold Studio Snapshot, CET APP/AIR NO, Corner Badge Style & Generic Names');
  localStorage.clear();
  const v58 = new DocumentRegisterEngine();
  v58.init();
  assert.ok(!String(v58.settings.collegeName).includes('DEOMOGRA'), 'Default college name must be genericized (no personal institute leak)');
  assert.ok(!String(v58.settings.signatures.clerk.clerkName).includes('VIJAY'), 'Default clerk name must be genericized');
  assert.strictEqual(v58.settings.signatures.clerk.title, 'Clerk / Receiver');
  assert.strictEqual(v58.settings.signatures.principal.enabled, true);
  assert.strictEqual(v58.settings.signatures.principal.subtitle, 'DR. S. K. DESHMUKH');
  assert.ok(!v58.students.some(s => s.name.includes('VIJAY')), 'Dummy students must use generic names');
  assert.strictEqual(v58.settings.studentFieldsLayout, '2-col');
  assert.strictEqual(v58.settings.visibleReceiptFields.custom_cet_app, true);
  assert.strictEqual(v58.settings.visibleReceiptFields.custom_air_no, true);
  assert.strictEqual(v58.settings.showDateColumn, false);
  assert.strictEqual(v58.settings.badgeStyle.numberFontSize, 15.5);
  assert.strictEqual(v58.settings.badgeValueSource, 'rollNo');
  assert.strictEqual(v58.settings.copyOptions.studentCopyStyle, 'outline');
  assert.strictEqual(v58.settings.copyOptions.collegeCopyStyle, 'outline');

  v58.saveSettings({
    badgeShape: 'circle',
    badgeLabel: 'SEAT NO.',
    badgeStyle: {
      shape: 'circle',
      borderStyle: 'dotted',
      labelFontSize: 8.5,
      numberFontSize: 17,
      labelColor: '#be123c',
      numberColor: '#1d4ed8',
      borderColor: '#15803d'
    }
  });
  const s32 = v58.settings;
  assert.strictEqual(s32.badgeStyle.borderStyle, 'dotted');
  assert.strictEqual(s32.badgeStyle.numberFontSize, 17);
  assert.strictEqual(s32.badgeStyle.borderColor, '#15803d');
  console.log('  ✓ V5.8 Genericized Defaults, CET APP/AIR NO, Corner Badge Style & Copy Pill Options verified.');

  // --- Test 33: Unified Document Linking Auto-OK & VIA Remarks in Receipt Toggle ---
  console.log('\nTest 33: Document Register Auto-OK & VIA Remarks Propagation via Linked Rules');
  const linkStu = v58.students[0];
  v58.addCustomPreset('LINK_CHECK_PRESET', [
    '10TH MARKSHEET CERTIFICATE',
    '10TH PASSING CERTIFICATE',
    '10TH MARKSHEET AND PASSING CERTIFICATE',
    'DOMICILE CERTIFICATE'
  ]);
  const r33 = v58.getOrCreateStudentReceipt(linkStu.id, 'LINK_CHECK_PRESET');
  assert.strictEqual(r33.documents.length, 4);

  // Tick Combined doc (index 2: 10TH MARKSHEET AND PASSING CERTIFICATE)
  v58.toggleDocumentStatus(linkStu.id, 'LINK_CHECK_PRESET', 2);
  const afterCombOn = v58.getOrCreateStudentReceipt(linkStu.id, 'LINK_CHECK_PRESET').documents;
  assert.strictEqual(afterCombOn[0].submitted, true);
  assert.strictEqual(afterCombOn[1].submitted, true);
  assert.ok(afterCombOn[0].remarks.startsWith('VIA '), `Expected VIA remark on Part 1, got: ${afterCombOn[0].remarks}`);
  assert.ok(afterCombOn[1].remarks.startsWith('VIA '), `Expected VIA remark on Part 2, got: ${afterCombOn[1].remarks}`);
  assert.strictEqual(afterCombOn[3].submitted, false, 'Unlinked doc must remain untouched');

  // Un-tick Combined -> auto-marked siblings untick cleanly (preserving manual remarks if set)
  afterCombOn[1].remarks = 'MANUAL ORIGINAL VERIFIED';
  v58.saveStudentReceipt(linkStu.id, 'LINK_CHECK_PRESET', afterCombOn, false);
  v58.toggleDocumentStatus(linkStu.id, 'LINK_CHECK_PRESET', 2);
  const afterCombOff = v58.getOrCreateStudentReceipt(linkStu.id, 'LINK_CHECK_PRESET').documents;
  assert.strictEqual(afterCombOff[0].submitted, false, 'Auto-marked VIA sibling must untick cleanly');
  assert.strictEqual(afterCombOff[1].submitted, true, 'Manually remarked sibling must stay intact');
  console.log('  ✓ Document Register Unified Linking Auto-OK & VIA Remarks verified.');

  // --- Test 34: Active Theme Inheritance on New Custom Columns, Theme Badge Sync & Copy Fill/Border Colors ---
  console.log('\nTest 34: Active Theme Inheritance on addCustomColumn & Copy Badge Fill/Border Colors');
  localStorage.clear();
  const themeEngine = new DocumentRegisterEngine();
  themeEngine.init();
  themeEngine.applyBuiltInPremiumTemplate('burgundy-crest');
  assert.strictEqual(themeEngine.settings.sheetTheme.id, 'burgundy-crest');
  assert.strictEqual(themeEngine.settings.badgeStyle.borderColor, '#9f1239', 'Badge border must harmonize with applied theme');

  const srCol = themeEngine.addCustomColumn('SR NO');
  assert.ok(srCol && srCol.key === 'custom_sr_no');
  const srCanvasEl = themeEngine.settings.canvasTemplate.elements[`field_${srCol.key}`];
  assert.strictEqual(srCanvasEl.color, '#9f1239', 'New custom field must inherit active theme fieldLabelColor');
  assert.strictEqual(srCanvasEl.labelStyle.color, '#9f1239', 'New custom field labelStyle must match active theme');
  assert.strictEqual(srCanvasEl.valueStyle.color, '#000000', 'New custom field merged value must stay crisp #000000');
  assert.strictEqual(srCanvasEl.valueStyle.bold, true, 'New custom field merged value must stay bold');

  themeEngine.saveSettings({
    copyOptions: {
      studentCopyEnabled: true,
      studentCopyLabel: 'STUDENT COPY',
      studentCopyColor: '#ffffff',
      studentCopyBg: '#065f46',
      studentCopyBorder: '#047857',
      studentCopyStyle: 'solid',
      collegeCopyEnabled: true,
      collegeCopyLabel: 'OFFICE COPY',
      collegeCopyColor: '#9f1239',
      collegeCopyBg: '#fff1f2',
      collegeCopyBorder: '#be123c',
      collegeCopyStyle: 'outline'
    }
  });
  const c34 = themeEngine.getActiveReceiptCopies();
  assert.strictEqual(c34[0].bg, '#065f46', 'Copy 1 inner fill background must persist');
  assert.strictEqual(c34[0].border, '#047857', 'Copy 1 border color must persist');
  assert.strictEqual(c34[1].bg, '#fff1f2', 'Copy 2 inner fill background must persist');
  assert.strictEqual(c34[1].border, '#be123c', 'Copy 2 border color must persist');
  console.log('  ✓ Active Theme Inheritance & Independent Copy Badge Fill/Border Colors verified.');

  console.log('\n🎉 ALL 34 UNIT TESTS PASSED 100%! (Document Register Full Verification)\n');
}

runTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
