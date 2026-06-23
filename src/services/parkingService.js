const ONE_HOUR_IN_MS = 60 * 60 * 1000;

function normalizeVehicleNumber(vehicleNumber = '') {
  return vehicleNumber.trim().toUpperCase().replace(/\s+/g, '');
}

function normalizeMobileNumber(mobileNumber = '') {
  return mobileNumber.replace(/\D/g, '').trim();
}

function formatSlotLabel(slotId) {
  return `P-${String(slotId).padStart(3, '0')}`;
}

function calculateParkingBill(entryTime, exitTime, ratePerHour) {
  const durationMs = Math.max(new Date(exitTime).getTime() - new Date(entryTime).getTime(), 0);
  const parkedHours = Math.max(1, Math.ceil(durationMs / ONE_HOUR_IN_MS));
  const totalAmount = parkedHours * Number(ratePerHour);

  return {
    parkedHours,
    totalAmount: Number(totalAmount.toFixed(2))
  };
}

module.exports = {
  normalizeVehicleNumber,
  normalizeMobileNumber,
  formatSlotLabel,
  calculateParkingBill
};
