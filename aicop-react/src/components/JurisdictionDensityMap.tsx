'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface DashboardMapZone {
  policeStationId: number;
  name: string;
  code?: string;
  address?: string | null;
  circleName?: string;
  subDivisionName?: string;
  divisionName?: string;
  districtName?: string;
  latitude: number | null;
  longitude: number | null;
  count: number;
  level: 'High' | 'Medium' | 'Low';
}

export interface DashboardMapIncident {
  id: number;
  incidentCode: string;
  title: string;
  priority: string;
  status: string;
  incidentDate: string;
  exactLocation: string;
  categoryName: string;
  policeStationId: number;
  policeStationName: string;
  latitude: number;
  longitude: number;
  isApproximate?: boolean;
}

interface JurisdictionDensityMapProps {
  zones: DashboardMapZone[];
  incidents: DashboardMapIncident[];
  loading?: boolean;
  onSelectStation: (policeStationId: number) => void;
  onHoverText?: (text: string) => void;
}

const DEFAULT_CENTER: [number, number] = [17.425, 78.445];
const DEFAULT_ZOOM = 11;

const LEVEL_COLORS: Record<'High' | 'Medium' | 'Low', string> = {
  High: '#F43F5E',
  Medium: '#F59E0B',
  Low: '#10B981',
};

const PRIORITY_COLORS: Record<string, string> = {
  Critical: '#BE123C',
  High: '#F43F5E',
  Medium: '#F59E0B',
  Low: '#3B82F6',
};

function hasValidCoords(lat: number | null | undefined, lng: number | null | undefined): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
  );
}

function buildZonePopupElement(
  zone: DashboardMapZone,
  onSelectStation: (policeStationId: number) => void
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'aicop-map-popup';

  const title = document.createElement('div');
  title.className = 'aicop-map-popup-title';
  title.textContent = zone.name;
  wrap.appendChild(title);

  const sub = [zone.divisionName, zone.subDivisionName, zone.circleName].filter(Boolean).join(' • ');
  if (sub) {
    const subEl = document.createElement('div');
    subEl.className = 'aicop-map-popup-sub';
    subEl.textContent = sub;
    wrap.appendChild(subEl);
  }

  const stat = document.createElement('div');
  stat.className = 'aicop-map-popup-stat';
  stat.textContent = `${zone.count} incident${zone.count === 1 ? '' : 's'} • ${zone.level} density`;
  wrap.appendChild(stat);

  if (zone.address) {
    const addr = document.createElement('div');
    addr.className = 'aicop-map-popup-meta';
    addr.textContent = zone.address;
    wrap.appendChild(addr);
  }

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'aicop-map-popup-btn';
  btn.textContent = 'View Station Incidents →';
  btn.addEventListener('click', () => onSelectStation(zone.policeStationId));
  wrap.appendChild(btn);

  return wrap;
}

function buildIncidentPopupElement(
  inc: DashboardMapIncident,
  onSelectStation: (policeStationId: number) => void
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.className = 'aicop-map-popup';

  const badgeRow = document.createElement('div');
  badgeRow.className = 'aicop-map-popup-code';
  badgeRow.textContent = `${inc.incidentCode} • ${inc.priority} • ${inc.status}`;
  wrap.appendChild(badgeRow);

  const title = document.createElement('div');
  title.className = 'aicop-map-popup-title';
  title.textContent = inc.title;
  wrap.appendChild(title);

  const cat = document.createElement('div');
  cat.className = 'aicop-map-popup-sub';
  cat.textContent = `${inc.categoryName} • ${inc.policeStationName}`;
  wrap.appendChild(cat);

  const loc = document.createElement('div');
  loc.className = 'aicop-map-popup-meta';
  loc.textContent = inc.isApproximate
    ? `${inc.exactLocation} (approx. station center)`
    : inc.exactLocation;
  wrap.appendChild(loc);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'aicop-map-popup-btn';
  btn.textContent = 'Open Station Incidents →';
  btn.addEventListener('click', () => onSelectStation(inc.policeStationId));
  wrap.appendChild(btn);

  return wrap;
}

export default function JurisdictionDensityMap({
  zones,
  incidents,
  loading = false,
  onSelectStation,
  onHoverText,
}: JurisdictionDensityMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const zonesLayerRef = useRef<L.LayerGroup | null>(null);
  const incidentsLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectStationRef = useRef(onSelectStation);
  const onHoverTextRef = useRef(onHoverText);

  onSelectStationRef.current = onSelectStation;
  onHoverTextRef.current = onHoverText;

  const [showZones, setShowZones] = useState(true);
  const [showIncidents, setShowIncidents] = useState(true);

  const geoZones = useMemo(
    () => zones.filter((z) => hasValidCoords(z.latitude, z.longitude)),
    [zones]
  );

  const geoIncidents = useMemo(
    () => incidents.filter((i) => hasValidCoords(i.latitude, i.longitude)),
    [incidents]
  );

  const fitBoundsToData = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    const points: Array<[number, number]> = [];
    if (showZones) {
      geoZones.forEach((z) => {
        if (z.latitude !== null && z.longitude !== null) {
          points.push([z.latitude, z.longitude]);
        }
      });
    }
    if (showIncidents) {
      geoIncidents.forEach((inc) => {
        points.push([inc.latitude, inc.longitude]);
      });
    }

    if (points.length === 0) {
      map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
      return;
    }

    if (points.length === 1) {
      map.setView(points[0], 13);
      return;
    }

    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 14 });
  }, [geoZones, geoIncidents, showZones, showIncidents]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const zonesLayer = L.layerGroup().addTo(map);
    const incidentsLayer = L.layerGroup().addTo(map);

    mapRef.current = map;
    zonesLayerRef.current = zonesLayer;
    incidentsLayerRef.current = incidentsLayer;

    return () => {
      map.remove();
      mapRef.current = null;
      zonesLayerRef.current = null;
      incidentsLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const zonesLayer = zonesLayerRef.current;
    const incidentsLayer = incidentsLayerRef.current;
    if (!zonesLayer || !incidentsLayer) return;

    zonesLayer.clearLayers();
    incidentsLayer.clearLayers();

    if (showZones) {
      geoZones.forEach((zone) => {
        if (zone.latitude === null || zone.longitude === null) return;
        const color = LEVEL_COLORS[zone.level] || LEVEL_COLORS.Low;
        const radiusMeters = 550 + Math.min(zone.count, 25) * 160;

        const densityCircle = L.circle([zone.latitude, zone.longitude], {
          radius: radiusMeters,
          color,
          fillColor: color,
          fillOpacity: zone.count > 0 ? 0.24 : 0.12,
          weight: 2,
        });

        densityCircle.on('mouseover', () => {
          onHoverTextRef.current?.(
            `${zone.name} — ${zone.count} incident${zone.count === 1 ? '' : 's'} (${zone.level} density). Click marker to inspect or open incidents.`
          );
        });
        densityCircle.bindPopup(() =>
          buildZonePopupElement(zone, (id) => onSelectStationRef.current(id))
        );
        densityCircle.addTo(zonesLayer);

        const badgeIcon = L.divIcon({
          className: 'aicop-map-station-icon-wrap',
          html: `<div class="aicop-map-station-pill level-${zone.level.toLowerCase()}">${zone.count}</div>`,
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        });

        const stationMarker = L.marker([zone.latitude, zone.longitude], { icon: badgeIcon });
        stationMarker.bindTooltip(`${zone.name}: ${zone.count} (${zone.level})`, {
          direction: 'top',
          offset: [0, -12],
        });
        stationMarker.on('mouseover', () => {
          onHoverTextRef.current?.(
            `${zone.name} — ${zone.count} incident${zone.count === 1 ? '' : 's'} (${zone.level} density). Click to inspect.`
          );
        });
        stationMarker.bindPopup(() =>
          buildZonePopupElement(zone, (id) => onSelectStationRef.current(id))
        );
        stationMarker.addTo(zonesLayer);
      });
    }

    if (showIncidents) {
      geoIncidents.forEach((inc) => {
        const pinColor = PRIORITY_COLORS[inc.priority] || '#4F7DF3';
        const marker = L.circleMarker([inc.latitude, inc.longitude], {
          radius: 7,
          color: '#FFFFFF',
          weight: 2,
          fillColor: pinColor,
          fillOpacity: 0.95,
        });

        marker.bindTooltip(`${inc.incidentCode} (${inc.priority}) — ${inc.title}`, {
          direction: 'top',
          offset: [0, -6],
        });
        marker.on('mouseover', () => {
          onHoverTextRef.current?.(
            `${inc.incidentCode}: ${inc.title} • ${inc.policeStationName} (${inc.status})`
          );
        });
        marker.bindPopup(() =>
          buildIncidentPopupElement(inc, (id) => onSelectStationRef.current(id))
        );
        marker.addTo(incidentsLayer);
      });
    }

    fitBoundsToData();
  }, [geoZones, geoIncidents, showZones, showIncidents, fitBoundsToData]);

  return (
    <div className="aicop-dash-realmap-wrap">
      <div className="aicop-dash-realmap-toolbar">
        <div className="aicop-dash-realmap-toggles">
          <button
            type="button"
            className={`aicop-dash-map-toggle ${showZones ? 'active' : ''}`}
            onClick={() => setShowZones((prev) => !prev)}
          >
            Jurisdiction Zones ({geoZones.length})
          </button>
          <button
            type="button"
            className={`aicop-dash-map-toggle ${showIncidents ? 'active' : ''}`}
            onClick={() => setShowIncidents((prev) => !prev)}
          >
            Incident Pins ({geoIncidents.length})
          </button>
        </div>
        <button type="button" className="aicop-dash-map-fit-btn" onClick={fitBoundsToData}>
          Fit View
        </button>
      </div>

      <div className="aicop-dash-realmap-stage">
        <div ref={containerRef} className="aicop-dash-leaflet-canvas" aria-label="Incident density real map" />
        {loading && <div className="aicop-dash-realmap-loading">Updating map...</div>}
      </div>
    </div>
  );
}
