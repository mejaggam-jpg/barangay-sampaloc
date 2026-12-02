document.addEventListener('DOMContentLoaded', () => {
  if (!window.Chart) return;

  const GREEN_BAR = '#15803d';
  const GREEN_HOVER = '#166534';
  const GOLD_BAR = '#eab308';
  const GOLD_HOVER = '#facc15';

  function styleAndFitPurokChart() {
    const canvas = document.getElementById('purokChart');
    if (!canvas) return false;

    const chart = Chart.getChart(canvas);
    if (!chart || !Array.isArray(chart.data?.datasets)) return false;

    let changed = false;
    chart.data.datasets.forEach((ds, idx) => {
      const label = String(ds.label || '').toLowerCase();
      const isHouseholds = label.includes('household') || idx === 1;
      const targetBg = isHouseholds ? GOLD_BAR : GREEN_BAR;
      const targetHover = isHouseholds ? GOLD_HOVER : GREEN_HOVER;

      if (ds.backgroundColor !== targetBg || ds.hoverBackgroundColor !== targetHover) {
        ds.backgroundColor = targetBg;
        ds.hoverBackgroundColor = targetHover;
        ds.borderColor = isHouseholds ? '#ca8a04' : '#14532d';
        ds.borderWidth = 1;
        changed = true;
      }
    });

    if (chart.options && chart.options.maintainAspectRatio !== false) {
      chart.options.maintainAspectRatio = false;
      changed = true;
    }

    if (changed) {
      chart.resize();
      chart.update('none');
    }
    return true;
  }

  if (!styleAndFitPurokChart()) {
    const observer = new MutationObserver(() => styleAndFitPurokChart());
    observer.observe(document.body, { childList: true, subtree: true });

    const poll = setInterval(() => {
      if (styleAndFitPurokChart()) {
        clearInterval(poll);
        observer.disconnect();
      }
    }, 150);

    setTimeout(() => {
      clearInterval(poll);
      observer.disconnect();
    }, 8000);
  }

  document.getElementById('syncRefreshBtn')?.addEventListener('click', () => {
    setTimeout(styleAndFitPurokChart, 250);
  });
});