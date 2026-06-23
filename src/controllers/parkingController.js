const pool = require('../config/db');
const {
  normalizeMobileNumber,
  normalizeVehicleNumber,
  formatSlotLabel,
  calculateParkingBill
} = require('../services/parkingService');

async function getVehicleStatus(req, res, next) {
  try {
    const mobileNumber = normalizeMobileNumber(req.query.mobileNumber || '');
    const vehicleNumber = normalizeVehicleNumber(req.query.vehicleNumber || '');

    if (!mobileNumber || !vehicleNumber) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number and vehicle number are required.'
      });
    }

    const [rows] = await pool.query(
      `SELECT mobile_number, vehicle_number, slot_id, entry_time
       FROM parking_records
       WHERE mobile_number = ? AND vehicle_number = ?
       LIMIT 1`,
      [mobileNumber, vehicleNumber]
    );

    if (!rows.length) {
      return res.json({
        success: true,
        parked: false,
        message: 'Vehicle not currently parked / Not available'
      });
    }

    const record = rows[0];

    return res.json({
      success: true,
      parked: true,
      message: 'Vehicle found in parking.',
      data: {
        mobileNumber: record.mobile_number,
        vehicleNumber: record.vehicle_number,
        slotNumber: formatSlotLabel(record.slot_id),
        entryTime: record.entry_time
      }
    });
  } catch (error) {
    next(error);
  }
}

async function getDashboard(req, res, next) {
  try {
    const [
      slotSummaryResult,
      slotsResult,
      activeRecordsResult,
      historyResult,
      todayRevenueResult,
      peakHourResult,
      weeklyTrendResult
    ] = await Promise.all([
      pool.query(
        `SELECT
          COUNT(*) AS totalSlots,
          SUM(CASE WHEN is_occupied = TRUE THEN 1 ELSE 0 END) AS occupiedSlots,
          SUM(CASE WHEN is_occupied = FALSE THEN 1 ELSE 0 END) AS availableSlots
         FROM parking_slots`
      ),
      pool.query(
        `SELECT
          ps.slot_id,
          ps.is_occupied,
          pr.vehicle_number,
          pr.entry_time
         FROM parking_slots ps
         LEFT JOIN parking_records pr ON pr.slot_id = ps.slot_id
         ORDER BY ps.slot_id ASC`
      ),
      pool.query(
        `SELECT
          mobile_number,
          vehicle_number,
          slot_id,
          entry_time,
          rate_per_hour
         FROM parking_records
         ORDER BY entry_time ASC`
      ),
      pool.query(
        `SELECT
          vehicle_number,
          mobile_number,
          slot_id,
          entry_time,
          exit_time,
          parked_hours,
          rate_per_hour,
          total_amount,
          payment_mode
         FROM parking_history
         ORDER BY exit_time DESC
         LIMIT 8`
      ),
      pool.query(
        `SELECT
          COUNT(*) AS exitsToday,
          COALESCE(SUM(total_amount), 0) AS revenueToday
         FROM parking_history
         WHERE DATE(exit_time) = CURDATE()`
      ),
      pool.query(
        `SELECT
          HOUR(entry_time) AS peakHour,
          COUNT(*) AS totalEntries
         FROM parking_history
         GROUP BY HOUR(entry_time)
         ORDER BY totalEntries DESC, peakHour ASC
         LIMIT 1`
      ),
      pool.query(
        `SELECT
          DATE(exit_time) AS day,
          COUNT(*) AS exitsCount,
          COALESCE(SUM(total_amount), 0) AS revenue
         FROM parking_history
         WHERE exit_time >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
         GROUP BY DATE(exit_time)
         ORDER BY day ASC`
      )
    ]);

    const summary = slotSummaryResult[0][0];
    const today = todayRevenueResult[0][0];
    const peak = peakHourResult[0][0] || null;
    const totalSlots = Number(summary.totalSlots || 0);
    const occupiedSlots = Number(summary.occupiedSlots || 0);
    const availableSlots = Number(summary.availableSlots || 0);
    const trendMap = new Map(
      weeklyTrendResult[0].map((row) => [
        new Date(row.day).toISOString().slice(0, 10),
        {
          exitsCount: Number(row.exitsCount || 0),
          revenue: Number(row.revenue || 0)
        }
      ])
    );
    const dailyTrend = [];

    for (let offset = 6; offset >= 0; offset -= 1) {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - offset);
      const dateKey = date.toISOString().slice(0, 10);
      const trendRow = trendMap.get(dateKey) || { exitsCount: 0, revenue: 0 };
      dailyTrend.push({
        date: dateKey,
        exitsCount: trendRow.exitsCount,
        revenue: trendRow.revenue
      });
    }

    return res.json({
      success: true,
      data: {
        stats: {
          totalSlots,
          occupiedSlots,
          availableSlots,
          occupancyRate: totalSlots ? Number(((occupiedSlots / totalSlots) * 100).toFixed(1)) : 0,
          exitsToday: Number(today.exitsToday || 0),
          revenueToday: Number(today.revenueToday || 0)
        },
        analytics: {
          peakHourLabel: peak ? `${String(peak.peakHour).padStart(2, '0')}:00 - ${String(Number(peak.peakHour) + 1).padStart(2, '0')}:00` : 'No data yet',
          peakHourEntries: peak ? Number(peak.totalEntries) : 0,
          dailyTrend
        },
        slots: slotsResult[0].map((slot) => ({
          slotId: slot.slot_id,
          slotLabel: formatSlotLabel(slot.slot_id),
          isOccupied: Boolean(slot.is_occupied),
          vehicleNumber: slot.vehicle_number || null,
          entryTime: slot.entry_time || null
        })),
        activeVehicles: activeRecordsResult[0].map((record) => ({
          mobileNumber: record.mobile_number,
          vehicleNumber: record.vehicle_number,
          slotNumber: formatSlotLabel(record.slot_id),
          entryTime: record.entry_time,
          ratePerHour: Number(record.rate_per_hour)
        })),
        recentHistory: historyResult[0].map((record) => ({
          vehicleNumber: record.vehicle_number,
          mobileNumber: record.mobile_number,
          slotNumber: formatSlotLabel(record.slot_id),
          entryTime: record.entry_time,
          exitTime: record.exit_time,
          parkedHours: Number(record.parked_hours),
          ratePerHour: Number(record.rate_per_hour),
          totalAmount: Number(record.total_amount),
          paymentMode: record.payment_mode
        }))
      }
    });
  } catch (error) {
    next(error);
  }
}

async function vehicleIn(req, res, next) {
  let connection;
  try {
    connection = await pool.getConnection();
    const mobileNumber = normalizeMobileNumber(req.body.mobileNumber || '');
    const vehicleNumber = normalizeVehicleNumber(req.body.vehicleNumber || '');
    const ratePerHour = Number(req.body.ratePerHour);

    if (!mobileNumber || !vehicleNumber || !ratePerHour || ratePerHour <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number, vehicle number, and valid rate per hour are required.'
      });
    }

    await connection.beginTransaction();

    const [existingVehicles] = await connection.query(
      'SELECT record_id FROM parking_records WHERE vehicle_number = ? LIMIT 1',
      [vehicleNumber]
    );

    if (existingVehicles.length) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: 'This vehicle is already parked.'
      });
    }

    const [freeSlots] = await connection.query(
      `SELECT slot_id
       FROM parking_slots
       WHERE is_occupied = FALSE
       ORDER BY slot_id ASC
       LIMIT 1
       FOR UPDATE`
    );

    if (!freeSlots.length) {
      await connection.rollback();
      return res.status(409).json({
        success: false,
        message: 'No free parking slots available right now.'
      });
    }

    const slotId = freeSlots[0].slot_id;
    const entryTime = new Date();

    await connection.query(
      'UPDATE parking_slots SET is_occupied = TRUE WHERE slot_id = ?',
      [slotId]
    );

    await connection.query(
      `INSERT INTO parking_records
        (mobile_number, vehicle_number, slot_id, entry_time, rate_per_hour)
       VALUES (?, ?, ?, ?, ?)`,
      [mobileNumber, vehicleNumber, slotId, entryTime, ratePerHour]
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: 'Vehicle parked successfully.',
      data: {
        mobileNumber,
        vehicleNumber,
        slotNumber: formatSlotLabel(slotId),
        entryTime,
        ratePerHour
      }
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

async function vehicleOut(req, res, next) {
  let connection;
  try {
    connection = await pool.getConnection();
    const vehicleNumber = normalizeVehicleNumber(req.body.vehicleNumber || '');
    const paymentMode = String(req.body.paymentMode || 'Cash').trim() || 'Cash';

    if (!vehicleNumber) {
      return res.status(400).json({
        success: false,
        message: 'Vehicle number is required.'
      });
    }

    await connection.beginTransaction();

    const [rows] = await connection.query(
      `SELECT
        record_id,
        mobile_number,
        vehicle_number,
        slot_id,
        entry_time,
        rate_per_hour
       FROM parking_records
       WHERE vehicle_number = ?
       LIMIT 1
       FOR UPDATE`,
      [vehicleNumber]
    );

    if (!rows.length) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: 'Vehicle not found in active parking records.'
      });
    }

    const record = rows[0];
    const exitTime = new Date();
    const bill = calculateParkingBill(record.entry_time, exitTime, record.rate_per_hour);

    await connection.query(
      `INSERT INTO parking_history
        (mobile_number, vehicle_number, slot_id, entry_time, exit_time, parked_hours, rate_per_hour, total_amount, payment_mode)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        record.mobile_number,
        record.vehicle_number,
        record.slot_id,
        record.entry_time,
        exitTime,
        bill.parkedHours,
        record.rate_per_hour,
        bill.totalAmount,
        paymentMode
      ]
    );

    await connection.query(
      'DELETE FROM parking_records WHERE record_id = ?',
      [record.record_id]
    );

    await connection.query(
      'UPDATE parking_slots SET is_occupied = FALSE WHERE slot_id = ?',
      [record.slot_id]
    );

    await connection.commit();

    return res.json({
      success: true,
      message: 'Vehicle exited successfully and bill generated.',
      data: {
        vehicleNumber: record.vehicle_number,
        mobileNumber: record.mobile_number,
        slotNumber: formatSlotLabel(record.slot_id),
        entryTime: record.entry_time,
        exitTime,
        parkedHours: bill.parkedHours,
        ratePerHour: Number(record.rate_per_hour),
        totalAmount: bill.totalAmount,
        paymentMode
      }
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }
    next(error);
  } finally {
    if (connection) {
      connection.release();
    }
  }
}

async function getHistory(req, res, next) {
  try {
    const limit = Math.min(Number(req.query.limit || 20), 50);

    const [rows] = await pool.query(
      `SELECT
        vehicle_number,
        mobile_number,
        slot_id,
        entry_time,
        exit_time,
        parked_hours,
        rate_per_hour,
        total_amount,
        payment_mode
       FROM parking_history
       ORDER BY exit_time DESC
       LIMIT ?`,
      [limit]
    );

    return res.json({
      success: true,
      data: rows.map((record) => ({
        vehicleNumber: record.vehicle_number,
        mobileNumber: record.mobile_number,
        slotNumber: formatSlotLabel(record.slot_id),
        entryTime: record.entry_time,
        exitTime: record.exit_time,
        parkedHours: Number(record.parked_hours),
        ratePerHour: Number(record.rate_per_hour),
        totalAmount: Number(record.total_amount),
        paymentMode: record.payment_mode
      }))
    });
  } catch (error) {
    next(error);
  }
}

async function getPublicSlotSummary(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT
        COUNT(*) AS totalSlots,
        SUM(CASE WHEN is_occupied = TRUE THEN 1 ELSE 0 END) AS occupiedSlots,
        SUM(CASE WHEN is_occupied = FALSE THEN 1 ELSE 0 END) AS availableSlots
       FROM parking_slots`
    );

    const summary = rows[0] || {};
    const totalSlots = Number(summary.totalSlots || 0);
    const occupiedSlots = Number(summary.occupiedSlots || 0);
    const availableSlots = Number(summary.availableSlots || 0);

    return res.json({
      success: true,
      data: {
        totalSlots,
        occupiedSlots,
        availableSlots,
        occupancyRate: totalSlots ? Number(((occupiedSlots / totalSlots) * 100).toFixed(1)) : 0
      }
    });
  } catch (error) {
    next(error);
  }
}

async function getRecords(req, res, next) {
  try {
    const searchTerm = String(req.query.search || '').trim();
    const status = String(req.query.status || 'all').trim().toLowerCase();
    const date = String(req.query.date || '').trim();
    const limit = Math.min(Math.max(Number(req.query.limit || 100), 1), 300);
    const historyConditions = [];
    const historyParams = [];
    const activeConditions = [];
    const activeParams = [];

    if (searchTerm) {
      const vehicleSearch = `%${searchTerm}%`;
      const mobileSearch = `%${searchTerm.replace(/\D/g, '') || searchTerm}%`;
      historyConditions.push('(LOWER(vehicle_number) LIKE LOWER(?) OR mobile_number LIKE ?)');
      historyParams.push(vehicleSearch, mobileSearch);
      activeConditions.push('(LOWER(vehicle_number) LIKE LOWER(?) OR mobile_number LIKE ?)');
      activeParams.push(vehicleSearch, mobileSearch);
    }

    if (date) {
      historyConditions.push('DATE(exit_time) = ?');
      historyParams.push(date);
      activeConditions.push('DATE(entry_time) = ?');
      activeParams.push(date);
    }

    let rows = [];

    if (status === 'active') {
      const activeWhereClause = activeConditions.length ? `WHERE ${activeConditions.join(' AND ')}` : '';
      const [activeRows] = await pool.query(
        `SELECT
          vehicle_number,
          mobile_number,
          slot_id,
          entry_time,
          NULL AS exit_time,
          NULL AS total_amount,
          'active' AS record_status
         FROM parking_records
         ${activeWhereClause}
         ORDER BY entry_time DESC
         LIMIT ?`,
        [...activeParams, limit]
      );

      rows = activeRows;
    } else if (status === 'history') {
      const historyWhereClause = historyConditions.length ? `WHERE ${historyConditions.join(' AND ')}` : '';
      const [historyRows] = await pool.query(
        `SELECT
          vehicle_number,
          mobile_number,
          slot_id,
          entry_time,
          exit_time,
          total_amount,
          'history' AS record_status
         FROM parking_history
         ${historyWhereClause}
         ORDER BY exit_time DESC
         LIMIT ?`,
        [...historyParams, limit]
      );

      rows = historyRows;
    } else {
      const activeWhereClause = activeConditions.length ? `WHERE ${activeConditions.join(' AND ')}` : '';
      const historyWhereClause = historyConditions.length ? `WHERE ${historyConditions.join(' AND ')}` : '';
      const [combinedRows] = await pool.query(
        `SELECT *
         FROM (
           SELECT
             vehicle_number,
             mobile_number,
             slot_id,
             entry_time,
             NULL AS exit_time,
             NULL AS total_amount,
             'active' AS record_status
           FROM parking_records
           ${activeWhereClause}

           UNION ALL

           SELECT
             vehicle_number,
             mobile_number,
             slot_id,
             entry_time,
             exit_time,
             total_amount,
             'history' AS record_status
           FROM parking_history
           ${historyWhereClause}
         ) AS combined
         ORDER BY COALESCE(exit_time, entry_time) DESC
         LIMIT ?`,
        [...activeParams, ...historyParams, limit]
      );

      rows = combinedRows;
    }

    const safeRows = Array.isArray(rows) ? rows : [];

    if (!Array.isArray(rows)) {
      console.error('getRecords expected array but received:', rows);
    }

    return res.json({
      success: true,
      data: safeRows.map((record) => ({
        vehicleNumber: record.vehicle_number,
        mobileNumber: record.mobile_number,
        slotNumber: formatSlotLabel(record.slot_id),
        entryTime: record.entry_time,
        exitTime: record.exit_time,
        amount: record.total_amount === null ? null : Number(record.total_amount),
        status: record.record_status
      }))
    });
  } catch (error) {
    console.error('getRecords error:', error);
    return res.status(500).json({
      success: false,
      message: 'Unable to search records right now. Please try again.',
      data: [],
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
}

module.exports = {
  getVehicleStatus,
  getDashboard,
  vehicleIn,
  vehicleOut,
  getHistory,
  getPublicSlotSummary,
  getRecords
};
