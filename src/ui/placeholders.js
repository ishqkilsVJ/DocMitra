/**
 * DocMitra Pending-Tab Placeholder Action Wire-up
 * Restricted strictly to out-of-scope pending tabs (#view-image-studio, #view-follow-up).
 * Zero bindings touch active modules (Bulk Renamer, PDF Studio, Print Studio, Document Register).
 */

import { toast } from '../../shared/toast.js';

export function wirePlaceholderActions() {
  const pendingRoots = document.querySelectorAll('#view-image-studio, #view-follow-up');
  pendingRoots.forEach(root => {
    root.querySelectorAll('[data-action="placeholder"]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        if (btn.tagName === 'A' && btn.getAttribute('href') === '#') {
          e.preventDefault();
        }
        const actionLabel = btn.getAttribute('data-action-label') ||
                            btn.getAttribute('title') ||
                            btn.innerText.trim().split('\n')[0] ||
                            'Action';
        toast.show(actionLabel, 'Coming Soon', 'info');
      });
    });

    root.querySelectorAll('.pan-grab-active').forEach(slider => {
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
  });

  const selectAll = document.getElementById('selectAllCheckbox');
  if (selectAll && selectAll.closest('#view-follow-up')) {
    selectAll.addEventListener('change', () => {
      const rowChecks = document.querySelectorAll('#view-follow-up .student-checkbox');
      rowChecks.forEach(cb => {
        cb.checked = selectAll.checked;
      });
      toast.show(
        selectAll.checked ? 'Selected All Candidates' : 'Deselected Candidates',
        'Coming Soon',
        'info'
      );
    });
  }
}
