/**
 * DocMitra UI Placeholder Action Wire-up
 * Hooks all functional buttons (Rename, Folder Select, Merge, Print, Save, etc.)
 * into non-blocking Toast notifications ("Ready to connect").
 * STRICT RULE: No business logic, safe DOM methods only.
 */

import { toast } from './toast.js';

export function wirePlaceholderActions() {
  // All 5 modules (Renamer, PDF, Image, Print, Follow-up) are now fully wired with live logic
  const actionSelectors = [
    // Generic placeholder triggers only
    '[data-action="placeholder"]'
  ];

  actionSelectors.forEach(selector => {
    document.querySelectorAll(selector).forEach(btn => {
      btn.addEventListener('click', (e) => {
        // Prevent navigation if it's an anchor
        if (btn.tagName === 'A' && btn.getAttribute('href') === '#') {
          e.preventDefault();
        }
        const actionLabel = btn.getAttribute('data-action-label') || 
                            btn.getAttribute('title') || 
                            btn.innerText.trim().split('\n')[0] || 
                            'Action';
        toast.show(actionLabel, 'Ready to connect', 'info');
      });
    });
  });

  // Wire Follow-up Ledger Select All Checkbox
  const selectAll = document.getElementById('selectAllCheckbox');
  if (selectAll) {
    selectAll.addEventListener('change', () => {
      const rowChecks = document.querySelectorAll('.student-checkbox');
      rowChecks.forEach(cb => {
        cb.checked = selectAll.checked;
      });
      toast.show(
        selectAll.checked ? 'Selected All Candidates' : 'Deselected Candidates',
        'Ready to connect batch dispatcher',
        'info'
      );
    });
  }

  // Pan scroller grab interaction for document inspection viewports
  document.querySelectorAll('.pan-grab-active').forEach(slider => {
    let isDown = false;
    let startY;
    let scrollTop;

    slider.addEventListener('mousedown', (e) => {
      if (e.target.closest('input, button, select, a, textarea')) return;
      isDown = true;
      slider.classList.add('is-dragging');
      startY = e.pageY - slider.offsetTop;
      scrollTop = slider.scrollTop;
    });

    slider.addEventListener('mouseleave', () => {
      isDown = false;
      slider.classList.remove('is-dragging');
    });

    slider.addEventListener('mouseup', () => {
      isDown = false;
      slider.classList.remove('is-dragging');
    });

    slider.addEventListener('mousemove', (e) => {
      if (!isDown) return;
      e.preventDefault();
      const y = e.pageY - slider.offsetTop;
      const walk = (y - startY) * 1.5;
      slider.scrollTop = scrollTop - walk;
    });
  });
}
