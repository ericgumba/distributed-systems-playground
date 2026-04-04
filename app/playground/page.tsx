"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from "react";

type ViewState = {
  x: number;
  y: number;
  scale: number;
};

type DragState = {
  pointerId: number;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
};

type BoardItem = {
  id: string;
  title: string;
  description: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
  tone: "hero" | "panel" | "note" | "signal";
  tags: string[];
};

type BoardLink = {
  from: string;
  to: string;
  tone: "primary" | "secondary";
};

const MIN_SCALE = 0.45;
const MAX_SCALE = 2.6;
const ZOOM_STEP = 1.16;
const PAN_STEP = 72;
const GRID_SIZE = 40;
const MAJOR_GRID_SIZE = 200;

const BOARD_ITEMS: BoardItem[] = [
  {
    id: "engine",
    title: "Consensus Engine",
    description:
      "Pure state transitions live here. Tick timers, deliver messages, elect leaders, and replicate entries without any React coupling.",
    x: -520,
    y: -220,
    width: 360,
    height: 220,
    tone: "hero",
    tags: ["tick()", "messages", "terms"],
  },
  {
    id: "cluster",
    title: "Cluster Surface",
    description:
      "Render node cards on the board, move around the canvas, and zoom out to inspect topology changes at a glance.",
    x: 40,
    y: -160,
    width: 300,
    height: 190,
    tone: "panel",
    tags: ["graph", "zoom", "pan"],
  },
  {
    id: "controls",
    title: "Control Dock",
    description:
      "Step, run, pause, and inject client writes. The board UI dispatches actions, but the engine owns the actual transitions.",
    x: -480,
    y: 140,
    width: 300,
    height: 180,
    angle: -1.5,
    tone: "panel",
    tags: ["start", "pause", "write"],
  },
  {
    id: "faults",
    title: "Fault Injection",
    description:
      "Crash nodes, partition links, and restart peers to watch how leadership and replication recover over time.",
    x: -60,
    y: 220,
    width: 320,
    height: 180,
    angle: 1.25,
    tone: "note",
    tags: ["crash", "partition", "heal"],
  },
  {
    id: "timeline",
    title: "Event Timeline",
    description:
      "A readable audit trail for elections, replication, dropped messages, and leadership changes.",
    x: 420,
    y: -80,
    width: 290,
    height: 170,
    tone: "signal",
    tags: ["events", "debugging", "history"],
  },
  {
    id: "inspector",
    title: "Node Inspector",
    description:
      "Click into a node to inspect its term, leader knowledge, log entries, commit index, and peer link status.",
    x: 360,
    y: 190,
    width: 330,
    height: 210,
    tone: "panel",
    tags: ["term", "log", "commit"],
  },
];

const BOARD_LINKS: BoardLink[] = [
  { from: "engine", to: "cluster", tone: "primary" },
  { from: "engine", to: "controls", tone: "primary" },
  { from: "controls", to: "faults", tone: "secondary" },
  { from: "cluster", to: "timeline", tone: "secondary" },
  { from: "cluster", to: "inspector", tone: "primary" },
  { from: "faults", to: "inspector", tone: "secondary" },
  { from: "timeline", to: "inspector", tone: "secondary" },
];

const BOARD_INDEX = Object.fromEntries(
  BOARD_ITEMS.map((item) => [item.id, item]),
) as Record<string, BoardItem>;

export default function PlaygroundPage() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const [view, setView] = useState<ViewState>({ x: 0, y: 0, scale: 1 });
  const [isDragging, setIsDragging] = useState(false);

  function centerBoard(scale: number) {
    const viewport = viewportRef.current;

    if (!viewport) {
      return;
    }

    const rect = viewport.getBoundingClientRect();
    setView({
      x: rect.width / 2,
      y: rect.height / 2,
      scale,
    });
  }

  useEffect(() => {
    centerBoard(1);
  }, []);

  function zoomAroundPoint(clientX: number, clientY: number, nextScale: number) {
    const viewport = viewportRef.current;

    if (!viewport) {
      return;
    }

    const rect = viewport.getBoundingClientRect();
    const cursorX = clientX - rect.left;
    const cursorY = clientY - rect.top;

    setView((current) => {
      const clampedScale = clamp(nextScale, MIN_SCALE, MAX_SCALE);
      const worldX = (cursorX - current.x) / current.scale;
      const worldY = (cursorY - current.y) / current.scale;

      return {
        x: cursorX - worldX * clampedScale,
        y: cursorY - worldY * clampedScale,
        scale: clampedScale,
      };
    });
  }

  function zoomFromCenter(multiplier: number) {
    const viewport = viewportRef.current;

    if (!viewport) {
      return;
    }

    const rect = viewport.getBoundingClientRect();
    zoomAroundPoint(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      view.scale * multiplier,
    );
  }

  function handleWheel(event: ReactWheelEvent<HTMLDivElement>) {
    event.preventDefault();

    if (event.ctrlKey || event.metaKey) {
      zoomAroundPoint(event.clientX, event.clientY, view.scale * (event.deltaY < 0 ? ZOOM_STEP : 1 / ZOOM_STEP));
      return;
    }

    setView((current) => ({
      ...current,
      x: current.x - event.deltaX,
      y: current.y - event.deltaY,
    }));
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0 && event.button !== 1) {
      return;
    }

    event.preventDefault();
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: view.x,
      originY: view.y,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const dragState = dragRef.current;

    if (!dragState || dragState.pointerId !== event.pointerId) {
      return;
    }

    setView((current) => ({
      ...current,
      x: dragState.originX + (event.clientX - dragState.startX),
      y: dragState.originY + (event.clientY - dragState.startY),
    }));
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const dragState = dragRef.current;

    if (!dragState || dragState.pointerId !== event.pointerId) {
      return;
    }

    dragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setIsDragging(false);
  }

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      zoomFromCenter(ZOOM_STEP);
      return;
    }

    if (event.key === "-") {
      event.preventDefault();
      zoomFromCenter(1 / ZOOM_STEP);
      return;
    }

    if (event.key === "0") {
      event.preventDefault();
      centerBoard(1);
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setView((current) => ({ ...current, y: current.y + PAN_STEP }));
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setView((current) => ({ ...current, y: current.y - PAN_STEP }));
      return;
    }

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      setView((current) => ({ ...current, x: current.x + PAN_STEP }));
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      setView((current) => ({ ...current, x: current.x - PAN_STEP }));
    }
  }

  const gridStyle: CSSProperties = {
    backgroundImage: [
      "linear-gradient(rgba(32, 28, 24, 0.05) 1px, transparent 1px)",
      "linear-gradient(90deg, rgba(32, 28, 24, 0.05) 1px, transparent 1px)",
      "linear-gradient(rgba(15, 118, 110, 0.08) 1px, transparent 1px)",
      "linear-gradient(90deg, rgba(15, 118, 110, 0.08) 1px, transparent 1px)",
    ].join(","),
    backgroundSize: [
      `${GRID_SIZE * view.scale}px ${GRID_SIZE * view.scale}px`,
      `${GRID_SIZE * view.scale}px ${GRID_SIZE * view.scale}px`,
      `${MAJOR_GRID_SIZE * view.scale}px ${MAJOR_GRID_SIZE * view.scale}px`,
      `${MAJOR_GRID_SIZE * view.scale}px ${MAJOR_GRID_SIZE * view.scale}px`,
    ].join(","),
    backgroundPosition: [
      `${view.x}px ${view.y}px`,
      `${view.x}px ${view.y}px`,
      `${view.x}px ${view.y}px`,
      `${view.x}px ${view.y}px`,
    ].join(","),
  };

  const stageStyle: CSSProperties = {
    transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
    transformOrigin: "0 0",
  };

  return (
    <main className="relative h-screen overflow-hidden bg-[var(--surface)] select-none">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(15,118,110,0.18),transparent_22%),radial-gradient(circle_at_bottom_right,rgba(217,119,6,0.15),transparent_20%),linear-gradient(180deg,rgba(255,255,255,0.35),transparent_45%)]" />

      <div
        ref={viewportRef}
        className={isDragging ? "absolute inset-0 cursor-grabbing overflow-hidden touch-none" : "absolute inset-0 cursor-grab overflow-hidden touch-none"}
        style={gridStyle}
        onKeyDown={handleKeyDown}
        onPointerCancel={handlePointerUp}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onWheel={handleWheel}
        tabIndex={0}
      >
        <div
          className="absolute left-0 top-0 h-0 w-0"
          style={stageStyle}
        >
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute overflow-visible"
            style={{
              left: "-900px",
              top: "-620px",
              width: "1800px",
              height: "1240px",
            }}
            viewBox="-900 -620 1800 1240"
          >
            {BOARD_LINKS.map((link) => {
              const from = BOARD_INDEX[link.from];
              const to = BOARD_INDEX[link.to];

              return (
                <path
                  key={`${link.from}-${link.to}`}
                  d={buildConnectorPath(from, to)}
                  fill="none"
                  stroke={
                    link.tone === "primary"
                      ? "rgba(15, 118, 110, 0.46)"
                      : "rgba(32, 28, 24, 0.22)"
                  }
                  strokeDasharray={link.tone === "primary" ? "0" : "10 10"}
                  strokeWidth={link.tone === "primary" ? 3 : 2}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>

          {BOARD_ITEMS.map((item) => (
            <CanvasCard key={item.id} item={item} />
          ))}
        </div>
      </div>

      <section className="pointer-events-none absolute left-4 top-4 z-10 max-w-sm rounded-[28px] border border-[var(--line-soft)] bg-[rgba(255,251,246,0.84)] p-5 shadow-[var(--shadow-card)] backdrop-blur md:left-6 md:top-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[var(--ink-faint)]">
          Distributed Systems Playground
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--ink-strong)]">
          Infinite Board View
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--ink-muted)]">
          This route now behaves like a lightweight whiteboard. Drag to pan, use the wheel to move across the canvas, and hold <span className="font-mono">Ctrl</span> or <span className="font-mono">Cmd</span> while scrolling to zoom around the cursor.
        </p>
      </section>

      <section className="pointer-events-none absolute right-4 top-4 z-10 rounded-[24px] border border-[var(--line-soft)] bg-[rgba(255,251,246,0.84)] p-4 shadow-[var(--shadow-card)] backdrop-blur md:right-6 md:top-6">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--ink-faint)]">
          View State
        </p>
        <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
          <div>
            <dt className="text-[var(--ink-faint)]">Zoom</dt>
            <dd className="mt-1 font-mono text-[var(--ink-strong)]">
              {Math.round(view.scale * 100)}%
            </dd>
          </div>
          <div>
            <dt className="text-[var(--ink-faint)]">X</dt>
            <dd className="mt-1 font-mono text-[var(--ink-strong)]">
              {Math.round(view.x)}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--ink-faint)]">Y</dt>
            <dd className="mt-1 font-mono text-[var(--ink-strong)]">
              {Math.round(view.y)}
            </dd>
          </div>
        </dl>
      </section>

      <section className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--line-soft)] bg-[rgba(255,251,246,0.9)] p-2 shadow-[var(--shadow-card)] backdrop-blur md:bottom-6">
        <DockButton label="-" onClick={() => zoomFromCenter(1 / ZOOM_STEP)} />
        <div className="min-w-20 rounded-full bg-white/80 px-4 py-2 text-center font-mono text-sm text-[var(--ink-strong)]">
          {Math.round(view.scale * 100)}%
        </div>
        <DockButton label="+" onClick={() => zoomFromCenter(ZOOM_STEP)} />
        <DockButton label="Reset" onClick={() => centerBoard(1)} wide />
      </section>

      <section className="pointer-events-none absolute bottom-4 left-4 z-10 hidden max-w-xs rounded-[24px] border border-[var(--line-soft)] bg-[rgba(255,251,246,0.84)] p-4 shadow-[var(--shadow-card)] backdrop-blur md:block md:bottom-6 md:left-6">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[var(--ink-faint)]">
          Shortcuts
        </p>
        <ul className="mt-3 space-y-2 text-sm leading-6 text-[var(--ink-muted)]">
          <li>Drag the canvas to move in any direction.</li>
          <li>Scroll to pan, or use <span className="font-mono">Ctrl/Cmd + wheel</span> to zoom.</li>
          <li>Use <span className="font-mono">+</span>, <span className="font-mono">-</span>, <span className="font-mono">0</span>, or the arrow keys for keyboard navigation.</li>
        </ul>
      </section>
    </main>
  );
}

function CanvasCard({ item }: { item: BoardItem }) {
  return (
    <article
      className={getCardClassName(item.tone)}
      style={{
        width: `${item.width}px`,
        height: `${item.height}px`,
        transform: `translate(${item.x}px, ${item.y}px) rotate(${item.angle ?? 0}deg)`,
      }}
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] opacity-70">
        {item.id}
      </p>
      <h2 className="mt-3 text-2xl font-semibold tracking-tight">{item.title}</h2>
      <p className="mt-3 text-sm leading-6 opacity-85">{item.description}</p>

      <div className="mt-5 flex flex-wrap gap-2">
        {item.tags.map((tag) => (
          <span
            key={`${item.id}-${tag}`}
            className="rounded-full border border-current/10 bg-white/55 px-3 py-1 text-xs font-semibold tracking-wide text-current shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]"
          >
            {tag}
          </span>
        ))}
      </div>
    </article>
  );
}

function DockButton({
  label,
  onClick,
  wide = false,
}: {
  label: string;
  onClick: () => void;
  wide?: boolean;
}) {
  return (
    <button
      type="button"
      className={wide
        ? "rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[var(--accent-strong)]"
        : "h-10 w-10 rounded-full bg-white/90 text-lg font-semibold text-[var(--ink-strong)] transition hover:bg-white"}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

function getCardClassName(tone: BoardItem["tone"]) {
  const baseClassName =
    "absolute rounded-[30px] border p-6 shadow-[0_18px_50px_rgba(53,36,12,0.12)] backdrop-blur";

  switch (tone) {
    case "hero":
      return `${baseClassName} border-[rgba(15,118,110,0.2)] bg-[linear-gradient(145deg,rgba(15,118,110,0.96),rgba(17,94,89,0.92))] text-white`;
    case "note":
      return `${baseClassName} border-[rgba(217,119,6,0.18)] bg-[linear-gradient(160deg,rgba(255,243,205,0.98),rgba(249,223,149,0.92))] text-[#6b4a08]`;
    case "signal":
      return `${baseClassName} border-[rgba(59,130,246,0.16)] bg-[linear-gradient(160deg,rgba(236,244,255,0.98),rgba(213,228,255,0.92))] text-[#123a78]`;
    case "panel":
    default:
      return `${baseClassName} border-[var(--line-soft)] bg-[rgba(255,251,246,0.9)] text-[var(--ink-strong)]`;
  }
}

function buildConnectorPath(from: BoardItem, to: BoardItem) {
  const startX = from.x + from.width / 2;
  const startY = from.y + from.height / 2;
  const endX = to.x + to.width / 2;
  const endY = to.y + to.height / 2;
  const controlX = startX + (endX - startX) / 2;

  return `M ${startX} ${startY} C ${controlX} ${startY}, ${controlX} ${endY}, ${endX} ${endY}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}
