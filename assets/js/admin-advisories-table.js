document.addEventListener('DOMContentLoaded', () => {
  const tbody = document.getElementById('adminAnnouncementsTableBody');
  const searchInput = document.getElementById('annSearchInput');
  const categoryFilter = document.getElementById('annCategoryFilter');
  const modal = document.getElementById('addAdvisoryModal');

  const listPage = document.getElementById('page-announcements');
  const editPage = document.getElementById('page-announcement-edit');
  const aeIdLabel = document.getElementById('aeAdvisoryIdLabel');
  const aeTitle = document.getElementById('aeTitle');
  const aeCategory = document.getElementById('aeCategory');
  const aeContent = document.getElementById('aeContent');
  const aePinned = document.getElementById('aePinned');
  const aePostedBy = document.getElementById('aePostedBy');

  if (!tbody) return;

  let allAdvisories = [];
  let editingAdvisoryId = null;
  const expandedIds = new Set();

  const notify = (msg) => {
    if (typeof window.toast === 'function') {
      window.toast(msg);
    } else {
      console.log(msg);
    }
  };

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]));

  function openModal() {
    if (!modal) return;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.getElementById('annTitleInput')?.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
  }

  function setActivePage(targetPage) {
    document.querySelectorAll('main.content > section.page').forEach((sec) => {
      sec.classList.toggle('active', sec === targetPage);
    });
  }

  function showEditSubpage(item) {
    if (!editPage) return;
    editingAdvisoryId = Number(item.id);
    if (aeIdLabel) aeIdLabel.textContent = `Advisory ID: ANN-${String(item.id).padStart(4, '0')}`;
    if (aeTitle) aeTitle.value = item.title || '';
    if (aeCategory) aeCategory.value = item.category || 'Advisory';
    if (aeContent) aeContent.value = item.content || '';
    if (aePinned) aePinned.checked = Number(item.is_pinned) === 1;
    if (aePostedBy) aePostedBy.value = item.posted_by || 'Barangay Secretariat';

    setActivePage(editPage);
    if (window.lucide) lucide.createIcons();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function returnToAdvisoriesTable() {
    editingAdvisoryId = null;
    if (listPage) setActivePage(listPage);
  }

  document.getElementById('openAddAdvisoryModalBtn')?.addEventListener('click', openModal);
  document.getElementById('closeAdvisoryModalBtn')?.addEventListener('click', closeModal);
  document.getElementById('cancelAdvisoryModalBtn')?.addEventListener('click', closeModal);
  document.getElementById('aeCancelBtn')?.addEventListener('click', returnToAdvisoriesTable);

  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  document.getElementById('aeSaveBtn')?.addEventListener('click', async () => {
    if (!editingAdvisoryId) return;
    const title = (aeTitle?.value || '').trim();
    const category = aeCategory?.value || 'Advisory';
    const content = (aeContent?.value || '').trim();
    const is_pinned = aePinned?.checked ? 1 : 0;

    if (!title || !content) {
      notify('Please fill in both the Headline and Announcement Details.');
      return;
    }

    const res = await fetch('api/admin.php?action=update_announcement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: editingAdvisoryId,
        title,
        category,
        content,
        is_pinned,
      }),
    });

    const data = await res.json();
    if (!data.ok) {
      notify(data.error || 'Failed to update advisory.');
      return;
    }

    notify('Advisory updated.');
    await loadAdminAdvisories();
    returnToAdvisoriesTable();
  });

  function renderTable() {
    const q = (searchInput?.value || '').trim().toLowerCase();
    const cat = categoryFilter?.value || '';

    const filtered = allAdvisories.filter((item) => {
      if (cat && item.category !== cat) return false;
      if (q) {
        const hay = `${item.title} ${item.category} ${item.content} ${item.posted_by}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--slate-500);padding:24px;">No advisories found.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.map((item) => {
      const id = String(item.id);
      const isOpen = expandedIds.has(id);
      const isPinned = Number(item.is_pinned) === 1;

      return `
        <tr class="adv-summary-row ${isOpen ? 'is-expanded' : ''}" data-adv-id="${esc(id)}" style="cursor:pointer;">
          <td style="text-align:center;color:var(--slate-500);">
            <span class="adv-chevron" style="display:inline-block;transition:transform 0.2s ease;transform:rotate(${isOpen ? '90deg' : '0deg'});">&#9656;</span>
          </td>
          <td><strong style="color:var(--slate-900);">${esc(item.title)}</strong></td>
          <td><span class="badge info">${esc(item.category)}</span></td>
          <td>${isPinned ? '<span class="badge gold">Pinned</span>' : '<span class="badge neutral">Published</span>'}</td>
          <td>${esc(item.posted_by || 'Barangay Secretariat')}</td>
          <td>${esc(item.posted_at || item.created_at || '—')}</td>
          <td onclick="event.stopPropagation();">
            <div style="display:flex;gap:6px;align-items:center;">
              <button type="button" class="btn btn-outline btn-sm" data-edit-adv="${esc(id)}" title="Edit advisory">
                <i data-lucide="pencil"></i>
              </button>
              <button type="button" class="btn btn-danger-outline btn-sm" data-delete-adv="${esc(id)}" title="Delete advisory">
                <i data-lucide="trash-2"></i>
              </button>
            </div>
          </td>
        </tr>
        <tr class="adv-detail-row" data-adv-detail="${esc(id)}" style="display:${isOpen ? 'table-row' : 'none'};background:#f8fafc;">
          <td></td>
          <td colspan="6" style="padding:14px 18px;border-left:3px solid #15803d;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <span style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:#14532d;">Advisory Details</span>
              <button type="button" class="btn btn-outline btn-sm" data-edit-adv="${esc(id)}"><i data-lucide="pencil"></i> Edit Advisory</button>
            </div>
            <p style="margin:0;font-size:13.5px;line-height:1.65;color:var(--slate-700);white-space:pre-line;">${esc(item.content)}</p>
          </td>
        </tr>
      `;
    }).join('');

    if (window.lucide) lucide.createIcons();
  }

  async function loadAdminAdvisories() {
    const res = await fetch('api/advisories.php?limit=50');
    const data = await res.json();
    if (data.ok && Array.isArray(data.advisories)) {
      allAdvisories = data.advisories;
      renderTable();
    }
  }

  tbody.addEventListener('click', async (e) => {
    const editBtn = e.target.closest('[data-edit-adv]');
    if (editBtn) {
      const id = String(editBtn.dataset.editAdv);
      const item = allAdvisories.find((a) => String(a.id) === id);
      if (item) showEditSubpage(item);
      return;
    }

    const delBtn = e.target.closest('[data-delete-adv]');
    if (delBtn) {
      const id = delBtn.dataset.deleteAdv;
      if (!confirm('Delete this advisory permanently?')) return;
      const res = await fetch('api/admin.php?action=delete_announcement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: Number(id) }),
      });
      const data = await res.json();
      if (!data.ok) {
        notify(data.error || 'Failed to delete advisory.');
        return;
      }
      expandedIds.delete(id);
      notify('Advisory deleted.');
      await loadAdminAdvisories();
      return;
    }

    const row = e.target.closest('.adv-summary-row');
    if (!row) return;
    const id = row.dataset.advId;
    if (expandedIds.has(id)) {
      expandedIds.delete(id);
    } else {
      expandedIds.add(id);
    }
    renderTable();
  });

  window.addEventListener('advisory:published', async () => {
    closeModal();
    await loadAdminAdvisories();
  });

  searchInput?.addEventListener('input', renderTable);
  categoryFilter?.addEventListener('change', renderTable);
  document.getElementById('syncRefreshBtn')?.addEventListener('click', loadAdminAdvisories);
  document.querySelector('[data-page="announcements"]')?.addEventListener('click', () => {
    editingAdvisoryId = null;
    returnToAdvisoriesTable();
    loadAdminAdvisories();
  });

  loadAdminAdvisories();
});