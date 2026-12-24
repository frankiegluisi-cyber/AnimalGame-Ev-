import React, { useEffect, useState } from 'react';
import {
  GOLD_HINT_FADE_START_MS,
  GOLD_HINT_TOTAL_MS,
} from '../game/update1Helpers';

export type GuideSegment =
  | 'feed'
  | 'bath_scrub'
  | 'bath_rinse'
  | 'tickle'
  | 'play_shapes'
  | 'play_toys'
  | 'play_cleanup'
  | 'play_dressup'
  | 'bed_toggle'
  | 'room_hotspot';

interface EnchantedGuideLineProps {
  segment: GuideSegment | null;
  cravedSnackId?: string | null;
  hotspotSelector?: string | null;
  onAutoFadeComplete: () => void;
}

interface GuideGeometry {
  pathD: string;
  startPoint?: { x: number; y: number };
  endPoint?: { x: number; y: number };
  spots?: Array<{ x: number; y: number }>;
  accentColor: string;
}

const GOLD_HINT_GLOW = '#FFD44A';
const GOLD_HINT_WARM = '#F5B83D';

function getCenter(selector: string): { x: number; y: number; rect: DOMRect } | null {
  if (typeof document === 'undefined') return null;
  const el = document.querySelector(selector);
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return null;
  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    rect,
  };
}

function computeGuideGeometry(
  segment: GuideSegment,
  cravedSnackId?: string | null,
  hotspotSelector?: string | null
): GuideGeometry | null {
  const pip = getCenter('[data-testid="pip-drop-zone"]');
  if (!pip) return null;

  const pipMouthX = pip.rect.left + pip.rect.width * 0.5;
  const pipMouthY = pip.rect.top + pip.rect.height * 0.5;
  const pipHeadY = pip.rect.top + pip.rect.height * 0.25;
  const pipBellyY = pip.rect.top + pip.rect.height * 0.64;

  if (segment === 'room_hotspot') {
    const target =
      (hotspotSelector ? getCenter(hotspotSelector) : null) ??
      getCenter('[data-testid="room-theme-landmark"]') ??
      getCenter('[data-room-hotspot="true"]');
    if (!target) return null;
    const startX = target.x < pipMouthX
      ? pip.rect.left + pip.rect.width * 0.16
      : pip.rect.right - pip.rect.width * 0.16;
    const startY = pipMouthY;
    const ctrlX = (startX + target.x) / 2;
    const ctrlY = Math.min(startY, target.y) - 52;
    return {
      pathD: `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${target.x} ${target.y}`,
      startPoint: { x: startX, y: startY },
      endPoint: { x: target.x, y: target.y },
      accentColor: GOLD_HINT_GLOW,
    };
  }

  if (segment === 'bed_toggle') {
    const bed = getCenter('[data-testid="room-bed-toggle"]');
    if (!bed) return null;
    const startX = pip.rect.right - pip.rect.width * 0.14;
    const startY = pipMouthY + 12;
    const ctrlX = (startX + bed.x) / 2;
    const ctrlY = Math.min(startY, bed.y) - 46;
    return {
      pathD: `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${bed.x} ${bed.y}`,
      startPoint: { x: startX, y: startY },
      endPoint: { x: bed.x, y: bed.y },
      accentColor: GOLD_HINT_GLOW,
    };
  }

  if (segment === 'feed') {
    const food =
      (cravedSnackId
        ? getCenter(`[data-testid="food-item-${cravedSnackId}"]`)
        : null) ??
      getCenter('[data-testid^="food-item-"]') ??
      getCenter('[data-testid="feed-tray"]');
    if (!food) return null;
    const start = { x: food.x, y: food.y - 14 };
    const ctrlX = (food.x + pipMouthX) / 2 - 42;
    const ctrlY = Math.min(food.y, pipMouthY) - 24;
    return {
      pathD: `M ${start.x} ${start.y} Q ${ctrlX} ${ctrlY} ${pipMouthX} ${pipMouthY}`,
      startPoint: start,
      endPoint: { x: pipMouthX, y: pipMouthY },
      accentColor: GOLD_HINT_GLOW,
    };
  }

  if (segment === 'bath_scrub') {
    const sponge = getCenter('[data-testid="bath-sponge"]');
    if (!sponge) return null;
    const start = { x: sponge.x, y: sponge.y - 14 };
    const leftCheekX = pip.rect.left + pip.rect.width * 0.36;
    const rightCheekX = pip.rect.left + pip.rect.width * 0.64;
    return {
      pathD: `M ${start.x} ${start.y} Q ${sponge.x - 40} ${pipBellyY + 35} ${leftCheekX} ${pipBellyY} C ${leftCheekX + 20} ${pipBellyY - 46}, ${rightCheekX - 18} ${pipBellyY + 38}, ${rightCheekX} ${pipMouthY + 12}`,
      startPoint: start,
      endPoint: { x: rightCheekX, y: pipMouthY + 12 },
      accentColor: GOLD_HINT_GLOW,
    };
  }

  if (segment === 'bath_rinse') {
    const waterBtn = getCenter('[data-testid="bath-water-toggle"]');
    if (!waterBtn) return null;
    const startX = pipMouthX + 18;
    const startY = pipBellyY - 12;
    const ctrlX = (startX + waterBtn.x) / 2 + 54;
    const ctrlY = (startY + waterBtn.y) / 2 - 14;
    return {
      pathD: `M ${startX} ${startY} Q ${ctrlX} ${ctrlY} ${waterBtn.x} ${waterBtn.y - 16}`,
      startPoint: { x: startX, y: startY },
      endPoint: { x: waterBtn.x, y: waterBtn.y },
      accentColor: GOLD_HINT_GLOW,
    };
  }

  if (segment === 'tickle') {
    const spots = [
      { x: pip.rect.left + pip.rect.width * 0.5, y: pip.rect.top + pip.rect.height * 0.66 }, // belly
      { x: pip.rect.left + pip.rect.width * 0.5, y: pip.rect.top + pip.rect.height * 0.45 }, // nose
      { x: pip.rect.left + pip.rect.width * 0.34, y: pip.rect.top + pip.rect.height * 0.25 }, // ears
      { x: pip.rect.left + pip.rect.width * 0.58, y: pip.rect.top + pip.rect.height * 0.78 }, // paws
    ];
    const [a, b, c, d] = spots;
    return {
      pathD: `M ${a.x} ${a.y} Q ${a.x + 28} ${(a.y + b.y) / 2} ${b.x} ${b.y} Q ${b.x - 36} ${(b.y + c.y) / 2} ${c.x} ${c.y} Q ${pipMouthX + 52} ${pipBellyY} ${d.x} ${d.y}`,
      spots,
      accentColor: GOLD_HINT_WARM,
    };
  }

  if (segment === 'play_shapes') {
    const shapeDrag = getCenter('[data-testid^="shape-drag-"]:not([disabled])');
    if (!shapeDrag) return null;
    const shapeEl = document.querySelector(
      '[data-testid^="shape-drag-"]:not([disabled])'
    );
    const testId = shapeEl?.getAttribute('data-testid') ?? '';
    const shapeId = testId.replace('shape-drag-', '');
    const target =
      getCenter(`[data-testid="shape-target-${shapeId}"]`) ??
      getCenter('[data-testid="shape-targets-bar"]');
    if (!target) return null;
    const start = { x: shapeDrag.x, y: shapeDrag.y - 16 };
    const ctrlX = (shapeDrag.x + target.x) / 2 - 48;
    const ctrlY = (shapeDrag.y + target.y) / 2;
    return {
      pathD: `M ${start.x} ${start.y} Q ${ctrlX} ${ctrlY} ${target.x} ${target.y + 10}`,
      startPoint: start,
      endPoint: { x: target.x, y: target.y },
      accentColor: GOLD_HINT_GLOW,
    };
  }

  if (segment === 'play_toys') {
    const toy = getCenter('[data-testid^="toy-drag-"]');
    if (!toy) return null;
    const start = { x: toy.x, y: toy.y - 16 };
    const ctrlX = (toy.x + pipMouthX) / 2 - 48;
    const ctrlY = (toy.y + pipMouthY) / 2 - 20;
    return {
      pathD: `M ${start.x} ${start.y} Q ${ctrlX} ${ctrlY} ${pipMouthX} ${pipMouthY}`,
      startPoint: start,
      endPoint: { x: pipMouthX, y: pipMouthY },
      accentColor: GOLD_HINT_GLOW,
    };
  }

  if (segment === 'play_cleanup') {
    const box = getCenter('[data-testid="cleanup-toy-box"]');
    if (!box || typeof document === 'undefined') return null;
    const toyNodes = Array.from(
      document.querySelectorAll('[data-testid^="cleanup-toy-"]')
    ).filter(
      (el) => el.getAttribute('data-testid') !== 'cleanup-toy-box'
    );
    let nearest: { x: number; y: number } | null = null;
    let bestDist = Infinity;
    for (const el of toyNodes) {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const d = Math.hypot(box.x - cx, box.y - cy);
      if (d < bestDist) {
        bestDist = d;
        nearest = { x: cx, y: cy };
      }
    }
    if (!nearest) return null;
    const lidX = box.x;
    const lidY = box.rect.top + box.rect.height * 0.28;
    const ctrlX = (nearest.x + lidX) / 2;
    const ctrlY = Math.min(nearest.y, lidY) - 48;
    return {
      pathD: `M ${nearest.x} ${nearest.y} Q ${ctrlX} ${ctrlY} ${lidX} ${lidY}`,
      startPoint: nearest,
      endPoint: { x: lidX, y: lidY },
      accentColor: GOLD_HINT_GLOW,
    };
  }

  // play_dressup
  const hat = getCenter('[data-testid^="dressup-drag-"]');
  if (!hat) return null;
  const start = { x: hat.x, y: hat.y - 16 };
  const ctrlX = (hat.x + pipMouthX) / 2 - 52;
  const ctrlY = (hat.y + pipHeadY) / 2 - 18;
  return {
    pathD: `M ${start.x} ${start.y} Q ${ctrlX} ${ctrlY} ${pipMouthX} ${pipHeadY}`,
    startPoint: start,
    endPoint: { x: pipMouthX, y: pipHeadY },
    accentColor: GOLD_HINT_GLOW,
  };
}

/**
 * Brief, subtle semi-transparent gold glowing guiding arc that shows toddlers what to tap or drag,
 * gently auto-fading after ~7 seconds if ignored (or immediately on interaction).
 */
export const EnchantedGuideLine: React.FC<EnchantedGuideLineProps> = ({
  segment,
  cravedSnackId = null,
  hotspotSelector = null,
  onAutoFadeComplete,
}) => {
  const [geom, setGeom] = useState<GuideGeometry | null>(null);
  const [fading, setFading] = useState(false);
  const pathRef = React.useRef<SVGPathElement | null>(null);
  const starRef = React.useRef<SVGGElement | null>(null);

  useEffect(() => {
    if (!segment) {
      setGeom(null);
      setFading(false);
      return;
    }

    setFading(false);

    const measure = () => {
      const next = computeGuideGeometry(segment, cravedSnackId, hotspotSelector);
      if (next) setGeom(next);
    };

    const raf1 = requestAnimationFrame(() => {
      measure();
    });
    const tMeasure = window.setTimeout(measure, 110);
    window.addEventListener('resize', measure);

    const fadeTimer = window.setTimeout(() => {
      setFading(true);
    }, GOLD_HINT_FADE_START_MS);

    const doneTimer = window.setTimeout(() => {
      onAutoFadeComplete();
    }, GOLD_HINT_TOTAL_MS);

    return () => {
      cancelAnimationFrame(raf1);
      window.clearTimeout(tMeasure);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener('resize', measure);
    };
  }, [segment, cravedSnackId, hotspotSelector, onAutoFadeComplete]);

  // Smooth 60 FPS drifting gold star along the measured SVG curve until ~7s fade
  useEffect(() => {
    if (!geom || !pathRef.current || !starRef.current) return;
    const pathEl = pathRef.current;
    const starEl = starRef.current;
    let totalLen = 0;
    try {
      totalLen = pathEl.getTotalLength();
    } catch {
      return;
    }
    if (totalLen <= 0) return;

    const loopMs = 1750;
    const startTime = performance.now();
    let frameId = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const loopProgress = (elapsed % loopMs) / loopMs;
      const eased =
        loopProgress < 0.5
          ? 2 * loopProgress * loopProgress
          : 1 - Math.pow(-2 * loopProgress + 2, 2) / 2;
      const pt = pathEl.getPointAtLength(eased * totalLen);
      starEl.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);
      if (elapsed < GOLD_HINT_TOTAL_MS) {
        frameId = requestAnimationFrame(step);
      }
    };

    const initialPt = pathEl.getPointAtLength(0);
    starEl.setAttribute(
      'transform',
      `translate(${initialPt.x.toFixed(1)}, ${initialPt.y.toFixed(1)})`
    );
    frameId = requestAnimationFrame(step);

    return () => cancelAnimationFrame(frameId);
  }, [geom]);

  if (!segment || !geom) return null;

  return (
    <div
      data-testid="enchanted-guide-line"
      data-guide-segment={segment}
      aria-hidden="true"
      className={`fixed inset-0 z-40 pointer-events-none transition-opacity duration-600 ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <svg className="w-full h-full overflow-visible">
        {/* Subtle semi-transparent gold layered under-glow */}
        <path
          d={geom.pathD}
          fill="none"
          stroke={GOLD_HINT_WARM}
          strokeWidth="16"
          strokeLinecap="round"
          opacity="0.14"
        />
        <path
          d={geom.pathD}
          fill="none"
          stroke={geom.accentColor}
          strokeWidth="8.5"
          strokeLinecap="round"
          opacity="0.28"
        />

        {/* Animated sparkling gold-tinted dotted guide arc */}
        <path
          ref={pathRef}
          d={geom.pathD}
          fill="none"
          stroke="#FFF7CC"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="10 12"
          opacity="0.78"
          className="animate-guide-dash"
        />

        {/* Soft pulsing start halo showing where tap/drag begins */}
        {geom.startPoint && (
          <g transform={`translate(${geom.startPoint.x}, ${geom.startPoint.y})`}>
            <circle
              r="18"
              fill={geom.accentColor}
              opacity="0.24"
              className="animate-spot-twinkle"
            />
            <circle r="8" fill="#FFF7CC" opacity="0.65" />
          </g>
        )}

        {/* Soft pulsing destination halo */}
        {geom.endPoint && (
          <g transform={`translate(${geom.endPoint.x}, ${geom.endPoint.y})`}>
            <circle
              r="24"
              fill={geom.accentColor}
              opacity="0.2"
              className="animate-spot-twinkle"
            />
            <circle
              r="14"
              fill="none"
              stroke="#FFF7CC"
              strokeWidth="2.8"
              strokeDasharray="5 5"
              opacity="0.82"
            />
          </g>
        )}

        {/* Tickle mode pulsing gold sparkle rings across Pip's funny spots */}
        {geom.spots &&
          geom.spots.map((pt, idx) => (
            <g key={idx} transform={`translate(${pt.x}, ${pt.y})`}>
              <circle
                r="17"
                fill="rgba(255, 212, 74, 0.24)"
                stroke="#FFF7CC"
                strokeWidth="2.6"
                className="animate-spot-twinkle"
                style={{ animationDelay: `${idx * 0.25}s` }}
              />
            </g>
          ))}

        {/* Drifting gold star following the curved path */}
        <g ref={starRef}>
          <circle r="14" fill={geom.accentColor} opacity="0.3" />
          <circle r="8" fill="#FFF7CC" opacity="0.52" />
          <path
            d="M0 -10 L2.8 -2.8 L10 0 L2.8 2.8 L0 10 L-2.8 2.8 L-10 0 L-2.8 -2.8 Z"
            fill="#FFE680"
            stroke="#8A5A12"
            strokeWidth="1.3"
          />
        </g>
      </svg>
    </div>
  );
};
