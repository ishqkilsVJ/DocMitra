/**
 * DocMitra Automated GitHub Release Publisher
 * Usage: node scripts/publish-release.mjs <CP-XXX> [Release Summary] [path/to/app.exe]
 * Uses local git credential helper (zero tokens stored in repository).
 */

import fs from 'fs';
import { execSync } from 'child_process';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const REPO = 'ishqkilsVJ/DocMitra';

function getGitHubTokenFromGitCredential() {
  const input = 'protocol=https\nhost=github.com\n\n';
  const out = execSync('git credential fill', {
    input,
    cwd: ROOT,
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe']
  });
  for (const line of out.split(/\r?\n/)) {
    if (line.startsWith('password=')) {
      return line.slice('password='.length).trim();
    }
  }
  throw new Error('Could not resolve GitHub credential password from git credential helper.');
}

function syncVersionAndBuildUi(tag) {
  const buildInfoPath = resolve(ROOT, 'src/core/build-info.js');
  const tauriConfPath = resolve(ROOT, 'src-tauri/tauri.conf.json');
  const cargoTomlPath = resolve(ROOT, 'src-tauri/Cargo.toml');
  const indexHtmlPath = resolve(ROOT, 'app/index.html');

  const biText = fs.readFileSync(buildInfoPath, 'utf8');
  const verMatch = biText.match(/version:\s*'([^']+)'/);
  const version = verMatch ? verMatch[1] : '2.0.3';
  const cpNumMatch = tag.match(/CP-(\d+)/i);
  if (cpNumMatch) {
    const updatedBi = biText
      .replace(/checkpoint:\s*'CP-\d+'/, `checkpoint: '${tag.toUpperCase()}'`)
      .replace(/checkpointNumber:\s*\d+/, `checkpointNumber: ${parseInt(cpNumMatch[1], 10)}`);
    if (updatedBi !== biText) fs.writeFileSync(buildInfoPath, updatedBi, 'utf8');
  }

  // Sync tauri.conf.json
  const tc = JSON.parse(fs.readFileSync(tauriConfPath, 'utf8'));
  if (tc.version !== version) {
    tc.version = version;
    fs.writeFileSync(tauriConfPath, JSON.stringify(tc, null, 2) + '\n', 'utf8');
  }

  // Sync Cargo.toml
  const cargo = fs.readFileSync(cargoTomlPath, 'utf8');
  const updatedCargo = cargo.replace(/^(version\s*=\s*)"[^"]+"/m, `$1"${version}"`);
  if (updatedCargo !== cargo) fs.writeFileSync(cargoTomlPath, updatedCargo, 'utf8');

  // Sync app/index.html splash, header & about versions
  let html = fs.readFileSync(indexHtmlPath, 'utf8');
  html = html
    .replace(/(id="splashVersionBadge"[^>]*>)v[\d.]+(<\/span>)/, `$1v${version}$2`)
    .replace(/(id="appHeaderVersionPill"[^>]*>)v[\d.]+(<\/span>)/, `$1v${version}$2`)
    .replace(/CP-\d+\s*\(v[\d.]+\)/g, `${tag.toUpperCase()} (v${version})`);
  fs.writeFileSync(indexHtmlPath, html, 'utf8');

  console.log(`[DocMitra Release] Verified/Synced v${version} (${tag.toUpperCase()}) & compiling Tailwind + UI bundle...`);
  execSync('node build-ui.js', { cwd: ROOT, stdio: 'inherit' });
}

async function run() {
  const tag = process.argv[2];
  const summary = process.argv[3] || `DocMitra Checkpoint ${tag || 'Release'}`;
  const exePath = resolve(ROOT, process.argv[4] || 'src-tauri/target/release/app.exe');

  if (!tag || !/^CP-\d+$/i.test(tag)) {
    throw new Error('Provide a valid checkpoint tag, e.g.: node scripts/publish-release.mjs CP-086 "Summary"');
  }

  syncVersionAndBuildUi(tag);

  if (!fs.existsSync(exePath)) {
    throw new Error(`Compiled executable not found at: ${exePath}`);
  }

  const exeBytes = fs.readFileSync(exePath);
  if (exeBytes.length < 1_000_000 || exeBytes[0] !== 0x4D || exeBytes[1] !== 0x5A) {
    throw new Error(`Invalid Windows PE executable at: ${exePath}`);
  }

  const token = getGitHubTokenFromGitCredential();
  const headers = {
    'Authorization': `Bearer ${token}`,
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'DocMitra-Release-Publisher'
  };

  // Build recent changelog notes from CHECKPOINT_LOG.md
  let recentNotes = summary;
  const logPath = resolve(ROOT, 'CHECKPOINT_LOG.md');
  if (fs.existsSync(logPath)) {
    const lines = fs.readFileSync(logPath, 'utf8')
      .split(/\r?\n/)
      .filter(l => l.startsWith('| **`CP-'));
    const latestLines = lines.slice(-5).reverse().map(l => {
      const cols = l.split('|').map(c => c.trim());
      return cols.length >= 6 ? `- ${cols[1]} (${cols[3]}): ${cols[5]}` : null;
    }).filter(Boolean);
    if (latestLines.length > 0) {
      recentNotes = `${summary}\n\n### Recent Checkpoints Included\n${latestLines.join('\n')}`;
    }
  }

  // Check if release for tag already exists
  let release = null;
  const checkResp = await fetch(`https://api.github.com/repos/${REPO}/releases/tags/${encodeURIComponent(tag)}`, { headers });
  if (checkResp.ok) {
    release = await checkResp.json();
    // Delete any existing DocMitra-app.exe asset so re-upload is atomic
    for (const asset of (release.assets || [])) {
      if (asset.name === 'DocMitra-app.exe') {
        await fetch(`https://api.github.com/repos/${REPO}/releases/assets/${asset.id}`, {
          method: 'DELETE',
          headers
        });
      }
    }
    const patchResp = await fetch(`https://api.github.com/repos/${REPO}/releases/${release.id}`, {
      method: 'PATCH',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: `DocMitra ${tag}`,
        body: recentNotes,
        draft: false,
        prerelease: false
      })
    });
    if (patchResp.ok) release = await patchResp.json();
  } else {
    const createResp = await fetch(`https://api.github.com/repos/${REPO}/releases`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tag_name: tag,
        target_commitish: 'main',
        name: `DocMitra ${tag}`,
        body: recentNotes,
        draft: false,
        prerelease: false
      })
    });
    if (!createResp.ok) {
      const errText = await createResp.text();
      throw new Error(`Failed creating GitHub Release ${tag}: HTTP ${createResp.status} ${errText}`);
    }
    release = await createResp.json();
  }

  const uploadBase = String(release.upload_url || '').replace(/\{.*\}/, '');
  const uploadUrl = `${uploadBase}?name=DocMitra-app.exe`;
  const uploadResp = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      ...headers,
      'Content-Type': 'application/octet-stream',
      'Content-Length': String(exeBytes.length)
    },
    body: exeBytes
  });

  if (!uploadResp.ok) {
    const errText = await uploadResp.text();
    throw new Error(`Asset upload failed: HTTP ${uploadResp.status} ${errText}`);
  }

  const uploadedAsset = await uploadResp.json();
  console.log(`[DocMitra Release] Published ${tag} -> ${uploadedAsset.browser_download_url} (${exeBytes.length} bytes)`);
}

run().catch((err) => {
  console.error('[DocMitra Release] Failed:', err.message);
  process.exit(1);
});
