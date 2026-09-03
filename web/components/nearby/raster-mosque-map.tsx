'use client';

/* OpenStreetMap raster tiles are rendered directly so the map works without WebGL. */
/* eslint-disable @next/next/no-img-element */

import {
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  useMemo,
  useRef,
  useState,
} from 'react';

type Coordinates = { latitude: number; longitude: number };

export type MosqueMapPoint = Coordinates & {
  publicId: string;
  name: string;
  source?: 'SAAD' | 'OPENSTREETMAP';
};

type Props = {
  center: Coordinates;
  mosques: MosqueMapPoint[];
  selectedId?: string;
  onSelect: (publicId: string) => void;
};

type WorldPoint = { x: number; y: number };
type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  center: WorldPoint;
};

const TILE_SIZE = 256;
const GRID_RADIUS = 2;
const MIN_ZOOM = 11;
const MAX_ZOOM = 18;
const INITIAL_ZOOM = 14;
const MAX_LATITUDE = 85.051129;

function clampLatitude(latitude: number) {
  return Math.max(-MAX_LATITUDE, Math.min(MAX_LATITUDE, latitude));
}

function project(coordinates: Coordinates, zoom: number): WorldPoint {
  const scale = 2 ** zoom * TILE_SIZE;
  const latitude = clampLatitude(coordinates.latitude);
  const sinLatitude = Math.sin((latitude * Math.PI) / 180);

  return {
    x: ((coordinates.longitude + 180) / 360) * scale,
    y:
      (0.5 -
        Math.log((1 + sinLatitude) / (1 - sinLatitude)) /
          (4 * Math.PI)) *
      scale,
  };
}

function unproject(point: WorldPoint, zoom: number): Coordinates {
  const scale = 2 ** zoom * TILE_SIZE;
  const safeY = Math.max(0, Math.min(scale - 1, point.y));
  const mercatorLatitude = Math.PI * (1 - (2 * safeY) / scale);

  const worldLongitude = ((point.x / scale) * 360) % 360;
  const wrappedLongitude = (worldLongitude + 360) % 360;

  return {
    latitude: (Math.atan(Math.sinh(mercatorLatitude)) * 180) / Math.PI,
    longitude: wrappedLongitude - 180,
  };
}

function nearestWorldX(pointX: number, centerX: number, zoom: number) {
  const worldWidth = 2 ** zoom * TILE_SIZE;
  let adjusted = pointX;
  if (adjusted - centerX > worldWidth / 2) adjusted -= worldWidth;
  if (centerX - adjusted > worldWidth / 2) adjusted += worldWidth;
  return adjusted;
}

export function RasterMosqueMap({
  center,
  mosques,
  selectedId,
  onSelect,
}: Props) {
  const [zoom, setZoom] = useState(INITIAL_ZOOM);
  const [viewCenter, setViewCenter] = useState(center);
  const [tileError, setTileError] = useState(false);
  const dragRef = useRef<DragState | null>(null);

  const map = useMemo(() => {
    const centerWorld = project(viewCenter, zoom);
    const centerTileX = Math.floor(centerWorld.x / TILE_SIZE);
    const centerTileY = Math.floor(centerWorld.y / TILE_SIZE);
    const tileCount = 2 ** zoom;
    const tiles: Array<{
      key: string;
      url: string;
      left: number;
      top: number;
    }> = [];

    for (let offsetY = -GRID_RADIUS; offsetY <= GRID_RADIUS; offsetY += 1) {
      for (let offsetX = -GRID_RADIUS; offsetX <= GRID_RADIUS; offsetX += 1) {
        const tileX = centerTileX + offsetX;
        const tileY = centerTileY + offsetY;
        if (tileY < 0 || tileY >= tileCount) continue;
        const wrappedX = ((tileX % tileCount) + tileCount) % tileCount;
        tiles.push({
          key: `${zoom}:${tileX}:${tileY}`,
          url: `https://tile.openstreetmap.org/${zoom}/${wrappedX}/${tileY}.png`,
          left: tileX * TILE_SIZE - centerWorld.x,
          top: tileY * TILE_SIZE - centerWorld.y,
        });
      }
    }

    const markers = mosques.map((mosque) => {
      const projected = project(mosque, zoom);
      const pointX = nearestWorldX(projected.x, centerWorld.x, zoom);
      return {
        ...mosque,
        left: pointX - centerWorld.x,
        top: projected.y - centerWorld.y,
      };
    });

    return { tiles, markers };
  }, [mosques, viewCenter, zoom]);

  function startDragging(event: ReactPointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest('button, a')) return;
    const centerWorld = project(viewCenter, zoom);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      center: centerWorld,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function drag(event: ReactPointerEvent<HTMLDivElement>) {
    const active = dragRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    setViewCenter(
      unproject(
        {
          x: active.center.x - (event.clientX - active.startX),
          y: active.center.y - (event.clientY - active.startY),
        },
        zoom,
      ),
    );
  }

  function stopDragging(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function changeZoom(nextZoom: number) {
    setZoom(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom)));
    setTileError(false);
  }

  function resetView() {
    setViewCenter(center);
    setZoom(INITIAL_ZOOM);
    setTileError(false);
  }

  return (
    <div
      aria-label="خريطة المساجد التفاعلية"
      className="nearby-raster-map"
      onPointerCancel={stopDragging}
      onPointerDown={startDragging}
      onPointerMove={drag}
      onPointerUp={stopDragging}
      role="region"
    >
      <div aria-hidden="true" className="nearby-map-tiles">
        {map.tiles.map((tile) => (
          <img
            alt=""
            className="nearby-map-tile"
            draggable={false}
            key={tile.key}
            onError={() => setTileError(true)}
            src={tile.url}
            style={
              {
                '--tile-left': `${tile.left}px`,
                '--tile-top': `${tile.top}px`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {map.markers.map((mosque) => (
        <button
          aria-label={`عرض ${mosque.name} على الخريطة`}
          className={`nearby-map-marker${mosque.source === 'OPENSTREETMAP' ? ' is-directory' : ' is-saad'}${mosque.publicId === selectedId ? ' is-selected' : ''}`}
          key={mosque.publicId}
          onClick={() => onSelect(mosque.publicId)}
          style={
            {
              '--marker-left': `${mosque.left}px`,
              '--marker-top': `${mosque.top}px`,
            } as CSSProperties
          }
          title={mosque.name}
          type="button"
        >
          <span aria-hidden="true" className="nearby-map-marker__pin">⌖</span>
          {mosque.publicId === selectedId ? (
            <span className="nearby-map-marker__label">{mosque.name}</span>
          ) : null}
        </button>
      ))}

      {!mosques.length ? (
        <>
          <span aria-hidden="true" className="nearby-map-center-mark">⌖</span>
          <p className="nearby-map-empty-hint">
            لا توجد علامات ضمن النطاق الحالي. الخريطة تعمل ويمكنك البحث أو إضافة مسجد.
          </p>
        </>
      ) : null}

      <div aria-label="أدوات الخريطة" className="nearby-map-controls">
        <button
          aria-label="تكبير الخريطة"
          disabled={zoom >= MAX_ZOOM}
          onClick={() => changeZoom(zoom + 1)}
          type="button"
        >
          +
        </button>
        <button
          aria-label="تصغير الخريطة"
          disabled={zoom <= MIN_ZOOM}
          onClick={() => changeZoom(zoom - 1)}
          type="button"
        >
          −
        </button>
        <button aria-label="إعادة تمركز الخريطة" onClick={resetView} type="button">
          ◎
        </button>
      </div>

      <span aria-hidden="true" className="nearby-map-drag-hint">
        اسحب الخريطة
      </span>

      {tileError ? (
        <p className="nearby-map-tile-error" role="status">
          تعذر تحميل جزء من الخريطة. تحقق من الاتصال أو افتح الخريطة الكاملة.
        </p>
      ) : null}
    </div>
  );
}
