import { Router, Request, Response } from 'express';
import calendarService from './calendarService.js';

const router = Router();

// ============================================================================
// CALENDAR MANAGEMENT ENDPOINTS
// ============================================================================

/**
 * POST /api/calendar/calendars
 * Create a new calendar
 */
router.post('/calendars', async (req: Request, res: Response) => {
  try {
    const calendar = req.body;

    if (!calendar.name || !calendar.ownerId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, ownerId'
      });
    }

    const result = await calendarService.createCalendar(calendar);

    if (result.success) {
      res.status(201).json({
        success: true,
        calendarId: result.calendarId,
        message: 'Calendar created successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create calendar'
    });
  }
});

/**
 * GET /api/calendar/calendars/:calendarId
 * Get calendar by ID
 */
router.get('/calendars/:calendarId', async (req: Request, res: Response) => {
  try {
    const { calendarId } = req.params;
    const calendar = await calendarService.getCalendar(calendarId);

    if (calendar) {
      res.json({
        success: true,
        calendar
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Calendar not found'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch calendar'
    });
  }
});

/**
 * GET /api/calendar/calendars
 * List calendars with optional filters
 */
router.get('/calendars', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.ownerId) {
      filters.ownerId = req.query.ownerId as string;
    }
    if (req.query.shared !== undefined) {
      filters.shared = req.query.shared === 'true';
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const calendars = await calendarService.listCalendars(filters);

    res.json({
      success: true,
      count: calendars.length,
      calendars
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list calendars'
    });
  }
});

// ============================================================================
// EVENT MANAGEMENT ENDPOINTS
// ============================================================================

/**
 * POST /api/calendar/events
 * Create a new event
 */
router.post('/events', async (req: Request, res: Response) => {
  try {
    const event = req.body;

    if (!event.title || !event.startTime || !event.endTime) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: title, startTime, endTime'
      });
    }

    const result = await calendarService.createEvent(event);

    if (result.success) {
      res.status(201).json({
        success: true,
        eventId: result.eventId,
        message: 'Event created successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create event'
    });
  }
});

/**
 * GET /api/calendar/events/:eventId
 * Get event by ID
 */
router.get('/events/:eventId', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;
    const event = await calendarService.getEvent(eventId);

    if (event) {
      res.json({
        success: true,
        event
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Event not found'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch event'
    });
  }
});

/**
 * GET /api/calendar/events
 * List events with optional filters
 */
router.get('/events', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.eventType) {
      filters.eventType = req.query.eventType as string;
    }
    if (req.query.status) {
      filters.status = req.query.status as string;
    }
    if (req.query.startDate) {
      filters.startDate = req.query.startDate as string;
    }
    if (req.query.endDate) {
      filters.endDate = req.query.endDate as string;
    }
    if (req.query.organizer) {
      filters.organizer = req.query.organizer as string;
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const events = await calendarService.listEvents(filters);

    res.json({
      success: true,
      count: events.length,
      events
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list events'
    });
  }
});

/**
 * PATCH /api/calendar/events/:eventId
 * Update event
 */
router.patch('/events/:eventId', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;
    const updates = req.body;

    const result = await calendarService.updateEvent(eventId, updates);

    if (result.success) {
      res.json({
        success: true,
        message: 'Event updated successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update event'
    });
  }
});

/**
 * DELETE /api/calendar/events/:eventId
 * Delete event
 */
router.delete('/events/:eventId', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;
    const result = await calendarService.deleteEvent(eventId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Event deleted successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete event'
    });
  }
});

// ============================================================================
// AVAILABILITY & SCHEDULING ENDPOINTS
// ============================================================================

/**
 * GET /api/calendar/availability/:userId
 * Check user availability
 */
router.get('/availability/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required query parameters: startDate, endDate'
      });
    }

    const availability = await calendarService.checkAvailability(
      userId,
      startDate as string,
      endDate as string
    );

    res.json({
      success: true,
      availability
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to check availability'
    });
  }
});

// ============================================================================
// STATISTICS ENDPOINTS
// ============================================================================

/**
 * GET /api/calendar/stats/overview
 * Get calendar statistics
 */
router.get('/stats/overview', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.startDate) {
      filters.startDate = req.query.startDate as string;
    }
    if (req.query.endDate) {
      filters.endDate = req.query.endDate as string;
    }

    const stats = await calendarService.getStatistics(filters);

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch statistics'
    });
  }
});

// ============================================================================
// AI-POWERED FEATURES
// ============================================================================

/**
 * POST /api/calendar/ai/smart-schedule
 * Get AI-powered scheduling suggestions
 */
router.post('/ai/smart-schedule', async (req: Request, res: Response) => {
  try {
    const { userId, duration, attendees, workingHours, bufferTime, limit } = req.body;

    if (!userId || !duration) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, duration'
      });
    }

    const suggestions = await calendarService.suggestSmartScheduling({
      userId,
      duration,
      attendees,
      workingHours,
      bufferTime,
      limit
    });

    res.json({
      success: true,
      suggestions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get smart scheduling suggestions'
    });
  }
});

/**
 * POST /api/calendar/ai/parse-event
 * Parse natural language to create event
 */
router.post('/ai/parse-event', (req: Request, res: Response) => {
  try {
    const { text } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: text'
      });
    }

    const event = calendarService.parseNaturalLanguageEvent(text);

    res.json({
      success: true,
      event
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to parse natural language event'
    });
  }
});

/**
 * GET /api/calendar/ai/analytics/:userId
 * Get meeting analytics
 */
router.get('/ai/analytics/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { startDate, endDate, hourlyRate } = req.query;

    const analytics = await calendarService.getMeetingAnalytics({
      userId,
      startDate: startDate as string,
      endDate: endDate as string,
      hourlyRate: hourlyRate ? parseFloat(hourlyRate as string) : undefined
    });

    res.json({
      success: true,
      analytics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get meeting analytics'
    });
  }
});

/**
 * GET /api/calendar/ai/insights/:userId
 * Get calendar insights and recommendations
 */
router.get('/ai/insights/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const insights = await calendarService.getCalendarInsights(userId);

    res.json({
      success: true,
      insights
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get calendar insights'
    });
  }
});

/**
 * POST /api/calendar/ai/timezone-suggestions
 * Suggest best meeting time across multiple timezones
 */
router.post('/ai/timezone-suggestions', (req: Request, res: Response) => {
  try {
    const { attendees, proposedTime } = req.body;

    if (!attendees || !proposedTime) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: attendees, proposedTime'
      });
    }

    const suggestions = calendarService.suggestTimeZones(attendees, proposedTime);

    res.json({
      success: true,
      suggestions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get timezone suggestions'
    });
  }
});

/**
 * GET /api/calendar/ai/meeting-prep/:userId
 * Get meeting prep suggestions
 */
router.get('/ai/meeting-prep/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { lookaheadHours } = req.query;

    const suggestions = await calendarService.getMeetingPrepSuggestions(
      userId,
      lookaheadHours ? parseInt(lookaheadHours as string) : undefined
    );

    res.json({
      success: true,
      suggestions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get meeting prep suggestions'
    });
  }
});

/**
 * GET /api/calendar/ai/focus-time/:userId
 * Get AI-suggested focus time blocks
 */
router.get('/ai/focus-time/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { hoursPerWeek } = req.query;

    const focusBlocks = await calendarService.suggestFocusTimeBlocks(
      userId,
      hoursPerWeek ? parseInt(hoursPerWeek as string) : undefined
    );

    res.json({
      success: true,
      focusBlocks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get focus time suggestions'
    });
  }
});

/**
 * GET /api/calendar/ai/conflicts/:userId
 * Detect conflicts and get resolution suggestions
 */
router.get('/ai/conflicts/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const conflicts = await calendarService.detectConflictsAndSuggestResolutions(userId);

    res.json({
      success: true,
      count: conflicts.length,
      conflicts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to detect conflicts'
    });
  }
});

// ============================================================================
// UTILITY ENDPOINTS
// ============================================================================

/**
 * POST /api/calendar/clear-cache
 * Clear calendar cache
 */
router.post('/clear-cache', (req: Request, res: Response) => {
  try {
    calendarService.clearCache();
    res.json({
      success: true,
      message: 'Calendar cache cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clear cache'
    });
  }
});

/**
 * GET /api/calendar/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Calendar module operational with AI features',
    timestamp: new Date().toISOString(),
    services: {
      calendars: 'available',
      events: 'available',
      availability: 'available',
      statistics: 'available',
      aiSmartScheduling: 'available',
      aiNaturalLanguage: 'available',
      aiAnalytics: 'available',
      aiInsights: 'available',
      aiConflictDetection: 'available'
    }
  });
});

export default router;
