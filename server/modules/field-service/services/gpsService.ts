// Field Service Module - GPS Service
// Google Maps integration, geocoding, route optimization, and distance calculations

import type {
  GPSCoordinates,
  GeocodeResult,
  RouteOptimizationRequest,
  OptimizedRoute,
  ServiceResponse,
} from '../types';
import { VALIDATION, DEFAULTS, ERROR_MESSAGES } from '../constants';

// Google Maps configuration
const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;
const GOOGLE_MAPS_AVAILABLE = Boolean(GOOGLE_MAPS_API_KEY);

// Initialize Google Maps client if available
let googleMapsClient: any = null;
if (GOOGLE_MAPS_AVAILABLE) {
  try {
    const { Client } = require('@googlemaps/google-maps-services-js');
    googleMapsClient = new Client({});
    console.log('✅ Google Maps initialized for Field Service');
  } catch (error: any) {
    console.warn(
      '⚠️  Google Maps package not installed. Install with: npm install @googlemaps/google-maps-services-js'
    );
  }
}

// ============================================================================
// GPS SERVICE CLASS
// ============================================================================

class GPSService {
  /**
   * Geocode an address to coordinates
   */
  async geocodeAddress(address: string): Promise<ServiceResponse<GeocodeResult>> {
    try {
      if (!this.validateAddress(address)) {
        return { success: false, error: 'Invalid address format' };
      }

      if (!googleMapsClient || !GOOGLE_MAPS_API_KEY) {
        return this.getFallbackGeocode(address);
      }

      const response = await googleMapsClient.geocode({
        params: {
          address,
          key: GOOGLE_MAPS_API_KEY,
        },
      });

      if (response.data.results.length === 0) {
        return { success: false, error: 'Address not found' };
      }

      const result = response.data.results[0];
      const location = result.geometry.location;

      return {
        success: true,
        data: {
          address,
          latitude: location.lat,
          longitude: location.lng,
          formattedAddress: result.formatted_address,
        },
      };
    } catch (error: any) {
      console.error('Error geocoding address:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Reverse geocode coordinates to address
   */
  async reverseGeocode(latitude: number, longitude: number): Promise<ServiceResponse<GeocodeResult>> {
    try {
      if (!this.validateCoordinates({ latitude, longitude })) {
        return { success: false, error: ERROR_MESSAGES.INVALID_COORDINATES };
      }

      if (!googleMapsClient || !GOOGLE_MAPS_API_KEY) {
        return {
          success: false,
          error: 'Google Maps is not configured',
        };
      }

      const response = await googleMapsClient.reverseGeocode({
        params: {
          latlng: { lat: latitude, lng: longitude },
          key: GOOGLE_MAPS_API_KEY,
        },
      });

      if (response.data.results.length === 0) {
        return { success: false, error: 'Location not found' };
      }

      const result = response.data.results[0];

      return {
        success: true,
        data: {
          address: result.formatted_address,
          latitude,
          longitude,
          formattedAddress: result.formatted_address,
        },
      };
    } catch (error: any) {
      console.error('Error reverse geocoding:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Calculate distance between two points (in meters)
   */
  calculateDistance(point1: GPSCoordinates, point2: GPSCoordinates): number {
    const R = 6371000; // Earth's radius in meters
    const lat1 = this.degreesToRadians(point1.latitude);
    const lat2 = this.degreesToRadians(point2.latitude);
    const deltaLat = this.degreesToRadians(point2.latitude - point1.latitude);
    const deltaLng = this.degreesToRadians(point2.longitude - point1.longitude);

    const a =
      Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c;
  }

  /**
   * Calculate travel time between two points using Google Maps Distance Matrix
   */
  async calculateTravelTime(
    origin: GPSCoordinates,
    destination: GPSCoordinates
  ): Promise<
    ServiceResponse<{
      distanceMeters: number;
      durationSeconds: number;
      durationMinutes: number;
    }>
  > {
    try {
      if (!this.validateCoordinates(origin) || !this.validateCoordinates(destination)) {
        return { success: false, error: ERROR_MESSAGES.INVALID_COORDINATES };
      }

      if (!googleMapsClient || !GOOGLE_MAPS_API_KEY) {
        // Fallback: Use straight-line distance and average speed
        const distanceMeters = this.calculateDistance(origin, destination);
        const averageSpeedMps = 15; // ~33 mph average speed in city
        const durationSeconds = Math.round(distanceMeters / averageSpeedMps);

        return {
          success: true,
          data: {
            distanceMeters,
            durationSeconds,
            durationMinutes: Math.round(durationSeconds / 60),
          },
        };
      }

      const response = await googleMapsClient.distancematrix({
        params: {
          origins: [`${origin.latitude},${origin.longitude}`],
          destinations: [`${destination.latitude},${destination.longitude}`],
          key: GOOGLE_MAPS_API_KEY,
        },
      });

      const element = response.data.rows[0]?.elements[0];

      if (!element || element.status !== 'OK') {
        return {
          success: false,
          error: 'Unable to calculate travel time',
        };
      }

      return {
        success: true,
        data: {
          distanceMeters: element.distance.value,
          durationSeconds: element.duration.value,
          durationMinutes: Math.round(element.duration.value / 60),
        },
      };
    } catch (error: any) {
      console.error('Error calculating travel time:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Optimize route for multiple stops (Traveling Salesman Problem approximation)
   */
  async optimizeRoute(request: RouteOptimizationRequest): Promise<ServiceResponse<OptimizedRoute>> {
    try {
      // Validate all coordinates
      if (!this.validateCoordinates(request.startLocation)) {
        return { success: false, error: 'Invalid start location coordinates' };
      }

      for (const stop of request.stops) {
        if (!this.validateCoordinates(stop.location)) {
          return { success: false, error: `Invalid coordinates for job ${stop.jobId}` };
        }
      }

      if (request.endLocation && !this.validateCoordinates(request.endLocation)) {
        return { success: false, error: 'Invalid end location coordinates' };
      }

      // For now, use simple nearest-neighbor algorithm
      // TODO: Integrate with Google Maps Directions API for true route optimization
      const optimizedStops = this.nearestNeighborOptimization(
        request.startLocation,
        request.stops,
        request.endLocation
      );

      // Calculate totals
      let totalDistanceMeters = 0;
      let totalDurationMinutes = 0;
      let currentLocation = request.startLocation;
      let currentTime = new Date();

      const stopDetails = [];

      for (const stop of optimizedStops) {
        const distance = this.calculateDistance(currentLocation, stop.location);
        const travelTimeMinutes = Math.round(distance / 250); // ~250m/min = 15 km/h

        totalDistanceMeters += distance;
        totalDurationMinutes += travelTimeMinutes + stop.durationMinutes;

        currentTime = new Date(currentTime.getTime() + travelTimeMinutes * 60000);
        const arrivalTime = currentTime.toISOString();

        currentTime = new Date(currentTime.getTime() + stop.durationMinutes * 60000);
        const departureTime = currentTime.toISOString();

        stopDetails.push({
          jobId: stop.jobId,
          arrivalTime,
          departureTime,
        });

        currentLocation = stop.location;
      }

      // Add return trip if end location specified
      if (request.endLocation) {
        const returnDistance = this.calculateDistance(currentLocation, request.endLocation);
        const returnTimeMinutes = Math.round(returnDistance / 250);
        totalDistanceMeters += returnDistance;
        totalDurationMinutes += returnTimeMinutes;
      }

      return {
        success: true,
        data: {
          totalDistanceMeters,
          totalDurationMinutes,
          stops: stopDetails,
        },
      };
    } catch (error: any) {
      console.error('Error optimizing route:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Nearest-neighbor route optimization algorithm
   */
  private nearestNeighborOptimization(
    start: GPSCoordinates,
    stops: Array<{ jobId: string; location: GPSCoordinates; durationMinutes: number }>,
    end?: GPSCoordinates
  ): Array<{ jobId: string; location: GPSCoordinates; durationMinutes: number }> {
    const unvisited = [...stops];
    const route: typeof stops = [];
    let currentLocation = start;

    while (unvisited.length > 0) {
      let nearestIndex = 0;
      let nearestDistance = Infinity;

      for (let i = 0; i < unvisited.length; i++) {
        const distance = this.calculateDistance(currentLocation, unvisited[i].location);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestIndex = i;
        }
      }

      const nearest = unvisited.splice(nearestIndex, 1)[0];
      route.push(nearest);
      currentLocation = nearest.location;
    }

    return route;
  }

  /**
   * Validate GPS coordinates
   */
  validateCoordinates(coords: GPSCoordinates): boolean {
    return (
      coords.latitude >= VALIDATION.LATITUDE_MIN &&
      coords.latitude <= VALIDATION.LATITUDE_MAX &&
      coords.longitude >= VALIDATION.LONGITUDE_MIN &&
      coords.longitude <= VALIDATION.LONGITUDE_MAX
    );
  }

  /**
   * Validate address string
   */
  private validateAddress(address: string): boolean {
    return address && address.length >= 5;
  }

  /**
   * Convert degrees to radians
   */
  private degreesToRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Fallback geocoding for when Google Maps is not available
   * Returns approximate Phoenix, AZ coordinates as placeholder
   */
  private getFallbackGeocode(address: string): ServiceResponse<GeocodeResult> {
    console.warn('Using fallback geocoding - Google Maps not configured');

    // Return Phoenix, AZ as default location
    return {
      success: true,
      data: {
        address,
        latitude: 33.4484,
        longitude: -112.074,
        formattedAddress: `${address} (approximate location - Google Maps not configured)`,
      },
      message: 'Google Maps not configured. Using approximate coordinates.',
    };
  }

  /**
   * Calculate estimated arrival time
   */
  async calculateETA(
    currentLocation: GPSCoordinates,
    destination: GPSCoordinates,
    currentTime?: Date
  ): Promise<
    ServiceResponse<{
      etaISO: string;
      etaMinutes: number;
    }>
  > {
    try {
      const travelTimeResult = await this.calculateTravelTime(currentLocation, destination);

      if (!travelTimeResult.success || !travelTimeResult.data) {
        return { success: false, error: travelTimeResult.error };
      }

      const now = currentTime || new Date();
      const etaMinutes = travelTimeResult.data.durationMinutes;
      const etaTime = new Date(now.getTime() + etaMinutes * 60000);

      return {
        success: true,
        data: {
          etaISO: etaTime.toISOString(),
          etaMinutes,
        },
      };
    } catch (error: any) {
      console.error('Error calculating ETA:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Check if Google Maps is available
   */
  isAvailable(): boolean {
    return GOOGLE_MAPS_AVAILABLE && googleMapsClient !== null;
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const gpsService = new GPSService();
export default gpsService;
