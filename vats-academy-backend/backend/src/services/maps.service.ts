// ============================================================
//  src/services/maps.service.ts
//  Google Maps Platform Service.
//  Provides secure Maps URL generation, embed viewers,
//  coordinate validations, direction routing links, and
//  static snapshot generators for regional campuses.
// ============================================================

import { env } from '../config/env';

export interface BranchCoordinates {
  latitude: number;
  longitude: number;
}

export interface MapLinks {
  embedUrl: string;
  directionsUrl: string;
  externalSearchUrl: string;
  staticMapUrl?: string;
}

class MapsService {
  /**
   * Validate geographical latitude & longitude.
   */
  public isValidCoordinates(lat: number, lng: number): boolean {
    return (
      typeof lat === 'number' &&
      !isNaN(lat) &&
      lat >= -90 &&
      lat <= 90 &&
      typeof lng === 'number' &&
      !isNaN(lng) &&
      lng >= -180 &&
      lng <= 180
    );
  }

  /**
   * Generates interactive embed and direction URLs for a branch location.
   */
  public getBranchMapLinks(params: {
    name: string;
    latitude?: number | null;
    longitude?: number | null;
    address?: string | null;
    city?: string | null;
  }): MapLinks {
    const lat = params.latitude ?? env.GOOGLE_MAPS_DEFAULT_LAT;
    const lng = params.longitude ?? env.GOOGLE_MAPS_DEFAULT_LNG;
    const hasCoordinates = this.isValidCoordinates(lat, lng);

    const queryLocation = hasCoordinates
      ? `${lat},${lng}`
      : encodeURIComponent(`${params.name}, ${params.address || ''}, ${params.city || 'India'}`.trim());

    // 1. Google Maps Embed URL
    let embedUrl: string;
    if (env.GOOGLE_MAPS_API_KEY && env.GOOGLE_MAPS_API_KEY !== 'your_google_maps_api_key') {
      embedUrl = `https://www.google.com/maps/embed/v1/place?key=${env.GOOGLE_MAPS_API_KEY}&q=${queryLocation}&zoom=15`;
    } else {
      // Standard Google Maps iFrame embed fallback (works out of the box without billing setup)
      embedUrl = `https://maps.google.com/maps?q=${queryLocation}&hl=en&z=15&output=embed`;
    }

    // 2. Turn-by-Turn Directions URL
    const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${queryLocation}`;

    // 3. Search / Place URL
    const externalSearchUrl = `https://www.google.com/maps/search/?api=1&query=${queryLocation}`;

    // 4. Static Map snapshot (if API key available)
    let staticMapUrl: string | undefined;
    if (env.GOOGLE_MAPS_API_KEY && env.GOOGLE_MAPS_API_KEY !== 'your_google_maps_api_key' && hasCoordinates) {
      staticMapUrl = `https://maps.googleapis.com/maps/api/staticmap?center=${lat},${lng}&zoom=15&size=600x320&maptype=roadmap&markers=color:navy%7Clabel:V%7C${lat},${lng}&key=${env.GOOGLE_MAPS_API_KEY}`;
    }

    return {
      embedUrl,
      directionsUrl,
      externalSearchUrl,
      staticMapUrl,
    };
  }

  /**
   * Standard default coordinates for Vats Academy Regional Campuses.
   */
  public getDefaultCampusCoordinates(code: string): BranchCoordinates {
    const uppercaseCode = code.toUpperCase();
    if (uppercaseCode.includes('HQ') || uppercaseCode.includes('DELHI')) {
      return { latitude: 28.6139, longitude: 77.2090 }; // New Delhi Connaught Place / Central
    }
    if (uppercaseCode.includes('NORTH') || uppercaseCode.includes('ROHINI')) {
      return { latitude: 28.7041, longitude: 77.1025 }; // North Delhi / Rohini
    }
    if (uppercaseCode.includes('JAIPUR') || uppercaseCode.includes('RAJ')) {
      return { latitude: 26.9124, longitude: 75.7873 }; // Jaipur, Rajasthan
    }
    if (uppercaseCode.includes('MUMBAI') || uppercaseCode.includes('SEC-MUMBAI')) {
      return { latitude: 19.0760, longitude: 72.8777 }; // Mumbai, Maharashtra
    }
    return {
      latitude: env.GOOGLE_MAPS_DEFAULT_LAT,
      longitude: env.GOOGLE_MAPS_DEFAULT_LNG,
    };
  }
}

export const mapsService = new MapsService();
