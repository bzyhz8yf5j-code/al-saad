import { Injectable, Logger } from '@nestjs/common';

type OverpassElement = {
  id?: number;
  type?: 'node' | 'way' | 'relation';
  lat?: number;
  lon?: number;
  center?: { lat?: number; lon?: number };
  tags?: Record<string, string>;
};

export type DirectoryMosque = {
  publicId: string;
  source: 'OPENSTREETMAP';
  sourceRef: string;
  sourceLabel: string;
  managedBySaad: boolean;
  name: string;
  address: string | null;
  city: string | null;
  countryCode: string;
  latitude: number;
  longitude: number;
  notes: string | null;
  ownedByViewer: boolean;
  confirmedByViewer: boolean;
  confirmationCount: number;
  communityVerified: boolean;
  distanceKm: number;
  createdAt: Date | null;
  updatedAt: Date | null;
};

type CacheEntry = {
  expiresAt: number;
  items: DirectoryMosque[];
};

@Injectable()
export class OsmMosqueDirectoryService {
  private readonly logger = new Logger(OsmMosqueDirectoryService.name);
  private readonly cache = new Map<string, CacheEntry>();
  private readonly inFlight = new Map<string, Promise<DirectoryMosque[]>>();

  async discover(
    latitude: number,
    longitude: number,
    radiusKm: number,
    limit: number,
  ): Promise<{ items: DirectoryMosque[]; unavailable: boolean }> {
    // Round the device-origin search to roughly a one-kilometre cell before it
    // leaves Al-Saad. The exact coordinate is used only in memory to sort the
    // returned mosques and is never sent to the public directory provider.
    const queryLatitude = Math.round(latitude * 100) / 100;
    const queryLongitude = Math.round(longitude * 100) / 100;
    const cacheKey = [
      queryLatitude.toFixed(2),
      queryLongitude.toFixed(2),
      radiusKm.toFixed(1),
      limit,
    ].join(':');
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return {
        items: this.recenter(cached.items, latitude, longitude, radiusKm, limit),
        unavailable: false,
      };
    }

    const active = this.inFlight.get(cacheKey);
    if (active) {
      try {
        return {
          items: this.recenter(await active, latitude, longitude, radiusKm, limit),
          unavailable: false,
        };
      } catch {
        return { items: [], unavailable: true };
      }
    }

    const request = this.fetchDirectory(
      queryLatitude,
      queryLongitude,
      radiusKm + 1.6,
      limit,
    );
    this.inFlight.set(cacheKey, request);
    try {
      const items = await request;
      this.remember(cacheKey, items);
      return {
        items: this.recenter(items, latitude, longitude, radiusKm, limit),
        unavailable: false,
      };
    } catch (error) {
      this.logger.warn(
        `OpenStreetMap mosque directory unavailable: ${
          error instanceof Error ? error.message : 'unknown error'
        }`,
      );
      return { items: [], unavailable: true };
    } finally {
      this.inFlight.delete(cacheKey);
    }
  }

  private async fetchDirectory(
    latitude: number,
    longitude: number,
    radiusKm: number,
    limit: number,
  ) {
    const radiusMetres = Math.round(radiusKm * 1000);
    const query = `[out:json][timeout:12];
(
  node["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMetres},${latitude},${longitude});
  way["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMetres},${latitude},${longitude});
  relation["amenity"="place_of_worship"]["religion"="muslim"](around:${radiusMetres},${latitude},${longitude});
  node["building"="mosque"](around:${radiusMetres},${latitude},${longitude});
  way["building"="mosque"](around:${radiusMetres},${latitude},${longitude});
  relation["building"="mosque"](around:${radiusMetres},${latitude},${longitude});
);
out center tags;`;

    let lastError: unknown;
    for (const endpoint of this.endpoints()) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12_000);
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            accept: 'application/json',
            'content-type': 'application/x-www-form-urlencoded;charset=UTF-8',
            'user-agent': 'AlSaadPlatform/1.0 (https://alsaad.app)',
          },
          body: new URLSearchParams({ data: query }).toString(),
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const payload = (await response.json()) as { elements?: OverpassElement[] };
        return this.toDirectory(
          payload.elements ?? [],
          latitude,
          longitude,
          limit,
        );
      } catch (error) {
        lastError = error;
      } finally {
        clearTimeout(timeout);
      }
    }
    throw lastError instanceof Error ? lastError : new Error('No endpoint responded');
  }

  private toDirectory(
    elements: OverpassElement[],
    latitude: number,
    longitude: number,
    limit: number,
  ) {
    const candidates = elements
      .map((element): DirectoryMosque | null => {
        if (!element.id || !element.type) return null;
        const itemLatitude = element.lat ?? element.center?.lat;
        const itemLongitude = element.lon ?? element.center?.lon;
        if (!Number.isFinite(itemLatitude) || !Number.isFinite(itemLongitude)) {
          return null;
        }
        const tags = element.tags ?? {};
        const sourceRef = `${element.type}:${element.id}`;
        const street = this.clean(tags['addr:street']);
        const houseNumber = this.clean(tags['addr:housenumber']);
        const address = [street, houseNumber].filter(Boolean).join(' ') || null;
        const name =
          this.clean(tags['name:ar']) ??
          this.clean(tags.name) ??
          this.clean(tags['official_name:ar']) ??
          this.clean(tags.official_name) ??
          'مسجد';
        const countryCode = this.clean(tags['addr:country'])?.toUpperCase();
        return {
          publicId: `osm_${element.type}_${element.id}`,
          source: 'OPENSTREETMAP',
          sourceRef,
          sourceLabel: 'OpenStreetMap',
          managedBySaad: false,
          name,
          address,
          city:
            this.clean(tags['addr:city']) ??
            this.clean(tags['addr:suburb']) ??
            null,
          countryCode: countryCode?.length === 2 ? countryCode : 'IQ',
          latitude: itemLatitude as number,
          longitude: itemLongitude as number,
          notes: null,
          ownedByViewer: false,
          confirmedByViewer: false,
          confirmationCount: 0,
          communityVerified: false,
          distanceKm: this.distanceKm(
            latitude,
            longitude,
            itemLatitude as number,
            itemLongitude as number,
          ),
          createdAt: null,
          updatedAt: null,
        };
      })
      .filter((item): item is DirectoryMosque => item !== null)
      .sort((a, b) => a.distanceKm - b.distanceKm);

    const unique: DirectoryMosque[] = [];
    for (const candidate of candidates) {
      const normalizedName = this.normalizedName(candidate.name);
      const duplicate = unique.some(
        (item) =>
          this.distanceKm(
            item.latitude,
            item.longitude,
            candidate.latitude,
            candidate.longitude,
          ) < 0.025 && this.normalizedName(item.name) === normalizedName,
      );
      if (!duplicate) unique.push(candidate);
      if (unique.length >= limit) break;
    }
    return unique;
  }

  private endpoints() {
    const configured = process.env.OSM_OVERPASS_URL?.trim();
    const values = [
      configured,
      'https://overpass-api.de/api/interpreter',
      'https://overpass.kumi.systems/api/interpreter',
    ].filter((value): value is string => Boolean(value));
    return [...new Set(values)].filter((value) => {
      try {
        return new URL(value).protocol === 'https:';
      } catch {
        return false;
      }
    });
  }

  private remember(key: string, items: DirectoryMosque[]) {
    if (this.cache.size >= 80) {
      const first = this.cache.keys().next().value as string | undefined;
      if (first) this.cache.delete(first);
    }
    this.cache.set(key, {
      expiresAt: Date.now() + 20 * 60_000,
      items,
    });
  }

  private recenter(
    items: DirectoryMosque[],
    latitude: number,
    longitude: number,
    radiusKm: number,
    limit: number,
  ) {
    return items
      .map((item) => ({
        ...item,
        distanceKm: this.distanceKm(
          latitude,
          longitude,
          item.latitude,
          item.longitude,
        ),
      }))
      .filter((item) => item.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, limit);
  }

  private clean(value?: string) {
    const cleaned = value?.trim().replace(/\s+/g, ' ');
    return cleaned ? cleaned.slice(0, 255) : null;
  }

  private normalizedName(value: string) {
    return value
      .normalize('NFKD')
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[إأآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/[^\p{L}\p{N}]+/gu, '')
      .toLocaleLowerCase('ar');
  }

  private distanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
    const radians = (value: number) => (value * Math.PI) / 180;
    const dLat = radians(lat2 - lat1);
    const dLon = radians(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(radians(lat1)) *
        Math.cos(radians(lat2)) *
        Math.sin(dLon / 2) ** 2;
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
}
