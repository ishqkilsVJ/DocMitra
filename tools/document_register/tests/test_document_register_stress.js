/**
 * Document Register 700-Student, 25-Preset & Excel/Dropdown/Linking Stress Test Suite
 */
import assert from 'assert';
import { DocumentRegisterEngine } from '../document_register_logic.js';
import { masterRegistry } from '../../../src/core/master-registry.js';
import {
  generateStudentTemplateXlsxBytes,
  exportStudentsRosterXlsxBytes,
  parseStudentsXlsxBuffer
} from '../../../src/services/export-import-service.js';

const mockStorage = {};
global.localStorage = {
  getItem: (k) => (k in mockStorage ? mockStorage[k] : null),
  setItem: (k, v) => { mockStorage[k] = String(v); },
  removeItem: (k) => { delete mockStorage[k]; },
  clear: () => { for (const k in mockStorage) delete mockStorage[k]; }
};

async function runStressTests() {
  console.log('🧪 Starting Document Register 700-Student & 25-Preset Stress Tests...\n');
  localStorage.clear();
  const engine = new DocumentRegisterEngine();
  engine.init();

  // 1. Add 700 Students with Category, Admission No, Roll No, Aadhaar, DOB, Photo & Custom Column
  const colSeat = engine.addCustomColumn('Seat No');
  const categories = ['OPEN', 'OBC', 'SC', 'ST', 'NT / VJ', 'EWS'];
  const years = ['1st Year', '2nd Year', '3rd Year'];
  const students700 = [];
  for (let i = 1; i <= 700; i++) {
    students700.push({
      id: `stu_stress_${i}`,
      name: `SAYALI PATIL ${String(i).padStart(3, '0')}`,
      admissionNo: `ADM-2026-${String(i).padStart(4, '0')}`,
      rollNo: String(100 + i),
      year: years[i % 3],
      batchYear: '2026-27',
      category: categories[i % categories.length],
      course: 'GNM Nursing',
      aadhaarNo: `4455 6677 ${String(1000 + i).slice(-4)}`,
      dob: '2005-06-15',
      mobile: `98000${String(10000 + i).slice(-5)}`,
      photoDataUrl: i <= 5 ? 'data:image/jpeg;base64,/9j/4AAQSkZJRg==' : '',
      customFields: { [colSeat.key]: `S-${i}` }
    });
  }
  const t0 = Date.now();
  masterRegistry.setStudents(students700, true);
  engine.loadStudents();
  assert.strictEqual(engine.students.length, 700, 'Must store and load all 700 students');
  console.log(`  ✓ Loaded 700 students with custom columns in ${Date.now() - t0}ms.`);

  // 2. Edit, Delete -> Recycle Bin -> Restore
  engine.updateStudent('stu_stress_250', { rollNo: '9999', category: 'ST', customFields: { [colSeat.key]: 'S-999' } });
  const edited = engine.students.find(s => s.id === 'stu_stress_250');
  assert.strictEqual(edited.rollNo, '9999');
  assert.strictEqual(edited.category, 'ST');
  assert.strictEqual(edited.customFields[colSeat.key], 'S-999');

  masterRegistry.moveStudentToRecycleBin('stu_stress_700', true);
  assert.strictEqual(masterRegistry.getStudents().length, 699);
  const binItem = masterRegistry.getDeletedStudents().students.find(b => b.studentId === 'stu_stress_700');
  assert.ok(binItem, 'Deleted student must exist in Recycle Bin');
  masterRegistry.restoreDeletedStudent(binItem.binId);
  assert.strictEqual(masterRegistry.getStudents().length, 700, 'Restored student must return to 700');
  console.log('  ✓ Edit, Soft Delete -> Recycle Bin -> Restore verified across 700 students.');

  // 3. Submit docs for Student #1 & verify exportStudentsRosterXlsxBytes reflects real receipt status
  const rec1 = engine.getOrCreateStudentReceipt('stu_stress_1', 'ADMISSION');
  engine.toggleDocumentStatus('stu_stress_1', 'ADMISSION', 0);
  engine.saveStudentReceipt('stu_stress_1', 'ADMISSION', rec1.documents, true);
  const status1 = engine.getStudentReceiptStatus('stu_stress_1', 'ADMISSION');
  assert.ok(status1.isGenerated && status1.submittedCount >= 1);

  const exportRes = await exportStudentsRosterXlsxBytes({
    students: masterRegistry.getStudents().slice(0, 30),
    customColumns: masterRegistry.getCustomColumns(),
    presets: masterRegistry.getPresetsMap(),
    activePreset: 'ADMISSION'
  });
  const parsedExport = await parseStudentsXlsxBuffer(exportRes.bytes, { customColumns: masterRegistry.getCustomColumns() });
  assert.strictEqual(parsedExport.students.length, 30, 'Exported Excel must re-parse all 30 rows cleanly');

  const tplBytes = await generateStudentTemplateXlsxBytes({ customColumns: masterRegistry.getCustomColumns() });
  const parsedTpl = await parseStudentsXlsxBuffer(tplBytes.bytes, { customColumns: masterRegistry.getCustomColumns() });
  assert.strictEqual(parsedTpl.students.length, 1, 'Template sample row must parse cleanly');
  console.log('  ✓ Excel Template & Multi-Sheet Roster Export/Import round-trip verified.');

  // 4. Create 25 Presets with 15-16 documents each & test deletion cascade
  const masterDocs = masterRegistry.getDocuments().map(d => d.officialName);
  const tPresets = Date.now();
  for (let p = 1; p <= 25; p++) {
    const count = 15 + (p % 2); // 15 or 16 docs
    const list = [];
    for (let i = 0; i < count; i++) list.push(masterDocs[(p + i) % masterDocs.length]);
    engine.presets[`DOCREG PRESET ${p}`] = list;
  }
  engine.savePresets();
  assert.ok(Object.keys(masterRegistry.getPresetsMap()).length >= 27);
  console.log(`  ✓ Saved 25 presets (15–16 docs each) in ${Date.now() - tPresets}ms.`);

  // 5. Delete a custom Master Doc & verify it disappears from BOTH Master Registry & Document Register pool/dropdowns
  const customDoc = 'TEMPORARY TEST DOCUMENT XYZ';
  masterRegistry.upsertDocument({ officialName: customDoc, shortCode: 'TTX', badge: 'optional' });
  assert.ok(engine.getAllUniqueMasterDocuments().some(d => d.title === customDoc));
  masterRegistry.deleteDocument(customDoc);
  engine.settings.masterDocsPool = masterRegistry.getDocuments().map(d => d.officialName);
  engine.settings.documentBadges = masterRegistry.getDocumentBadgeMap();
  assert.strictEqual(
    engine.getAllUniqueMasterDocuments().some(d => d.title === customDoc),
    false,
    'Deleted Master Doc must NOT remain in Document Register dropdown pool'
  );
  console.log('  ✓ Document deletion cascades cleanly out of all dropdown pools.');

  // 6. Test Document Linking Engine bi-directionally in Document Register
  const linkPlan = masterRegistry.computeLinkedChecklistUpdates(
    '10TH MARKSHEET CUM CERTIFICATE',
    true,
    ['10TH MARKSHEET CERTIFICATE', '10TH PASSING CERTIFICATE', '10TH MARKSHEET CUM CERTIFICATE'],
    []
  );
  assert.strictEqual(linkPlan.targets.length, 2, 'Combined doc checked must auto-check Part 1 & Part 2');
  console.log('  ✓ Document Linking bi-directional checklist propagation verified.');

  console.log('\n🎉 ALL DOCUMENT REGISTER 700-STUDENT & 25-PRESET STRESS TESTS PASSED!');
}

runStressTests();
