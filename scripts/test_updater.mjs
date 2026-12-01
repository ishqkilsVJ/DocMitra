import assert from 'assert';
import { DOCMITRA_BUILD_INFO } from '../src/core/build-info.js';
import { parseCheckpointNumber, isNewerCheckpointOrVersion } from '../src/services/updater-service.js';

console.log('🧪 Running DocMitra Checkpoint Self-Updater Tests...');

assert.strictEqual(DOCMITRA_BUILD_INFO.repo, 'ishqkilsVJ/DocMitra');
assert.strictEqual(parseCheckpointNumber('CP-086'), 86);
assert.strictEqual(parseCheckpointNumber('CP-101'), 101);

// 15-day / 15-checkpoint skip jump
assert.strictEqual(isNewerCheckpointOrVersion('CP-086', '1.4.6', 'CP-101', 'DocMitra CP-101'), true, 'Skipped 15 checkpoints must trigger update');
assert.strictEqual(isNewerCheckpointOrVersion('CP-086', '1.4.6', 'CP-086', 'DocMitra CP-086'), false, 'Same checkpoint must report up-to-date');
assert.strictEqual(isNewerCheckpointOrVersion('CP-086', '1.4.6', 'CP-085', 'DocMitra CP-085'), false, 'Older checkpoint must not trigger downgrade');
assert.strictEqual(isNewerCheckpointOrVersion('', '1.4.6', 'v1.5.0'), true, 'Semver fallback comparison must work');

console.log('🎉 ALL UPDATER TESTS PASSED 100%!');
