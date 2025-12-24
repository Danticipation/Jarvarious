import { Router, Request, Response } from 'express';
import { eventsService } from './eventsService.js';

const router = Router();

// POST /api/events
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      eventType,
      format,
      startDate,
      endDate,
      timezone,
      organizerId,
      organizerName,
      organizerEmail,
      capacity,
      registrationStartDate,
      registrationEndDate,
      earlyBirdDeadline,
      venueId,
      venueName,
      bannerUrl,
      websiteUrl,
      tags,
      isPublic,
      requiresApproval,
      allowWaitlist,
      sendReminders,
      currency,
      metadata,
    } = req.body;

    if (!name || !eventType || !format || !startDate || !endDate || !timezone) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, eventType, format, startDate, endDate, timezone',
      });
    }

    const event = await eventsService.createEvent({
      name,
      description,
      eventType,
      format,
      startDate,
      endDate,
      timezone,
      organizerId,
      organizerName,
      organizerEmail,
      capacity,
      registrationStartDate,
      registrationEndDate,
      earlyBirdDeadline,
      venueId,
      venueName,
      bannerUrl,
      websiteUrl,
      tags,
      isPublic,
      requiresApproval,
      allowWaitlist,
      sendReminders,
      currency,
      metadata,
    });

    res.status(201).json({ success: true, event });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/events
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status, eventType, format, organizerId, startDate, endDate, isPublic, limit } = req.query;

    const events = await eventsService.listEvents({
      status: status as any,
      eventType: eventType as any,
      format: format as any,
      organizerId: organizerId as string,
      startDate: startDate as string,
      endDate: endDate as string,
      isPublic: isPublic === 'true',
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: events.length, events });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/events/:eventId
router.get('/:eventId', async (req: Request, res: Response) => {
  try {
    const event = await eventsService.getEvent(req.params.eventId);
    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }
    res.json({ success: true, event });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/events/:eventId
router.patch('/:eventId', async (req: Request, res: Response) => {
  try {
    const event = await eventsService.updateEvent(req.params.eventId, req.body);
    res.json({ success: true, event });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/events/:eventId/publish
router.post('/:eventId/publish', async (req: Request, res: Response) => {
  try {
    const event = await eventsService.publishEvent(req.params.eventId);
    res.json({ success: true, event });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/events/:eventId/cancel
router.post('/:eventId/cancel', async (req: Request, res: Response) => {
  try {
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: reason',
      });
    }

    const event = await eventsService.cancelEvent(req.params.eventId, reason);
    res.json({ success: true, event });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/events/venues
router.post('/venues', async (req: Request, res: Response) => {
  try {
    const {
      name,
      venueType,
      description,
      address,
      coordinates,
      capacity,
      rooms,
      amenities,
      parkingInfo,
      accessibilityInfo,
      contactName,
      contactEmail,
      contactPhone,
      websiteUrl,
      virtualPlatform,
      virtualMeetingUrl,
      metadata,
    } = req.body;

    if (!name || !venueType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, venueType',
      });
    }

    const venue = await eventsService.createVenue({
      name,
      venueType,
      description,
      address,
      coordinates,
      capacity,
      rooms,
      amenities,
      parkingInfo,
      accessibilityInfo,
      contactName,
      contactEmail,
      contactPhone,
      websiteUrl,
      virtualPlatform,
      virtualMeetingUrl,
      metadata,
    });

    res.status(201).json({ success: true, venue });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/events/venues/list
router.get('/venues/list', async (req: Request, res: Response) => {
  try {
    const { venueType, isActive, limit } = req.query;

    const venues = await eventsService.listVenues({
      venueType: venueType as any,
      isActive: isActive === 'true',
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: venues.length, venues });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/events/venues/:venueId
router.patch('/venues/:venueId', async (req: Request, res: Response) => {
  try {
    const venue = await eventsService.updateVenue(req.params.venueId, req.body);
    res.json({ success: true, venue });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/events/:eventId/registrations
router.post('/:eventId/registrations', async (req: Request, res: Response) => {
  try {
    const {
      eventName,
      attendeeName,
      attendeeEmail,
      attendeePhone,
      attendeeId,
      ticketType,
      ticketPrice,
      currency,
      quantity,
      discountCode,
      discountAmount,
      customFields,
      dietaryRestrictions,
      accessibilityNeeds,
      emergencyContact,
      registeredBy,
      registrationSource,
      notes,
      metadata,
    } = req.body;

    if (!attendeeName || !attendeeEmail || !ticketType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: attendeeName, attendeeEmail, ticketType',
      });
    }

    const registration = await eventsService.createRegistration({
      eventId: req.params.eventId,
      eventName,
      attendeeName,
      attendeeEmail,
      attendeePhone,
      attendeeId,
      ticketType,
      ticketPrice,
      currency,
      quantity,
      discountCode,
      discountAmount,
      customFields,
      dietaryRestrictions,
      accessibilityNeeds,
      emergencyContact,
      registeredBy,
      registrationSource,
      notes,
      metadata,
    });

    res.status(201).json({ success: true, registration });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/events/registrations/list
router.get('/registrations/list', async (req: Request, res: Response) => {
  try {
    const { eventId, status, ticketType, attendeeEmail, checkInStatus, limit } = req.query;

    const registrations = await eventsService.listRegistrations({
      eventId: eventId as string,
      status: status as any,
      ticketType: ticketType as any,
      attendeeEmail: attendeeEmail as string,
      checkInStatus: checkInStatus as any,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: registrations.length, registrations });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/events/registrations/:registrationId
router.patch('/registrations/:registrationId', async (req: Request, res: Response) => {
  try {
    const registration = await eventsService.updateRegistration(req.params.registrationId, req.body);
    res.json({ success: true, registration });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/events/registrations/:registrationId/cancel
router.post('/registrations/:registrationId/cancel', async (req: Request, res: Response) => {
  try {
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: reason',
      });
    }

    const registration = await eventsService.cancelRegistration(req.params.registrationId, reason);
    res.json({ success: true, registration });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/events/:eventId/sessions
router.post('/:eventId/sessions', async (req: Request, res: Response) => {
  try {
    const {
      eventName,
      title,
      description,
      sessionType,
      startTime,
      endTime,
      duration,
      venueId,
      venueName,
      roomName,
      capacity,
      speakerIds,
      speakers,
      track,
      level,
      tags,
      materials,
      isRecorded,
      requiresRegistration,
      metadata,
    } = req.body;

    if (!title || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: title, startTime, endTime',
      });
    }

    const session = await eventsService.createSession({
      eventId: req.params.eventId,
      eventName,
      title,
      description,
      sessionType,
      startTime,
      endTime,
      duration,
      venueId,
      venueName,
      roomName,
      capacity,
      speakerIds,
      speakers,
      track,
      level,
      tags,
      materials,
      isRecorded,
      requiresRegistration,
      metadata,
    });

    res.status(201).json({ success: true, session });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/events/sessions/list
router.get('/sessions/list', async (req: Request, res: Response) => {
  try {
    const { eventId, status, venueId, speakerId, track, level, limit } = req.query;

    const sessions = await eventsService.listSessions({
      eventId: eventId as string,
      status: status as any,
      venueId: venueId as string,
      speakerId: speakerId as string,
      track: track as string,
      level: level as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: sessions.length, sessions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/events/sessions/:sessionId
router.patch('/sessions/:sessionId', async (req: Request, res: Response) => {
  try {
    const session = await eventsService.updateSession(req.params.sessionId, req.body);
    res.json({ success: true, session });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/events/speakers
router.post('/speakers', async (req: Request, res: Response) => {
  try {
    const {
      name,
      email,
      phone,
      title,
      organization,
      bio,
      photoUrl,
      websiteUrl,
      linkedinUrl,
      twitterHandle,
      expertise,
      speakerRole,
      travelRequired,
      accommodationRequired,
      speakerFee,
      currency,
      availabilityNotes,
      notes,
      metadata,
    } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, email',
      });
    }

    const speaker = await eventsService.createSpeaker({
      name,
      email,
      phone,
      title,
      organization,
      bio,
      photoUrl,
      websiteUrl,
      linkedinUrl,
      twitterHandle,
      expertise,
      speakerRole,
      travelRequired,
      accommodationRequired,
      speakerFee,
      currency,
      availabilityNotes,
      notes,
      metadata,
    });

    res.status(201).json({ success: true, speaker });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/events/speakers/list
router.get('/speakers/list', async (req: Request, res: Response) => {
  try {
    const { eventId, expertise, limit } = req.query;

    const speakers = await eventsService.listSpeakers({
      eventId: eventId as string,
      expertise: expertise as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: speakers.length, speakers });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/events/speakers/:speakerId
router.patch('/speakers/:speakerId', async (req: Request, res: Response) => {
  try {
    const speaker = await eventsService.updateSpeaker(req.params.speakerId, req.body);
    res.json({ success: true, speaker });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/events/:eventId/tickets
router.post('/:eventId/tickets', async (req: Request, res: Response) => {
  try {
    const {
      eventName,
      name,
      description,
      ticketType,
      price,
      currency,
      quantity,
      salesStartDate,
      salesEndDate,
      minPurchase,
      maxPurchase,
      includesBenefits,
      metadata,
    } = req.body;

    if (!name || !ticketType || price === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, ticketType, price',
      });
    }

    const ticket = await eventsService.createTicket({
      eventId: req.params.eventId,
      eventName,
      name,
      description,
      ticketType,
      price,
      currency,
      quantity,
      salesStartDate,
      salesEndDate,
      minPurchase,
      maxPurchase,
      includesBenefits,
      metadata,
    });

    res.status(201).json({ success: true, ticket });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/events/tickets/list
router.get('/tickets/list', async (req: Request, res: Response) => {
  try {
    const { eventId, ticketType, isActive, limit } = req.query;

    const tickets = await eventsService.listTickets({
      eventId: eventId as string,
      ticketType: ticketType as any,
      isActive: isActive === 'true',
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: tickets.length, tickets });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/events/:eventId/check-in
router.post('/:eventId/check-in', async (req: Request, res: Response) => {
  try {
    const {
      eventName,
      registrationId,
      registrationNumber,
      attendeeId,
      attendeeName,
      attendeeEmail,
      checkInMethod,
      checkInLocation,
      checkInBy,
      materialsDistributed,
      notes,
      metadata,
    } = req.body;

    if (!registrationId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: registrationId',
      });
    }

    const checkIn = await eventsService.checkInAttendee({
      eventId: req.params.eventId,
      eventName,
      registrationId,
      registrationNumber,
      attendeeId,
      attendeeName,
      attendeeEmail,
      checkInMethod,
      checkInLocation,
      checkInBy,
      materialsDistributed,
      notes,
      metadata,
    });

    res.status(201).json({ success: true, checkIn });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/events/check-ins/list
router.get('/check-ins/list', async (req: Request, res: Response) => {
  try {
    const { eventId, registrationId, checkInMethod, limit } = req.query;

    const checkIns = await eventsService.listCheckIns({
      eventId: eventId as string,
      registrationId: registrationId as string,
      checkInMethod: checkInMethod as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: checkIns.length, checkIns });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/events/:eventId/feedback
router.post('/:eventId/feedback', async (req: Request, res: Response) => {
  try {
    const {
      eventName,
      sessionId,
      sessionTitle,
      attendeeId,
      attendeeName,
      attendeeEmail,
      overallRating,
      contentRating,
      speakerRating,
      venueRating,
      organizationRating,
      comments,
      suggestions,
      wouldRecommend,
      wouldAttendAgain,
      customResponses,
      metadata,
    } = req.body;

    const feedback = await eventsService.createFeedback({
      eventId: req.params.eventId,
      eventName,
      sessionId,
      sessionTitle,
      attendeeId,
      attendeeName,
      attendeeEmail,
      overallRating,
      contentRating,
      speakerRating,
      venueRating,
      organizationRating,
      comments,
      suggestions,
      wouldRecommend,
      wouldAttendAgain,
      customResponses,
      metadata,
    });

    res.status(201).json({ success: true, feedback });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/events/feedback/list
router.get('/feedback/list', async (req: Request, res: Response) => {
  try {
    const { eventId, sessionId, minRating, limit } = req.query;

    const feedback = await eventsService.listFeedback({
      eventId: eventId as string,
      sessionId: sessionId as string,
      minRating: minRating ? (parseInt(minRating as string) as any) : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: feedback.length, feedback });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/events/:eventId/schedules
router.post('/:eventId/schedules', async (req: Request, res: Response) => {
  try {
    const { eventName, date, timeSlots, notes, metadata } = req.body;

    if (!date || !timeSlots) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: date, timeSlots',
      });
    }

    const schedule = await eventsService.createSchedule({
      eventId: req.params.eventId,
      eventName,
      date,
      timeSlots,
      notes,
      metadata,
    });

    res.status(201).json({ success: true, schedule });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/events/schedules/list
router.get('/schedules/list', async (req: Request, res: Response) => {
  try {
    const { eventId, date, limit } = req.query;

    const schedules = await eventsService.listSchedules({
      eventId: eventId as string,
      date: date as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: schedules.length, schedules });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/events/:eventId/stats
router.get('/:eventId/stats', async (req: Request, res: Response) => {
  try {
    const stats = await eventsService.getEventStats(req.params.eventId);
    res.json({ success: true, stats });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/events/health
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'events',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

export default router;
