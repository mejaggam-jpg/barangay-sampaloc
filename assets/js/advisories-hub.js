document.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) {
    lucide.createIcons();
  }

  let activeCategory = '';
  let cachedAdvisories = [];

  const escapeHtml = (str) =>
    String(str ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]));

  const formatPostedWhen = (isoStr) => {
    if (!isoStr) return '';
    const dt = new Date(isoStr.replace(' ', 'T'));
    if (Number.isNaN(dt.getTime())) return isoStr;

    const diffSec = Math.max(0, Math.floor((Date.now() - dt.getTime()) / 1000));
    let rel = '';
    if (diffSec < 60) rel = 'Just now';
    else if (diffSec < 3600) rel = `${Math.floor(diffSec / 60)}m ago`;
    else if (diffSec < 86400) rel = `${Math.floor(diffSec / 3600)}h ago`;
    else rel = `${Math.floor(diffSec / 86400)}d ago`;

    const formatted = dt.toLocaleString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
    return `${rel} · ${formatted}`;
  };

  const categoryBadgeClass = (cat) => {
    if (cat === 'Health & Safety') return 'success';
    if (cat === 'Community Event') return 'gold';
    if (cat === 'Public Notice') return 'warning';
    return 'info';
  };

  function renderHubCards(items) {
    const hubGrid = document.getElementById('hubAdvisoriesGrid');
    if (!hubGrid) return;

    if (!items.length) {
      hubGrid.innerHTML = '<div class="panel"><p>No advisories match your current filter.</p></div>';
      return;
    }

    hubGrid.innerHTML = items.map((item) => `
      <article class="hub-advisory-card ${Number(item.is_pinned) === 1 ? 'pinned' : ''}">
        <div>
          <div class="hub-advisory-meta">
            <div class="hub-advisory-badges">
              <span class="badge ${categoryBadgeClass(item.category)}">${escapeHtml(item.category)}</span>
              ${Number(item.is_pinned) === 1 ? '<span class="badge gold">Pinned</span>' : ''}
            </div>
            <span class="hub-advisory-time">${escapeHtml(formatPostedWhen(item.posted_at))}</span>
          </div>
          <h3 class="hub-advisory-title">${escapeHtml(item.title)}</h3>
          <p class="hub-advisory-text">${escapeHtml(item.content)}</p>
        </div>
        <div class="hub-advisory-foot">
          <span>Posted by <strong>${escapeHtml(item.posted_by || 'Barangay Secretariat')}</strong></span>
          <span>#${escapeHtml(item.id)}</span>
        </div>
      </article>
    `).join('');
  }

  function applySearchAndRender() {
    const q = (document.getElementById('hubAdvisorySearch')?.value || '').trim().toLowerCase();
    const filtered = q
      ? cachedAdvisories.filter((a) =>
          String(a.title || '').toLowerCase().includes(q) ||
          String(a.category || '').toLowerCase().includes(q) ||
          String(a.content || '').toLowerCase().includes(q)
        )
      : cachedAdvisories;
    renderHubCards(filtered.slice(0, 6));
  }

  async function loadHubAdvisories() {
    const hubGrid = document.getElementById('hubAdvisoriesGrid');
    const note = document.getElementById('hubCountNote');
    if (!hubGrid) return;

    const url = `api/advisories.php?limit=6${activeCategory ? `&category=${encodeURIComponent(activeCategory)}` : ''}`;
    const res = await fetch(url);
    const data = await res.json();
    if (!data.ok) {
      hubGrid.innerHTML = '<div class="panel">Unable to load advisories.</div>';
      return;
    }

    cachedAdvisories = Array.isArray(data.advisories) ? data.advisories.slice(0, 6) : [];
    if (note) {
      note.textContent = `Showing up to 6 latest posts on the main feed (${cachedAdvisories.length} displayed · ${data.total_count} total in database).`;
    }
    applySearchAndRender();
  }

  document.getElementById('hubAdvisorySearch')?.addEventListener('input', applySearchAndRender);

  document.querySelectorAll('#categoryFilters .hub-filter-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#categoryFilters .hub-filter-pill').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      activeCategory = btn.dataset.category || '';
      loadHubAdvisories();
    });
  });

  const hubModal = document.getElementById('addAdvisoryModal');
  const openHubModal = () => hubModal?.classList.add('open');
  const closeHubModal = () => hubModal?.classList.remove('open');

  document.getElementById('hubHeroAddBtn')?.addEventListener('click', openHubModal);
  document.getElementById('closeAdvisoryModalBtn')?.addEventListener('click', closeHubModal);
  document.getElementById('cancelAdvisoryModalBtn')?.addEventListener('click', closeHubModal);

  document.getElementById('hubAdvisoryForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgEl = document.getElementById('hubFormMsg');
    if (msgEl) msgEl.textContent = '';

    const res = await fetch('api/admin.php?action=save_announcement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: document.getElementById('hubTitle').value.trim(),
        category: document.getElementById('hubCategory').value,
        content: document.getElementById('hubContent').value.trim(),
        is_pinned: document.getElementById('hubPinned').checked ? 1 : 0,
      }),
    });

    const data = await res.json();
    if (!data.ok) {
      if (msgEl) msgEl.textContent = data.error || 'Failed to publish advisory.';
      return;
    }

    e.target.reset();
    closeHubModal();
    if (typeof window.toast === 'function') {
      window.toast('Advisory published!');
    }
    window.dispatchEvent(new Event('advisory:published'));
    loadHubAdvisories();
  });

  loadHubAdvisories();
});