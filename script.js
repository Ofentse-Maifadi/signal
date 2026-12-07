const chartCanvas = document.querySelector('#revenueChart');
const chartContext = chartCanvas.getContext('2d');
const chartLabels = document.querySelector('#chartLabels');
const periodButtons = [...document.querySelectorAll('[data-period]')];
const toast = document.querySelector('#toast');
let activePeriod = '30d';
let toastTimer;

const chartData = {
  '7d': { labels: ['Oct 15', 'Oct 16', 'Oct 17', 'Oct 18', 'Oct 19', 'Oct 20', 'Oct 21'], values: [3.1, 4.5, 3.8, 5.6, 4.8, 6.5, 7.1], revenue: '$12,840', orders: '382', aov: '$33.61', conversion: '3.74%' },
  '30d': { labels: ['Sep 22', 'Sep 27', 'Oct 02', 'Oct 07', 'Oct 12', 'Oct 17', 'Oct 21'], values: [2.1, 3.6, 3.0, 4.9, 3.8, 6.4, 5.7], revenue: '$48,294', orders: '1,429', aov: '$33.80', conversion: '3.62%' },
  '90d': { labels: ['Jul 24', 'Aug 08', 'Aug 23', 'Sep 07', 'Sep 22', 'Oct 07', 'Oct 21'], values: [1.7, 2.8, 2.4, 4.2, 3.6, 5.4, 7.2], revenue: '$136,810', orders: '4,086', aov: '$33.48', conversion: '3.51%' }
};

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2600);
}

function updateMetric(id, value, decimals = '') {
  const element = document.querySelector(id);
  element.innerHTML = `${value}${decimals ? `<span>${decimals}</span>` : ''}`;
}

function setPeriod(period) {
  activePeriod = period;
  periodButtons.forEach((button) => {
    const selected = button.dataset.period === period;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  const data = chartData[period];
  const periodLabel = period === '7d' ? 'Last 7 days' : period === '90d' ? 'Last 90 days' : 'Last 30 days';
  document.querySelector('#dateLabel').textContent = periodLabel;
  updateMetric('#revenueValue', data.revenue, '.00');
  updateMetric('#ordersValue', data.orders);
  updateMetric('#aovValue', data.aov.slice(0, -3), data.aov.slice(-3));
  updateMetric('#conversionValue', data.conversion.slice(0, -1), '%');
  chartLabels.innerHTML = data.labels.map((label) => `<span>${label}</span>`).join('');
  drawChart();
}

function drawChart() {
  const rect = chartCanvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  chartCanvas.width = Math.round(rect.width * ratio);
  chartCanvas.height = Math.round(rect.height * ratio);
  chartContext.setTransform(ratio, 0, 0, ratio, 0, 0);

  const width = rect.width;
  const height = rect.height;
  const values = chartData[activePeriod].values;
  const pad = { top: 8, right: 5, bottom: 7, left: 5 };
  const innerWidth = width - pad.left - pad.right;
  const innerHeight = height - pad.top - pad.bottom;
  const points = values.map((value, index) => ({
    x: pad.left + (index / (values.length - 1)) * innerWidth,
    y: pad.top + innerHeight - (value / 8) * innerHeight
  }));

  chartContext.clearRect(0, 0, width, height);
  const gradient = chartContext.createLinearGradient(0, pad.top, 0, height);
  gradient.addColorStop(0, 'rgba(34, 211, 238, 0.20)');
  gradient.addColorStop(1, 'rgba(34, 211, 238, 0)');
  chartContext.beginPath();
  chartContext.moveTo(points[0].x, height);
  points.forEach((point) => chartContext.lineTo(point.x, point.y));
  chartContext.lineTo(points.at(-1).x, height);
  chartContext.closePath();
  chartContext.fillStyle = gradient;
  chartContext.fill();

  chartContext.beginPath();
  points.forEach((point, index) => {
    if (index === 0) chartContext.moveTo(point.x, point.y);
    else {
      const previous = points[index - 1];
      const middleX = (previous.x + point.x) / 2;
      chartContext.bezierCurveTo(middleX, previous.y, middleX, point.y, point.x, point.y);
    }
  });
  chartContext.strokeStyle = '#22d3ee';
  chartContext.lineWidth = 2;
  chartContext.lineJoin = 'round';
  chartContext.lineCap = 'round';
  chartContext.shadowColor = 'rgba(34, 211, 238, 0.24)';
  chartContext.shadowBlur = 9;
  chartContext.stroke();
  chartContext.shadowBlur = 0;
  const lastPoint = points.at(-1);
  chartContext.beginPath();
  chartContext.arc(lastPoint.x, lastPoint.y, 3.5, 0, Math.PI * 2);
  chartContext.fillStyle = '#0f1111';
  chartContext.fill();
  chartContext.strokeStyle = '#22d3ee';
  chartContext.lineWidth = 2;
  chartContext.stroke();
}

periodButtons.forEach((button) => button.addEventListener('click', () => setPeriod(button.dataset.period)));
document.querySelector('#dateButton').addEventListener('click', () => {
  const next = activePeriod === '7d' ? '30d' : activePeriod === '30d' ? '90d' : '7d';
  setPeriod(next);
  showToast(`Showing ${chartData[next].labels.length === 7 ? next === '90d' ? '90-day' : next === '7d' ? '7-day' : '30-day' : 'selected'} performance`);
});
document.querySelector('#exportButton').addEventListener('click', () => {
  const report = [
    ['Metric', 'Value', 'Period'],
    ['Total revenue', chartData[activePeriod].revenue, activePeriod],
    ['Orders', chartData[activePeriod].orders, activePeriod],
    ['Average order value', chartData[activePeriod].aov, activePeriod],
    ['Conversion rate', chartData[activePeriod].conversion, activePeriod]
  ].map((row) => row.join(',')).join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([report], { type: 'text/csv;charset=utf-8' }));
  link.download = `signal-report-${activePeriod}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
  showToast('Your report has been exported as CSV.');
});
document.querySelector('#notificationButton').addEventListener('click', () => showToast('You’re all caught up — no new notifications.'));
const sidebar = document.querySelector('#sidebar');
const mobileMenu = document.querySelector('#mobileMenu');
mobileMenu.addEventListener('click', () => {
  const isOpen = sidebar.classList.toggle('open');
  mobileMenu.setAttribute('aria-expanded', String(isOpen));
  mobileMenu.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Toggle navigation');
});
document.querySelectorAll('.nav-link').forEach((link) => link.addEventListener('click', () => {
  document.querySelectorAll('.nav-link').forEach((item) => item.classList.remove('active'));
  link.classList.add('active');
  if (window.innerWidth <= 760) {
    sidebar.classList.remove('open');
    mobileMenu.setAttribute('aria-expanded', 'false');
  }
}));
let resizeFrame;
window.addEventListener('resize', () => {
  window.cancelAnimationFrame(resizeFrame);
  resizeFrame = window.requestAnimationFrame(drawChart);
});
window.addEventListener('load', () => setPeriod(activePeriod));
