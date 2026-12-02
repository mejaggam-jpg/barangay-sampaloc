document.addEventListener('DOMContentLoaded', () => {
  function activateAdminView(pageId, highlightPage) {
    document.querySelectorAll('.page').forEach((p) => p.classList.remove('active'));
    const target = document.getElementById(`page-${pageId}`);
    if (target) target.classList.add('active');

    document.querySelectorAll('.sidebar .nav-item').forEach((n) => n.classList.remove('active'));
    const navSelector = `.sidebar .nav-item[data-page="${highlightPage || pageId}"]`;
    const activeNav = document.querySelector(navSelector);
    if (activeNav) activeNav.classList.add('active');

    document.getElementById('adminSidebar')?.classList.remove('open');
  }

  document.getElementById('openMfaSubpageBtn')?.addEventListener('click', () => {
    activateAdminView('mfa-settings', 'settings');
  });

  document.getElementById('backToSettingsBtn')?.addEventListener('click', () => {
    activateAdminView('settings', 'settings');
  });

  document.getElementById('navCivicHubBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    activateAdminView('civic-hub', 'civic-hub');
  });

  const params = new URLSearchParams(window.location.search);
  const queryPage = params.get('page');
  const hashPage = window.location.hash.replace('#', '');

  if (queryPage === 'mfa-settings') {
    activateAdminView('mfa-settings', 'settings');
  } else if (queryPage === 'civic-hub' || hashPage === 'civic-hub') {
    activateAdminView('civic-hub', 'civic-hub');
  } else if (queryPage === 'settings') {
    activateAdminView('settings', 'settings');
  } else if (hashPage) {
    const navByHash = document.querySelector(`.sidebar .nav-item[data-page="${hashPage}"]`);
    if (navByHash) navByHash.click();
  }
});