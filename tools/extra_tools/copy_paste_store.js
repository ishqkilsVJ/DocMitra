/**
 * tools/extra_tools/copy_paste_store.js
 * DocMitra Extra Tools — Pure Copy-Paste History, Presets & Clipboard Sync Engine
 * Zero DOM dependencies. Shared cleanly by Main Workspace & Always-On-Top Floating Dock.
 */

export const COPY_PASTE_STORAGE_KEY = 'docmitra_copy_paste_state_v1';
export const MAX_HISTORY_ITEMS = 100;

function makeId(prefix = 'cp') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createDefaultCopyPasteState() {
  return {
    version: 1,
    autoCapture: true,
    activePresetId: 'preset_swayam',
    floatTab: 'history',
    history: [],
    presets: [
      { id: 'preset_swayam', name: 'Swayam Portal', items: [] },
      { id: 'preset_mahadbt', name: 'MahaDBT', items: [] },
      { id: 'preset_college', name: 'College Details', items: [] }
    ]
  };
}

export function loadCopyPasteState(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  const fallback = createDefaultCopyPasteState();
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(COPY_PASTE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    const presets = Array.isArray(parsed.presets) && parsed.presets.length > 0
      ? parsed.presets.map(p => ({
          id: String(p.id || makeId('preset')),
          name: String(p.name || 'Untitled Preset'),
          items: Array.isArray(p.items)
            ? p.items.map(it => ({
                id: String(it.id || makeId('snip')),
                title: String(it.title || ''),
                value: String(it.value ?? ''),
                isSensitive: Boolean(it.isSensitive),
                createdAt: Number(it.createdAt || Date.now())
              })).filter(it => it.value.length > 0)
            : []
        }))
      : fallback.presets;

    const activePresetId = presets.some(p => p.id === parsed.activePresetId)
      ? parsed.activePresetId
      : presets[0].id;

    const history = Array.isArray(parsed.history)
      ? parsed.history
          .map(h => ({
            id: String(h.id || makeId('hist')),
            text: String(h.text ?? ''),
            copiedAt: Number(h.copiedAt || Date.now()),
            isSensitive: Boolean(h.isSensitive)
          }))
          .filter(h => h.text.trim().length > 0)
          .slice(0, MAX_HISTORY_ITEMS)
      : [];

    return {
      version: 1,
      autoCapture: parsed.autoCapture !== false,
      activePresetId,
      floatTab: parsed.floatTab === 'presets' ? 'presets' : 'history',
      history,
      presets
    };
  } catch (err) {
    console.warn('[CopyPasteStore] Failed to parse state, using default:', err);
    return fallback;
  }
}

export function saveCopyPasteState(state, storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage || !state) return;
  try {
    storage.setItem(COPY_PASTE_STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('[CopyPasteStore] Failed to save state:', err);
  }
}

export function pushHistoryItem(state, rawText, maxItems = MAX_HISTORY_ITEMS) {
  const text = String(rawText ?? '');
  if (!text.trim()) return { state, added: false };

  const existingIdx = state.history.findIndex(h => h.text === text);
  const wasSensitive = existingIdx !== -1 ? Boolean(state.history[existingIdx].isSensitive) : false;

  const filtered = existingIdx !== -1
    ? state.history.filter((_, i) => i !== existingIdx)
    : state.history;

  const nextEntry = {
    id: existingIdx !== -1 ? state.history[existingIdx].id : makeId('hist'),
    text,
    copiedAt: Date.now(),
    isSensitive: wasSensitive
  };

  const nextHistory = [nextEntry, ...filtered].slice(0, maxItems);
  return {
    state: { ...state, history: nextHistory },
    added: true,
    entry: nextEntry
  };
}

export function removeHistoryItem(state, id) {
  return {
    ...state,
    history: state.history.filter(h => h.id !== id)
  };
}

export function toggleHistorySensitive(state, id) {
  return {
    ...state,
    history: state.history.map(h => h.id === id ? { ...h, isSensitive: !h.isSensitive } : h)
  };
}

export function clearHistory(state) {
  return {
    ...state,
    history: []
  };
}

export function createPreset(state, name) {
  const cleanName = String(name || '').trim();
  if (!cleanName) return { state, preset: null };
  const duplicate = state.presets.find(p => p.name.toLowerCase() === cleanName.toLowerCase());
  if (duplicate) {
    return {
      state: { ...state, activePresetId: duplicate.id },
      preset: duplicate,
      existed: true
    };
  }
  const preset = { id: makeId('preset'), name: cleanName, items: [] };
  return {
    state: {
      ...state,
      presets: [...state.presets, preset],
      activePresetId: preset.id
    },
    preset
  };
}

export function renamePreset(state, presetId, newName) {
  const cleanName = String(newName || '').trim();
  if (!cleanName) return state;
  return {
    ...state,
    presets: state.presets.map(p => p.id === presetId ? { ...p, name: cleanName } : p)
  };
}

export function deletePreset(state, presetId) {
  if (state.presets.length <= 1) {
    // Keep at least one preset container, clear its items cleanly
    return {
      ...state,
      presets: state.presets.map(p => p.id === presetId ? { ...p, items: [] } : p)
    };
  }
  const nextPresets = state.presets.filter(p => p.id !== presetId);
  const nextActive = state.activePresetId === presetId ? nextPresets[0].id : state.activePresetId;
  return {
    ...state,
    presets: nextPresets,
    activePresetId: nextActive
  };
}

export function addPresetItem(state, presetId, { title, value, isSensitive = false }) {
  const cleanValue = String(value ?? '');
  if (!cleanValue.trim()) return { state, item: null };
  const cleanTitle = String(title || '').trim() || deriveDefaultTitle(cleanValue);

  const newItem = {
    id: makeId('snip'),
    title: cleanTitle,
    value: cleanValue,
    isSensitive: Boolean(isSensitive),
    createdAt: Date.now()
  };

  return {
    state: {
      ...state,
      presets: state.presets.map(p => {
        if (p.id !== presetId) return p;
        const deduped = p.items.filter(it => it.value !== cleanValue);
        return { ...p, items: [newItem, ...deduped] };
      })
    },
    item: newItem
  };
}

export function updatePresetItem(state, presetId, itemId, { title, value, isSensitive }) {
  const cleanValue = String(value ?? '');
  if (!cleanValue.trim()) return state;
  const cleanTitle = String(title || '').trim() || deriveDefaultTitle(cleanValue);
  return {
    ...state,
    presets: state.presets.map(p => {
      if (p.id !== presetId) return p;
      return {
        ...p,
        items: p.items.map(it => it.id === itemId
          ? { ...it, title: cleanTitle, value: cleanValue, isSensitive: Boolean(isSensitive) }
          : it)
      };
    })
  };
}

export function deletePresetItem(state, presetId, itemId) {
  return {
    ...state,
    presets: state.presets.map(p => p.id === presetId
      ? { ...p, items: p.items.filter(it => it.id !== itemId) }
      : p)
  };
}

export function togglePresetItemSensitive(state, presetId, itemId) {
  return {
    ...state,
    presets: state.presets.map(p => p.id === presetId
      ? {
          ...p,
          items: p.items.map(it => it.id === itemId ? { ...it, isSensitive: !it.isSensitive } : it)
        }
      : p)
  };
}

export function pinHistoryItemToPreset(state, historyId, presetId, customTitle = '') {
  const hItem = state.history.find(h => h.id === historyId);
  if (!hItem) return { state, item: null };
  return addPresetItem(state, presetId, {
    title: customTitle || deriveDefaultTitle(hItem.text),
    value: hItem.text,
    isSensitive: hItem.isSensitive
  });
}

export function deriveDefaultTitle(text) {
  const singleLine = String(text || '').replace(/\s+/g, ' ').trim();
  if (!singleLine) return 'Snippet';
  return singleLine.length > 28 ? `${singleLine.slice(0, 28)}...` : singleLine;
}

export function maskSensitiveText(text) {
  const len = Math.min(12, Math.max(6, String(text || '').length));
  return '•'.repeat(len);
}

export function filterHistoryItems(history, query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return history;
  return history.filter(h => h.text.toLowerCase().includes(q));
}

export function filterPresetItems(items, query = '') {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return items;
  return items.filter(it =>
    it.title.toLowerCase().includes(q) || it.value.toLowerCase().includes(q)
  );
}

export function formatRelativeTime(ts) {
  const diffSec = Math.max(0, Math.floor((Date.now() - Number(ts || Date.now())) / 1000));
  if (diffSec < 10) return 'Just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(ts).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

export function getTauriInvokeFn() {
  if (typeof window === 'undefined') return null;
  return window.__TAURI__?.core?.invoke || window.__TAURI_INTERNALS__?.invoke || null;
}

export async function copyTextToSystemClipboard(text) {
  const value = String(text ?? '');
  if (!value) return false;
  const invoke = getTauriInvokeFn();
  if (invoke) {
    try {
      const ok = await invoke('set_native_clipboard_text', { text: value });
      if (ok) return true;
    } catch (err) {
      console.warn('[CopyPasteStore] Native clipboard write fallback:', err);
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return true;
  }
  return false;
}

export async function readSystemClipboardText() {
  const invoke = getTauriInvokeFn();
  if (invoke) {
    try {
      return await invoke('get_native_clipboard_text');
    } catch (_) {
      return null;
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.readText) {
    try {
      return await navigator.clipboard.readText();
    } catch (_) {
      return null;
    }
  }
  return null;
}
