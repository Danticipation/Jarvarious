import { Router, Request, Response } from 'express';
import { appointmentsService } from './appointmentsService.js';

const router = Router();

// POST /api/appointments
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      type,
      customerId,
      customerName,
      customerEmail,
      customerPhone,
      assignedTo,
      assignedToName,
      startTime,
      endTime,
      duration,
      timezone,
      location,
      locationDetails,
      recurrence,
      resources,
      notes,
      internalNotes,
      bookingSource,
      bookedBy,
      metadata,
    } = req.body;

    if (!title || !type || !customerId || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: title, type, customerId, startTime, endTime',
      });
    }

    const appointment = await appointmentsService.createAppointment({
      title,
      description,
      type,
      customerId,
      customerName,
      customerEmail,
      customerPhone,
      assignedTo,
      assignedToName,
      startTime,
      endTime,
      duration,
      timezone,
      location,
      locationDetails,
      recurrence,
      resources,
      notes,
      internalNotes,
      bookingSource,
      bookedBy,
      metadata,
    });

    res.status(201).json({ success: true, appointment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/appointments
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status, type, customerId, assignedTo, startDate, endDate, bookingSource, limit } = req.query;

    const appointments = await appointmentsService.listAppointments({
      status: status as any,
      type: type as any,
      customerId: customerId as string,
      assignedTo: assignedTo as string,
      startDate: startDate as string,
      endDate: endDate as string,
      bookingSource: bookingSource as any,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: appointments.length, appointments });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/appointments/:appointmentId
router.get('/:appointmentId', async (req: Request, res: Response) => {
  try {
    const appointment = await appointmentsService.getAppointment(req.params.appointmentId);
    if (!appointment) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }
    res.json({ success: true, appointment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/appointments/:appointmentId
router.patch('/:appointmentId', async (req: Request, res: Response) => {
  try {
    const appointment = await appointmentsService.updateAppointment(req.params.appointmentId, req.body);
    res.json({ success: true, appointment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/appointments/:appointmentId
router.delete('/:appointmentId', async (req: Request, res: Response) => {
  try {
    await appointmentsService.deleteAppointment(req.params.appointmentId);
    res.json({ success: true, message: 'Appointment deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/appointments/:appointmentId/confirm
router.post('/:appointmentId/confirm', async (req: Request, res: Response) => {
  try {
    const { confirmedBy } = req.body;
    const appointment = await appointmentsService.confirmAppointment(req.params.appointmentId, confirmedBy);
    res.json({ success: true, appointment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/appointments/:appointmentId/check-in
router.post('/:appointmentId/check-in', async (req: Request, res: Response) => {
  try {
    const appointment = await appointmentsService.checkInAppointment(req.params.appointmentId);
    res.json({ success: true, appointment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/appointments/:appointmentId/complete
router.post('/:appointmentId/complete', async (req: Request, res: Response) => {
  try {
    const { notes } = req.body;
    const appointment = await appointmentsService.completeAppointment(req.params.appointmentId, notes);
    res.json({ success: true, appointment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/appointments/:appointmentId/cancel
router.post('/:appointmentId/cancel', async (req: Request, res: Response) => {
  try {
    const { reason, cancelledBy, notifyCustomer } = req.body;

    if (!reason || !cancelledBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: reason, cancelledBy',
      });
    }

    const appointment = await appointmentsService.cancelAppointment(req.params.appointmentId, {
      reason,
      cancelledBy,
      notifyCustomer,
    });

    res.json({ success: true, appointment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/appointments/:appointmentId/reschedule
router.post('/:appointmentId/reschedule', async (req: Request, res: Response) => {
  try {
    const { newStartTime, newEndTime, reason, rescheduledBy } = req.body;

    if (!newStartTime || !newEndTime) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: newStartTime, newEndTime',
      });
    }

    const appointment = await appointmentsService.rescheduleAppointment(req.params.appointmentId, {
      newStartTime,
      newEndTime,
      reason,
      rescheduledBy,
    });

    res.json({ success: true, appointment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/appointments/:appointmentId/no-show
router.post('/:appointmentId/no-show', async (req: Request, res: Response) => {
  try {
    const { reason } = req.body;
    const appointment = await appointmentsService.markNoShow(req.params.appointmentId, reason);
    res.json({ success: true, appointment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/appointments/availability
router.post('/availability', async (req: Request, res: Response) => {
  try {
    const {
      providerId,
      providerName,
      dayOfWeek,
      startTime,
      endTime,
      slotDuration,
      maxBookings,
      isRecurring,
      specificDate,
      location,
    } = req.body;

    if (!providerId || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: providerId, startTime, endTime',
      });
    }

    const slot = await appointmentsService.createAvailabilitySlot({
      providerId,
      providerName,
      dayOfWeek,
      startTime,
      endTime,
      slotDuration,
      maxBookings,
      isRecurring,
      specificDate,
      location,
    });

    res.status(201).json({ success: true, slot });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/appointments/availability/list
router.get('/availability/list', async (req: Request, res: Response) => {
  try {
    const { providerId, date, dayOfWeek, location } = req.query;

    const slots = await appointmentsService.listAvailableSlots({
      providerId: providerId as string,
      date: date as string,
      dayOfWeek: dayOfWeek ? parseInt(dayOfWeek as string) : undefined,
      location: location as string,
    });

    res.json({ success: true, count: slots.length, slots });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/appointments/block-time
router.post('/block-time', async (req: Request, res: Response) => {
  try {
    const { providerId, startTime, endTime, reason, isRecurring, recurrencePattern } = req.body;

    if (!providerId || !startTime || !endTime || !reason) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: providerId, startTime, endTime, reason',
      });
    }

    const blockedTime = await appointmentsService.blockTime({
      providerId,
      startTime,
      endTime,
      reason,
      isRecurring,
      recurrencePattern,
    });

    res.status(201).json({ success: true, blockedTime });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/appointments/waitlist
router.post('/waitlist', async (req: Request, res: Response) => {
  try {
    const {
      customerId,
      customerName,
      customerEmail,
      customerPhone,
      appointmentType,
      preferredProviderId,
      preferredTimeSlots,
      requestedDate,
      priority,
      notes,
      expiresAt,
    } = req.body;

    if (!customerId || !customerName || !appointmentType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: customerId, customerName, appointmentType',
      });
    }

    const entry = await appointmentsService.addToWaitlist({
      customerId,
      customerName,
      customerEmail,
      customerPhone,
      appointmentType,
      preferredProviderId,
      preferredTimeSlots,
      requestedDate,
      priority,
      notes,
      expiresAt,
    });

    res.status(201).json({ success: true, entry });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/appointments/waitlist/list
router.get('/waitlist/list', async (req: Request, res: Response) => {
  try {
    const { status, appointmentType, preferredProviderId } = req.query;

    const entries = await appointmentsService.listWaitlist({
      status: status as string,
      appointmentType: appointmentType as any,
      preferredProviderId: preferredProviderId as string,
    });

    res.json({ success: true, count: entries.length, entries });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/appointments/waitlist/:entryId/notify
router.post('/waitlist/:entryId/notify', async (req: Request, res: Response) => {
  try {
    const entry = await appointmentsService.notifyWaitlistEntry(req.params.entryId);
    res.json({ success: true, entry });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/appointments/reminders
router.post('/reminders', async (req: Request, res: Response) => {
  try {
    const { appointmentId, type, scheduledTime, recipient, message } = req.body;

    if (!appointmentId || !type || !scheduledTime || !recipient) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: appointmentId, type, scheduledTime, recipient',
      });
    }

    const reminder = await appointmentsService.createReminder({
      appointmentId,
      type,
      scheduledTime,
      recipient,
      message,
    });

    res.status(201).json({ success: true, reminder });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/appointments/reminders/list
router.get('/reminders/list', async (req: Request, res: Response) => {
  try {
    const { appointmentId } = req.query;
    const reminders = await appointmentsService.listReminders(appointmentId as string);
    res.json({ success: true, count: reminders.length, reminders });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/appointments/stats
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const { startDate, endDate, providerId } = req.query;

    const stats = await appointmentsService.getAppointmentStats({
      startDate: startDate as string,
      endDate: endDate as string,
      providerId: providerId as string,
    });

    res.json({ success: true, stats });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/appointments/health
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'appointments',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

export default router;
