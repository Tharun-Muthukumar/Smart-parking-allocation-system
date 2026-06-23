const loginForm = document.getElementById('login-form');
const vehicleInForm = document.getElementById('vehicle-in-form');
const vehicleOutForm = document.getElementById('vehicle-out-form');
const recordsFilterForm = document.getElementById('records-filter-form');
const recordsSearchInput = document.getElementById('records-search');
const recordsStatusSelect = document.getElementById('records-status');
const recordsDateTypeSelect = document.getElementById('records-date-type');
const recordsDateInput = document.getElementById('records-date');
const clearFiltersButton = document.getElementById('clear-filters-button');
const bodyElement = document.body;

const adminLoginPanel = document.getElementById('admin-login-panel');
const adminDashboard = document.getElementById('admin-dashboard');
const logoutButton = document.getElementById('logout-button');
const alertBox = document.getElementById('admin-alert');
const slotGrid = document.getElementById('slot-grid');
const recordsBody = document.getElementById('records-body');
const recordsCount = document.getElementById('records-count');
const billCard = document.getElementById('bill-card');
const usageChartCanvas = document.getElementById('usage-chart');

const totalSlotsElement = document.getElementById('total-slots');
const occupiedSlotsElement = document.getElementById('occupied-slots');
const availableSlotsElement = document.getElementById('available-slots');
const todayRevenueElement = document.getElementById('today-revenue');
const occupancyRateElement = document.getElementById('occupancy-rate');
const peakHourLabelElement = document.getElementById('peak-hour-label');
const peakHourEntriesElement = document.getElementById('peak-hour-entries');

const SEARCH_DEBOUNCE_MS = 400;
const AUTO_REFRESH_MS = 15000;
const RUPEE_SYMBOL = '\u20B9';

let usageChart = null;
let autoRefreshTimer = null;

function setAdminView(isAuthenticated) {
  bodyElement.classList.toggle('admin-auth-active', !isAuthenticated);
  adminLoginPanel.classList.toggle('hidden', isAuthenticated);
  adminDashboard.classList.toggle('hidden', !isAuthenticated);
  logoutButton.classList.toggle('hidden', !isAuthenticated);
}

function formatDateTime(value) {
  if (!value) {
    return '--';
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(value));
}

function formatDateLabel(value) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short'
  }).format(new Date(value));
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 0
  }).format(Number(value || 0));
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function debounce(callback, delay) {
  let timerId = null;

  return (...args) => {
    window.clearTimeout(timerId);
    timerId = window.setTimeout(() => {
      callback(...args);
    }, delay);
  };
}

function showAlert(message, type = 'success') {
  const icon = type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation';
  alertBox.className = `alert-box ${type}`;
  alertBox.innerHTML = `<i class="fa-solid ${icon}"></i><span>${escapeHtml(message)}</span>`;
  alertBox.classList.remove('hidden');
}

function clearAlert() {
  alertBox.className = 'alert-box hidden';
  alertBox.innerHTML = '';
}

function setRecordsCount(count, label = 'records') {
  recordsCount.textContent = `${count} ${label}`;
}

function renderRecordsMessage(message, count = 0) {
  recordsBody.innerHTML = `
    <tr>
      <td colspan="7" class="table-empty">${escapeHtml(message)}</td>
    </tr>
  `;
  setRecordsCount(count, count === 1 ? 'record' : 'records');
}

function renderSearchingState() {
  renderRecordsMessage('Searching...');
}

function renderSlots(slots) {
  const safeSlots = Array.isArray(slots) ? slots : [];

  if (!Array.isArray(slots)) {
    console.error('renderSlots received invalid data:', slots);
  }

  if (!safeSlots.length) {
    slotGrid.innerHTML = '<p>No slot data available.</p>';
    return;
  }

  slotGrid.innerHTML = safeSlots
    .map((slot) => {
      const slotLabel = escapeHtml(slot.slotLabel || '-');
      const vehicleNumber = escapeHtml(slot.vehicleNumber || 'Ready for allocation');
      const isOccupied = Boolean(slot.isOccupied);

      return `
        <article class="slot-card ${isOccupied ? 'occupied' : 'available'}">
          <div class="slot-card-head">
            <strong>${slotLabel}</strong>
            <span class="status-badge ${isOccupied ? 'status-occupied' : 'status-available'}">
              ${isOccupied ? 'Occupied' : 'Available'}
            </span>
          </div>
          <small>${vehicleNumber}</small>
        </article>
      `;
    })
    .join('');
}

function normalizeRecord(record = {}) {
  const statusValue = String(record.status || record.record_status || 'history').toLowerCase();

  return {
    vehicleNumber: record.vehicleNumber || record.vehicle_number || '-',
    mobileNumber: record.mobileNumber || record.mobile_number || '-',
    slotNumber: record.slotNumber || record.slot_number || '-',
    entryTime: record.entryTime || record.entry_time || null,
    exitTime: record.exitTime || record.exit_time || null,
    amount: record.amount ?? record.total_amount ?? null,
    status: statusValue === 'active' ? 'active' : 'history'
  };
}

function renderRecords(records) {
  try {
    const safeRecords = Array.isArray(records) ? records : [];

    if (!Array.isArray(records)) {
      console.error('renderRecords received invalid data:', records);
    }

    if (!safeRecords.length) {
      renderRecordsMessage('No records found');
      return;
    }

    recordsBody.innerHTML = safeRecords
      .map((item) => {
        const record = normalizeRecord(item);
        const vehicleNumber = escapeHtml(record.vehicleNumber || '-');
        const mobileNumber = escapeHtml(record.mobileNumber || '-');
        const slotNumber = escapeHtml(record.slotNumber || '-');
        const statusLabel = record.status === 'active' ? 'Active' : 'Completed';

        return `
          <tr>
            <td>${vehicleNumber}</td>
            <td>${mobileNumber}</td>
            <td>${slotNumber}</td>
            <td>${escapeHtml(formatDateTime(record.entryTime))}</td>
            <td>${escapeHtml(formatDateTime(record.exitTime))}</td>
            <td>${record.amount === null ? '-' : `${RUPEE_SYMBOL} ${escapeHtml(formatCurrency(record.amount))}`}</td>
            <td>
              <span class="status-badge ${record.status === 'active' ? 'status-active' : 'status-completed'}">
                ${statusLabel}
              </span>
            </td>
          </tr>
        `;
      })
      .join('');

    setRecordsCount(safeRecords.length, safeRecords.length === 1 ? 'record' : 'records');
  } catch (error) {
    console.error('renderRecords error:', error, records);
    renderRecordsMessage('Unable to render records right now');
  }
}

function renderBill(bill = {}) {
  billCard.classList.remove('hidden');
  billCard.innerHTML = `
    <h3>Parking Bill Generated</h3>
    <p><strong>Vehicle Number:</strong> ${escapeHtml(bill.vehicleNumber || '-')}</p>
    <p><strong>Mobile Number:</strong> ${escapeHtml(bill.mobileNumber || '-')}</p>
    <p><strong>Slot Number:</strong> ${escapeHtml(bill.slotNumber || '-')}</p>
    <p><strong>Entry Time:</strong> ${escapeHtml(formatDateTime(bill.entryTime))}</p>
    <p><strong>Exit Time:</strong> ${escapeHtml(formatDateTime(bill.exitTime))}</p>
    <p><strong>Total Hours:</strong> ${escapeHtml(String(bill.parkedHours || '-'))}</p>
    <p><strong>Rate Per Hour:</strong> ${RUPEE_SYMBOL} ${escapeHtml(formatCurrency(bill.ratePerHour))}</p>
    <p><strong>Payment Mode:</strong> ${escapeHtml(bill.paymentMode || '-')}</p>
    <p><strong>Total Amount:</strong> ${RUPEE_SYMBOL} ${escapeHtml(formatCurrency(bill.totalAmount))}</p>
  `;
}

function renderUsageChart(dailyTrend = []) {
  if (!usageChartCanvas || typeof Chart === 'undefined') {
    return;
  }

  const safeTrend = Array.isArray(dailyTrend) ? dailyTrend : [];

  if (!Array.isArray(dailyTrend)) {
    console.error('renderUsageChart received invalid data:', dailyTrend);
  }

  const labels = safeTrend.map((item) => formatDateLabel(item.date));
  const revenueData = safeTrend.map((item) => Number(item.revenue || 0));
  const exitsData = safeTrend.map((item) => Number(item.exitsCount || 0));

  if (usageChart) {
    usageChart.destroy();
  }

  usageChart = new Chart(usageChartCanvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          type: 'line',
          label: 'Exits',
          data: exitsData,
          borderColor: '#0ea5a4',
          backgroundColor: 'rgba(14, 165, 164, 0.15)',
          tension: 0.35,
          borderWidth: 3,
          yAxisID: 'yExits',
          pointRadius: 4,
          pointHoverRadius: 6
        },
        {
          label: 'Revenue (Rs.)',
          data: revenueData,
          backgroundColor: 'rgba(59, 130, 246, 0.72)',
          borderRadius: 10,
          yAxisID: 'yRevenue'
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: '#213a4b',
            font: {
              weight: 600
            }
          }
        }
      },
      scales: {
        x: {
          grid: {
            color: 'rgba(33, 58, 75, 0.08)'
          },
          ticks: {
            color: '#335468'
          }
        },
        yRevenue: {
          type: 'linear',
          position: 'left',
          grid: {
            color: 'rgba(33, 58, 75, 0.1)'
          },
          ticks: {
            color: '#335468'
          }
        },
        yExits: {
          type: 'linear',
          position: 'right',
          grid: {
            drawOnChartArea: false
          },
          ticks: {
            color: '#0f766e'
          }
        }
      }
    }
  });
}

function updateDashboard(data = {}) {
  const stats = data.stats || {};
  const analytics = data.analytics || {};

  totalSlotsElement.textContent = stats.totalSlots ?? 0;
  occupiedSlotsElement.textContent = stats.occupiedSlots ?? 0;
  availableSlotsElement.textContent = stats.availableSlots ?? 0;
  todayRevenueElement.textContent = `${RUPEE_SYMBOL} ${formatCurrency(stats.revenueToday)}`;
  occupancyRateElement.textContent = `${stats.occupancyRate ?? 0}% occupied`;
  peakHourLabelElement.textContent = analytics.peakHourLabel || 'No data yet';
  peakHourEntriesElement.textContent = analytics.peakHourEntries ?? 0;

  renderSlots(data.slots);
  renderUsageChart(analytics.dailyTrend);
}

async function fetchJson(url, options = {}) {
  try {
    const response = await fetch(url, options);
    const contentType = response.headers.get('content-type') || '';
    let result = null;

    if (contentType.includes('application/json')) {
      try {
        result = await response.json();
      } catch (error) {
        console.error('fetchJson parse error:', { url, error });
        throw new Error('Server returned invalid JSON.');
      }
    } else {
      const text = await response.text();
      console.error('fetchJson non-JSON response:', { url, status: response.status, text });
      throw new Error('Server returned an unexpected response.');
    }

    if (!result || typeof result !== 'object') {
      console.error('fetchJson invalid response body:', { url, result });
      throw new Error('Server returned invalid data.');
    }

    if (!response.ok) {
      throw new Error(result.message || 'Request failed.');
    }

    return result;
  } catch (error) {
    console.error('fetchJson error:', { url, error });
    throw error;
  }
}

function buildRecordsQuery() {
  const dateType = recordsDateTypeSelect.value;
  const params = new URLSearchParams();

  const searchValue = recordsSearchInput.value.trim();
  const statusValue = recordsStatusSelect.value;

  if (searchValue) {
    params.set('search', searchValue);
  }

  if (statusValue && statusValue !== 'all') {
    params.set('status', statusValue);
  }

  if (dateType === 'today') {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    params.set('date', `${yyyy}-${mm}-${dd}`);
  } else if (dateType === 'custom' && recordsDateInput.value) {
    params.set('date', recordsDateInput.value);
  }

  return params.toString();
}

function validateSearchInput() {
  const searchValue = recordsSearchInput.value.trim();

  if (!searchValue) {
    return { valid: true };
  }

  if (!/[a-z0-9]/i.test(searchValue)) {
    return {
      valid: false,
      message: 'Enter a valid vehicle number or mobile number.'
    };
  }

  return { valid: true };
}

function scheduleAutoRefresh() {
  window.clearTimeout(autoRefreshTimer);
  autoRefreshTimer = window.setTimeout(() => {
    safeLoadFilteredRecords({ showLoading: false });
  }, AUTO_REFRESH_MS);
}

async function loadFilteredRecords(options = {}) {
  const { showLoading = true } = options;
  const validation = validateSearchInput();

  if (!validation.valid) {
    renderRecordsMessage(validation.message);
    showAlert(validation.message, 'error');
    return;
  }

  if (showLoading) {
    renderSearchingState();
  }

  const query = buildRecordsQuery();
  const url = query ? `/api/admin/records?${query}` : '/api/admin/records';
  const result = await fetchJson(url);
  const records = Array.isArray(result.data) ? result.data : [];

  if (!Array.isArray(result.data)) {
    console.error('loadFilteredRecords expected array but received:', result.data);
  }

  renderRecords(records);
  scheduleAutoRefresh();
}

async function safeLoadFilteredRecords(options = {}) {
  try {
    await loadFilteredRecords(options);
  } catch (error) {
    console.error('safeLoadFilteredRecords error:', error);
    const message = error.message || 'Unable to load records right now.';
    renderRecordsMessage(message);
    showAlert(message, 'error');
  }
}

async function loadDashboard() {
  const result = await fetchJson('/api/admin/dashboard');
  updateDashboard(result.data);
  await safeLoadFilteredRecords({ showLoading: false });
}

async function checkSession() {
  try {
    const result = await fetchJson('/api/auth/session');

    if (result.authenticated) {
      setAdminView(true);
      await loadDashboard();
      return;
    }

    setAdminView(false);
  } catch (error) {
    console.error('checkSession error:', error);
    setAdminView(false);
  }
}

function syncDateFilterInput() {
  const useCustomDate = recordsDateTypeSelect.value === 'custom';
  recordsDateInput.disabled = !useCustomDate;

  if (!useCustomDate) {
    recordsDateInput.value = '';
  }
}

const debouncedSearchRecords = debounce(() => {
  clearAlert();
  safeLoadFilteredRecords();
}, SEARCH_DEBOUNCE_MS);

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearAlert();

  const formData = new FormData(loginForm);
  const payload = Object.fromEntries(formData.entries());

  try {
    const result = await fetchJson('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    setAdminView(true);
    showAlert(result.message, 'success');
    await loadDashboard();
    loginForm.reset();
  } catch (error) {
    console.error('login submit error:', error);
    showAlert(error.message, 'error');
  }
});

vehicleInForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearAlert();

  const formData = new FormData(vehicleInForm);
  const payload = {
    mobileNumber: formData.get('mobileNumber'),
    vehicleNumber: formData.get('vehicleNumber'),
    ratePerHour: Number(formData.get('ratePerHour'))
  };

  try {
    const result = await fetchJson('/api/admin/vehicle-in', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    showAlert(`${result.message} Allocated slot ${result.data.slotNumber}.`, 'success');
    vehicleInForm.reset();
    billCard.classList.add('hidden');
    await loadDashboard();
  } catch (error) {
    console.error('vehicle-in submit error:', error);
    showAlert(error.message, 'error');
  }
});

vehicleOutForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearAlert();

  const formData = new FormData(vehicleOutForm);
  const payload = Object.fromEntries(formData.entries());

  try {
    const result = await fetchJson('/api/admin/vehicle-out', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });

    renderBill(result.data);
    showAlert(result.message, 'success');
    vehicleOutForm.reset();
    await loadDashboard();
  } catch (error) {
    console.error('vehicle-out submit error:', error);
    showAlert(error.message, 'error');
  }
});

recordsFilterForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearAlert();
  await safeLoadFilteredRecords();
});

clearFiltersButton.addEventListener('click', async () => {
  recordsSearchInput.value = '';
  recordsStatusSelect.value = 'all';
  recordsDateTypeSelect.value = 'all';
  recordsDateInput.value = '';
  syncDateFilterInput();
  clearAlert();
  await safeLoadFilteredRecords({ showLoading: false });
});

recordsDateTypeSelect.addEventListener('change', async () => {
  syncDateFilterInput();
  clearAlert();
  await safeLoadFilteredRecords({ showLoading: false });
});

recordsStatusSelect.addEventListener('change', async () => {
  clearAlert();
  await safeLoadFilteredRecords({ showLoading: false });
});

recordsDateInput.addEventListener('change', async () => {
  clearAlert();
  await safeLoadFilteredRecords({ showLoading: false });
});

recordsSearchInput.addEventListener('input', () => {
  debouncedSearchRecords();
});

logoutButton.addEventListener('click', async () => {
  try {
    await fetchJson('/api/auth/logout', {
      method: 'POST'
    });

    setAdminView(false);
    billCard.classList.add('hidden');
    clearAlert();
    renderRecordsMessage('No records found');
    window.clearTimeout(autoRefreshTimer);

    if (usageChart) {
      usageChart.destroy();
      usageChart = null;
    }
  } catch (error) {
    console.error('logout click error:', error);
    showAlert(error.message, 'error');
  }
});

syncDateFilterInput();
checkSession();
