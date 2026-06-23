const userStatusForm = document.getElementById('user-status-form');
const userStatusCard = document.getElementById('user-status-card');
const checkStatusButton = document.getElementById('check-status-button');
const checkStatusSpinner = document.getElementById('check-status-spinner');
const checkStatusLabel = document.getElementById('check-status-label');
const toastContainer = document.getElementById('toast-container');

function formatDateTime(value) {
  if (!value) {
    return '--';
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(new Date(value));
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.add('show');
  });

  window.setTimeout(() => {
    toast.classList.remove('show');

    window.setTimeout(() => {
      toast.remove();
    }, 240);
  }, 2400);
}

function setLoadingState(isLoading) {
  checkStatusButton.disabled = isLoading;

  if (isLoading) {
    checkStatusSpinner.classList.remove('hidden');
    checkStatusLabel.textContent = 'Checking...';
    return;
  }

  checkStatusSpinner.classList.add('hidden');
  checkStatusLabel.textContent = 'Check Status';
}

function renderStatusState({ title, message, chipLabel, chipClass, iconClass, detailItems = [] }) {
  userStatusCard.className = 'result-card status-panel';
  userStatusCard.innerHTML = `
    <div class="status-panel-top">
      <div class="status-panel-icon">
        <i class="${iconClass}"></i>
      </div>
      <div class="status-panel-copy">
        <span class="status-chip ${chipClass}">${chipLabel}</span>
        <h4>${title}</h4>
        <p>${message}</p>
      </div>
    </div>
    ${
      detailItems.length
        ? `
          <div class="status-details">
            ${detailItems
              .map(
                (item) => `
                  <article class="status-detail">
                    <span>${item.label}</span>
                    <strong>${item.value}</strong>
                  </article>
                `
              )
              .join('')}
          </div>
        `
        : ''
    }
  `;

  userStatusCard.classList.remove('is-visible');

  requestAnimationFrame(() => {
    userStatusCard.classList.add('is-visible');
  });
}

function renderVehicleStatus(response) {
  if (!response.parked) {
    renderStatusState({
      title: 'No Active Parking Record',
      message: response.message,
      chipLabel: 'Not Found',
      chipClass: 'danger',
      iconClass: 'fa-solid fa-circle-exclamation'
    });
    showToast('No record found', 'error');
    return;
  }

  const { vehicleNumber, mobileNumber, slotNumber, entryTime } = response.data;

  renderStatusState({
    title: 'Vehicle Found Successfully',
    message: 'Your vehicle is currently parked and active in the system.',
    chipLabel: 'Active',
    chipClass: 'success',
    iconClass: 'fa-solid fa-circle-check',
    detailItems: [
      { label: 'Slot', value: slotNumber },
      { label: 'Status', value: 'Active' },
      { label: 'Vehicle No', value: vehicleNumber },
      { label: 'Mobile No', value: mobileNumber },
      { label: 'Entry Time', value: formatDateTime(entryTime) }
    ]
  });
  showToast('Vehicle found', 'success');
}

function validateUserInput(mobileNumber, vehicleNumber) {
  if (!mobileNumber || !vehicleNumber) {
    return 'Mobile number and vehicle number are required.';
  }

  if (!/^[0-9]{8,15}$/.test(mobileNumber)) {
    return 'Enter a valid mobile number.';
  }

  if (!/[a-z0-9]/i.test(vehicleNumber)) {
    return 'Enter a valid vehicle number.';
  }

  return null;
}

async function handleUserStatus(event) {
  event.preventDefault();

  const formData = new FormData(userStatusForm);
  const mobileNumber = String(formData.get('mobileNumber') || '').trim();
  const vehicleNumber = String(formData.get('vehicleNumber') || '').trim();
  const validationError = validateUserInput(mobileNumber, vehicleNumber);

  if (validationError) {
    renderStatusState({
      title: 'Input Validation Needed',
      message: validationError,
      chipLabel: 'Check Input',
      chipClass: 'warning',
      iconClass: 'fa-solid fa-triangle-exclamation'
    });
    showToast(validationError, 'error');
    return;
  }

  setLoadingState(true);
  renderStatusState({
    title: 'Searching Parking Records',
    message: 'Please wait while we verify the latest parking status for your vehicle.',
    chipLabel: 'Searching',
    chipClass: 'neutral',
    iconClass: 'fa-solid fa-magnifying-glass'
  });

  try {
    const query = new URLSearchParams({ mobileNumber, vehicleNumber }).toString();
    const response = await fetch(`/api/public/vehicle-status?${query}`);
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || 'Unable to fetch vehicle status.');
    }

    renderVehicleStatus(result);
  } catch (error) {
    renderStatusState({
      title: 'Request Failed',
      message: error.message,
      chipLabel: 'Error',
      chipClass: 'danger',
      iconClass: 'fa-solid fa-bug'
    });
    showToast(error.message, 'error');
  } finally {
    setLoadingState(false);
  }
}

userStatusForm.addEventListener('submit', handleUserStatus);
