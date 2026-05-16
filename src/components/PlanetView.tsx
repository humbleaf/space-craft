'use client';

import { useState, useMemo, useRef, useEffect, useCallback, useLayoutEffect } from 'react';
import { useGameStore } from '@/lib/store';
import { BuildingType, Planet } from '@/lib/types';
import CreatureLayer from './CreatureLayer';
import CreatureDialog from './CreatureDialog';
import FogOfWar from './FogOfWar';
import ScanDroneLayer from './ScanDroneLayer';
import BuildMenuDialog from './BuildMenuDialog';
import ResearchLabDialog from './ResearchLabDialog';
import BiologistLayer from './BiologistLayer';
import { Creature } from '@/lib/types';

const TERRAIN_COLORS: Record<number, string> = {
  0: '#1a3a5c', // water — deep blue
  1: '#2d5a27', // grassland — green
  2: '#c2a060', // desert — sand
  3: '#5a4a3a', // mountain — brown rock
};

const TERRAIN_NAMES: Record<number, string> = {
  0: 'Water',
  1: 'Grassland',
  2: 'Desert',
  3: 'Mountain',
};

const MAP_SIZE = 128; // grid dimensions
const CELL_SIZE = 24;  // fixed 24px per cell

function getBounds(container: HTMLDivElement | null, zoom: number) {
  if (!container) return { maxX: 0, maxY: 0 };
  const mapPx = MAP_SIZE * CELL_SIZE * zoom;
  const maxX = Math.max(0, mapPx - container.clientWidth);
  const maxY = Math.max(0, mapPx - container.clientHeight);
  return { maxX, maxY };
}

function clampCamera(camera: { x: number; y: number }, container: HTMLDivElement | null, zoom: number) {
  const { maxX, maxY } = getBounds(container, zoom);
  return {
    x: Math.max(0, Math.min(maxX, camera.x)),
    y: Math.max(0, Math.min(maxY, camera.y)),
  };
}

function useTerrainCanvas(planet: Planet | null, cellSize: number) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!planet || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const map = planet.gridMap;
    if (!map) return;

    canvas.width = MAP_SIZE * cellSize;
    canvas.height = MAP_SIZE * cellSize;

    // draw terrain
    for (let y = 0; y < MAP_SIZE; y++) {
      for (let x = 0; x < MAP_SIZE; x++) {
        const terrain = map[y]?.[x] ?? 0;
        ctx.fillStyle = TERRAIN_COLORS[terrain];
        ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
      }
    }

    // draw buildings overlay
    const btMap = new Map(
      (useGameStore.getState().buildingTypes as BuildingType[]).map((b) => [b.id, b])
    );

    for (const b of planet.buildings || []) {
      const type = btMap.get(b.typeId);
      if (!type) continue;
      const w = type.size === 1 ? 1 : type.size === 4 ? 2 : type.size === 6 ? 3 : type.size === 8 ? 4 : 3;
      const h = type.size === 1 ? 1 : type.size === 4 ? 2 : type.size === 6 ? 2 : type.size === 8 ? 2 : 3;
      ctx.fillStyle = type.color + 'cc';
      ctx.fillRect(b.x * cellSize, b.y * cellSize, w * cellSize, h * cellSize);
      ctx.strokeStyle = type.color;
      ctx.lineWidth = 1;
      ctx.strokeRect(b.x * cellSize, b.y * cellSize, w * cellSize, h * cellSize);
    }

    // draw queued buildings (ghost)
    for (const q of planet.planetBuildQueue || []) {
      const type = btMap.get(q.buildingTypeId);
      if (!type) continue;
      const w = type.size === 1 ? 1 : type.size === 4 ? 2 : type.size === 6 ? 3 : type.size === 8 ? 4 : 3;
      const h = type.size === 1 ? 1 : type.size === 4 ? 2 : type.size === 6 ? 2 : type.size === 8 ? 2 : 3;
      ctx.fillStyle = type.color + '44';
      ctx.setLineDash([2, 2]);
      ctx.strokeStyle = type.color + '88';
      ctx.lineWidth = 1;
      ctx.strokeRect(q.targetX * cellSize, q.targetY * cellSize, w * cellSize, h * cellSize);
      ctx.fillRect(q.targetX * cellSize, q.targetY * cellSize, w * cellSize, h * cellSize);
      ctx.setLineDash([]);
    }
  }, [planet, cellSize]);

  return canvasRef;
}

export default function PlanetView() {
  const {
    systems, selectedPlanet, playerId, empires, exitPlanetView,
    buildingTypes, queueBuilding, cancelBuilding, advanceScanDroneStep,
    startBuilding, cancelBuild, pauseBuild, revealFogAt, buyScanDrone,
    setLabSpecialization, upgradeLab, hireBiologist, hirePhysicist,
    sendBiologistToGather, recallBiologist, sendBiologistToStudy,
    addToast,
  } = useGameStore();

  const [selectedBuildingType, setSelectedBuildingType] = useState<string | null>(null);
  const [hoverCell, setHoverCell] = useState<{x: number; y: number} | null>(null);
  const [zoom, setZoom] = useState(1);
  const [camera, setCamera] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [selectedCreature, setSelectedCreature] = useState<Creature | null>(null);
  const [buildMenuOpen, setBuildMenuOpen] = useState(false);
  const [labDialogOpen, setLabDialogOpen] = useState(false);

  // Memoize drone tick callback so ScanDroneLayer's interval isn't reset every render
  const handleDroneTick = useCallback(() => {
    if (selectedPlanet) advanceScanDroneStep(selectedPlanet);
  }, [advanceScanDroneStep, selectedPlanet]);

  const dragStart = useRef({ x: 0, y: 0 });
  const cameraStart = useRef({ x: 0, y: 0 });
  const mouseDownPos = useRef({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const planet = useMemo(() => {
    for (const sys of systems) {
      const p = sys.planets.find((pl) => pl.id === selectedPlanet);
      if (p) return p;
    }
    return null;
  }, [systems, selectedPlanet]);

  const isOwned = planet?.owner === playerId;

  const canvasRef = useTerrainCanvas(planet, CELL_SIZE);

  const bt = useMemo(() => {
    if (!selectedBuildingType) return null;
    return buildingTypes.find((b) => b.id === selectedBuildingType) || null;
  }, [buildingTypes, selectedBuildingType]);

  // Sync container scroll to camera (viewport-based panning — map stays fixed)
  useLayoutEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.scrollLeft = camera.x;
    containerRef.current.scrollTop = camera.y;
  }, [camera]);

  /** Zoom toward a screen point (mouse or viewport center). */
  const zoomAtClientPoint = useCallback((nextZoom: number, clientX: number, clientY: number) => {
    if (!containerRef.current) return;
    const el = containerRef.current;
    const rect = el.getBoundingClientRect();
    const mx = clientX - rect.left;
    const my = clientY - rect.top;
    const z0 = zoomRef.current;
    const z1 = Math.max(0.5, Math.min(5, nextZoom));
    const contentX = mx + camera.x;
    const contentY = my + camera.y;
    const newCamX = contentX * (z1 / z0) - mx;
    const newCamY = contentY * (z1 / z0) - my;
    setCamera(clampCamera({ x: newCamX, y: newCamY }, el, z1));
    setZoom(z1);
  }, [camera.x, camera.y]);

  // Center on colony base only when switching planets (do not tie to zoom — that caused jump-to-center while zooming)
  useEffect(() => {
    if (!containerRef.current || !planet?.buildings?.length) return;
    const base = planet.buildings[0];
    const z = zoomRef.current;
    const basePxX = base.x * CELL_SIZE * z;
    const basePxY = base.y * CELL_SIZE * z;
    const cx = basePxX - containerRef.current.clientWidth / 2 + (CELL_SIZE * z) / 2;
    const cy = basePxY - containerRef.current.clientHeight / 2 + (CELL_SIZE * z) / 2;
    setCamera(clampCamera({ x: cx, y: cy }, containerRef.current, z));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planet?.id]);

  if (!planet) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center">
        <div className="text-gray-400">No planet selected.</div>
        <button onClick={exitPlanetView} className="mt-4 px-4 py-2 bg-gray-700 rounded text-white">Back to Galaxy</button>
      </div>
    );
  }

  const player = empires.find((e) => e.id === playerId);
  const btMap = new Map(buildingTypes.map((b) => [b.id, b]));

  const map = planet.gridMap;

  const getTerrainAt = (x: number, y: number): number => {
    if (!map || y < 0 || y >= MAP_SIZE || x < 0 || x >= MAP_SIZE) return 0;
    return map[y][x];
  };

  const isWater = (x: number, y: number): boolean => getTerrainAt(x, y) === 0;

  const occupied = useMemo(() => {
    const set = new Set<string>();
    for (const b of planet.buildings || []) {
      const type = btMap.get(b.typeId);
      const w = type?.size === 1 ? 1 : type?.size === 4 ? 2 : type?.size === 6 ? 3 : type?.size === 8 ? 4 : type?.size === 9 ? 3 : 1;
      const h = type?.size === 1 ? 1 : type?.size === 4 ? 2 : type?.size === 6 ? 2 : type?.size === 8 ? 2 : type?.size === 9 ? 3 : 1;
      for (let dx = 0; dx < w; dx++) {
        for (let dy = 0; dy < h; dy++) {
          set.add(`${b.x + dx},${b.y + dy}`);
        }
      }
    }
    return set;
  }, [planet.buildings, btMap]);

  const queued = useMemo(() => {
    const list: { x: number; y: number; w: number; h: number; name: string; color: string; turns: number }[] = [];
    for (const q of planet.planetBuildQueue || []) {
      const type = btMap.get(q.buildingTypeId);
      if (!type) continue;
      const w = type.size === 1 ? 1 : type.size === 4 ? 2 : type.size === 6 ? 3 : type.size === 8 ? 4 : type.size === 9 ? 3 : 1;
      const h = type.size === 1 ? 1 : type.size === 4 ? 2 : type.size === 6 ? 2 : type.size === 8 ? 2 : type.size === 9 ? 3 : 1;
      list.push({ x: q.targetX, y: q.targetY, w, h, name: type.name, color: type.color, turns: q.turnsRemaining });
    }
    return list;
  }, [planet.planetBuildQueue, btMap]);

  const canPlaceAt = (x: number, y: number): boolean => {
    if (!bt || !isOwned) return false;
    const w = bt.size === 1 ? 1 : bt.size === 4 ? 2 : bt.size === 6 ? 3 : bt.size === 8 ? 4 : bt.size === 9 ? 3 : 1;
    const h = bt.size === 1 ? 1 : bt.size === 4 ? 2 : bt.size === 6 ? 2 : bt.size === 8 ? 2 : bt.size === 9 ? 3 : 1;
    if (x + w > MAP_SIZE || y + h > MAP_SIZE) return false;
    for (let dx = 0; dx < w; dx++) {
      for (let dy = 0; dy < h; dy++) {
        if (occupied.has(`${x + dx},${y + dy}`)) return false;
        if (isWater(x + dx, y + dy)) return false;
      }
    }
    return true;
  };

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    // NOTE: do NOT call e.preventDefault() here — it suppresses click events on children
    // (creatures, buttons). We rely on CSS select-none to prevent text selection.
    mouseDownPos.current = { x: e.clientX, y: e.clientY };
    dragStart.current = { x: e.clientX, y: e.clientY };
    cameraStart.current = { ...camera };
    setIsDragging(true);
  }, [camera]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (!isDragging) {
      const gridX = Math.floor((mx + camera.x) / (CELL_SIZE * zoom));
      const gridY = Math.floor((my + camera.y) / (CELL_SIZE * zoom));
      if (gridX >= 0 && gridY >= 0 && gridX < MAP_SIZE && gridY < MAP_SIZE) {
        setHoverCell({ x: gridX, y: gridY });
      } else {
        setHoverCell(null);
      }
      } else {
        const dx = e.clientX - dragStart.current.x;
        const dy = e.clientY - dragStart.current.y;
        e.preventDefault(); // prevent default only during actual drag
        const raw = { x: cameraStart.current.x - dx, y: cameraStart.current.y - dy };
        setCamera(clampCamera(raw, containerRef.current, zoom));
      }
  }, [camera, zoom, isDragging]);

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const wasDragging = isDragging;
    if (isDragging) setIsDragging(false);

    const dx = e.clientX - mouseDownPos.current.x;
    const dy = e.clientY - mouseDownPos.current.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    // Clean click (< 3px movement) + building selected → place building
    if (dist < 3 && selectedBuildingType && bt && containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const gridX = Math.floor((mx + camera.x) / (CELL_SIZE * zoom));
      const gridY = Math.floor((my + camera.y) / (CELL_SIZE * zoom));
      if (gridX >= 0 && gridY >= 0 && gridX < MAP_SIZE && gridY < MAP_SIZE && canPlaceAt(gridX, gridY)) {
        const ok = startBuilding(planet.id, bt.id, gridX, gridY);
        if (ok) setSelectedBuildingType(null);
      }
    }
  }, [isDragging, selectedBuildingType, bt, camera, zoom, startBuilding, planet, canPlaceAt]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    zoomAtClientPoint(zoomRef.current - e.deltaY * 0.001, e.clientX, e.clientY);
  }, [zoomAtClientPoint]);

  // hover overlay position (relative to container viewport)
  const hoverStyle = useMemo(() => {
    if (!hoverCell || !bt) return null;
    const w = bt.size === 1 ? 1 : bt.size === 4 ? 2 : bt.size === 6 ? 3 : bt.size === 8 ? 4 : 3;
    const h = bt.size === 1 ? 1 : bt.size === 4 ? 2 : bt.size === 6 ? 2 : bt.size === 8 ? 2 : 3;
    const valid = canPlaceAt(hoverCell.x, hoverCell.y);
    return {
      left: hoverCell.x * CELL_SIZE * zoom,
      top: hoverCell.y * CELL_SIZE * zoom,
      width: w * CELL_SIZE * zoom,
      height: h * CELL_SIZE * zoom,
      borderColor: valid ? '#fbbf24' : '#ef4444',
      backgroundColor: valid ? 'rgba(251,191,36,0.2)' : 'rgba(239,68,68,0.2)',
    };
  }, [hoverCell, bt, camera, zoom]);

  const queuePercent = (item: any) => {
    if (!item.bcTotal) return 0;
    return Math.min(100, (item.bcInvested / item.bcTotal) * 100);
  };

  return (
    <div className="fixed inset-0 bg-black text-white flex flex-col z-50">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-900 border-b border-gray-700 shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={exitPlanetView} className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-sm transition">
            ← Back to Galaxy
          </button>
          <div>
            <h1 className="text-lg font-bold">{planet.name}</h1>
            <div className="text-xs text-gray-400">
              {planet.type} • {planet.size} • {planet.richness} • Pop {planet.population}/{planet.maxPopulation} • Factories {planet.factories}/{planet.maxFactories}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {isOwned && (
            <>
              <button
                onClick={() => setBuildMenuOpen(true)}
                className="px-3 py-1 bg-yellow-700 hover:bg-yellow-600 rounded text-sm font-bold text-white transition"
              >
                🔨 Build
              </button>
              {planet.researchLab && (
                <button
                  onClick={() => setLabDialogOpen(true)}
                  className="px-3 py-1 bg-purple-700 hover:bg-purple-600 rounded text-sm font-bold text-white transition"
                >
                  🔬 Research Lab
                </button>
              )}
              <button
                onClick={() => {
                  buyScanDrone(planet!.id);
                }}
                className="px-3 py-1 bg-cyan-700 hover:bg-cyan-600 rounded text-sm font-bold text-white transition"
                title="100 BC per probe"
              >
                🛰️ Buy Scan Probe (100 BC)
              </button>
            </>
          )}
          <div className="text-xs text-gray-400">
            {isOwned ? 'Colony of ' + player?.name : planet.owner ? 'Enemy Colony' : 'Uninhabited'}
          </div>
          {hoverCell && (
            <div className="text-xs text-gray-300 font-mono">
              ({hoverCell.x}, {hoverCell.y}) {TERRAIN_NAMES[getTerrainAt(hoverCell.x, hoverCell.y)]}
            </div>
          )}
        </div>
      </div>

      {/* Main body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Canvas map — viewport scrolls over fixed map */}
        <div
          ref={containerRef}
          className={`flex-1 relative overflow-hidden bg-black select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
        >
          {/* Map stays at left:0, top:0 — viewport scrolls via scrollLeft/Top */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: MAP_SIZE * CELL_SIZE * zoom,
              height: MAP_SIZE * CELL_SIZE * zoom,
            }}
          >
            <canvas
              ref={canvasRef}
              width={MAP_SIZE * CELL_SIZE}
              height={MAP_SIZE * CELL_SIZE}
              style={{ width: '100%', height: '100%', imageRendering: 'pixelated' }}
            />
            <FogOfWar exploredMap={planet.exploredMap} fogProgress={planet.fogProgress} cellSize={CELL_SIZE} zoom={zoom} />
            <ScanDroneLayer
              drones={[planet.scanDrone, ...(planet.scanDrones || [])].filter(Boolean) as ScanDrone[]}
              zoom={zoom}
              onTick={handleDroneTick}
            />
          </div>

          {/* Creatures overlay */}
          <CreatureLayer
            creatures={planet.creatures || []}
            territories={planet.creatureTerritories || []}
            gridMap={planet.gridMap}
            exploredMap={planet.exploredMap}
            zoom={zoom}
            camera={camera}
            onSelect={setSelectedCreature}
          />

          {/* Biologists overlay */}
          <BiologistLayer
            biologists={planet.biologists || []}
            creatures={planet.creatures || []}
            gridMap={planet.gridMap}
            zoom={zoom}
            onRevealFog={(x, y) => revealFogAt(planet.id, x, y)}
            onDiscoverCreature={(creatureId, biologistId) => {
              const creature = planet.creatures?.find(c => c.id === creatureId);
              const bio = planet.biologists?.find(b => b.id === biologistId);
              addToast(`${bio?.name || 'Biologist'} discovered ${creature?.name || 'a creature'}!`, 'success');
            }}
            onStudyBegin={(biologistId, creatureId) => {
              const { beginCreatureFieldStudy } = useGameStore.getState();
              beginCreatureFieldStudy(planet.id, biologistId, creatureId);
              if (!planet.researchLab) {
                addToast('Build a Research Lab to catalog species in the codex.', 'warning');
                return;
              }
              const creature = planet.creatures?.find((c) => c.id === creatureId);
              addToast(`${creature?.name ?? 'Species'} added to codex — field research in progress.`, 'info');
            }}
            onStudyProgress={(biologistId, creatureId, progress) => {
              const { updateStudyProgress } = useGameStore.getState();
              updateStudyProgress(planet.id, biologistId, creatureId, progress);
            }}
            onStudyComplete={(biologistId, creatureId) => {
              const { completeStudy } = useGameStore.getState();
              completeStudy(planet.id, biologistId, creatureId);
              const creature = planet.creatures?.find(c => c.id === creatureId);
              addToast(`Study complete! ${creature?.name || 'Creature'} added to Research Lab.`, 'success');
            }}
          />

          {/* hover overlay */}
          {hoverStyle && (
            <div
              className="absolute pointer-events-none border-2 rounded-sm"
              style={{
                left: hoverStyle.left,
                top: hoverStyle.top,
                width: hoverStyle.width,
                height: hoverStyle.height,
                borderColor: hoverStyle.borderColor,
                backgroundColor: hoverStyle.backgroundColor,
              }}
            />
          )}

          {/* zoom controls */}
          <div className="absolute bottom-4 left-4 flex gap-1">
            <button
              type="button"
              onClick={() => {
                if (!containerRef.current) return;
                const r = containerRef.current.getBoundingClientRect();
                zoomAtClientPoint(zoomRef.current - 0.5, r.left + r.width / 2, r.top + r.height / 2);
              }}
              className="w-8 h-8 bg-gray-800 hover:bg-gray-700 border border-gray-600 rounded text-white text-sm"
            >
              -
            </button>
            <div className="px-2 h-8 bg-gray-800 border border-gray-600 rounded text-xs flex items-center text-gray-300 font-mono">{zoom.toFixed(1)}x</div>
            <button
              type="button"
              onClick={() => {
                if (!containerRef.current) return;
                const r = containerRef.current.getBoundingClientRect();
                zoomAtClientPoint(zoomRef.current + 0.5, r.left + r.width / 2, r.top + r.height / 2);
              }}
              className="w-8 h-8 bg-gray-800 hover:bg-gray-700 border border-gray-600 rounded text-white text-sm"
            >
              +
            </button>
          </div>

          {/* legend */}
          <div className="absolute bottom-4 right-4 bg-gray-900/90 border border-gray-700 rounded p-2 text-[10px] space-y-1">
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm" style={{ backgroundColor: TERRAIN_COLORS[0] }} /> Water (no buildings)</div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm" style={{ backgroundColor: TERRAIN_COLORS[1] }} /> Grassland</div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm" style={{ backgroundColor: TERRAIN_COLORS[2] }} /> Desert</div>
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm" style={{ backgroundColor: TERRAIN_COLORS[3] }} /> Mountain</div>
          </div>
        </div>

        {/* Right panel */}
        <div className="w-80 bg-gray-900 border-l border-gray-700 flex flex-col shrink-0">
          <div className="p-3 border-b border-gray-700">
            <h2 className="text-sm font-bold text-yellow-300">Construction</h2>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {!isOwned && (
              <div className="text-xs text-gray-500">You do not control this colony.</div>
            )}

            {isOwned && selectedBuildingType && bt && (
              <div className="bg-yellow-900/20 border border-yellow-700/50 rounded p-2 mb-2">
                <div className="text-xs text-yellow-300 font-bold">Placing: {bt.name}</div>
                <div className="text-[10px] text-gray-400">Size: {bt.size} sq • Cost: {bt.cost} BC • Maint: {bt.maintenance} BC/turn</div>
                <div className="text-[10px] text-gray-500 mt-1">{bt.description}</div>
                <button onClick={() => setSelectedBuildingType(null)} className="mt-1 text-[10px] text-red-400 hover:text-red-300 underline">Cancel placement</button>
              </div>
            )}

            <div className="text-xs text-gray-400 mb-1">Available Buildings:</div>
            <div className="space-y-1">
              {buildingTypes.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setSelectedBuildingType(selectedBuildingType === b.id ? null : b.id)}
                  disabled={!isOwned}
                  className={`w-full text-left px-2 py-1.5 rounded text-xs transition border ${
                    selectedBuildingType === b.id
                      ? 'border-yellow-500 bg-yellow-900/30 text-white'
                      : 'border-gray-700 text-gray-300 hover:border-gray-500'
                  } ${!isOwned ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <div className="flex justify-between">
                    <span className="font-bold">{b.name}</span>
                    <span className="text-yellow-400">{b.cost} BC</span>
                  </div>
                  <div className="text-gray-500 text-[10px]">Size {b.size} sq • Maint {b.maintenance} • {b.description.slice(0, 40)}...</div>
                </button>
              ))}
            </div>

            {/* Real-time build progress */}
            {(planet.buildProgress || []).length > 0 && (
              <div className="mt-4">
                <div className="text-xs font-bold text-blue-300 mb-1">Building Now:</div>
                <div className="space-y-2">
                  {(planet.buildProgress || []).map((item) => {
                    const btype = btMap.get(item.buildingTypeId);
                    const pct = item.progress;
                    const isPaused = item.status === 'paused';
                    return (
                      <div key={item.id} className={`bg-black/40 rounded p-2 border ${isPaused ? 'border-gray-700' : 'border-gray-800'}`}>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-bold text-white">{btype?.name || item.buildingTypeId}</span>
                          <span className="text-[10px] text-gray-400 font-mono">
                            {isPaused ? '⏸ PAUSED' : `${pct.toFixed(1)}%`}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden mb-1">
                          <div
                            className={`h-full rounded-full transition-all duration-100 ${isPaused ? 'bg-yellow-600' : 'bg-green-500'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px]">
                          <span className="text-gray-500">{item.costSpent} BC spent</span>
                          <span className="text-yellow-400">{btype?.buildTimeSeconds || '?'}s total</span>
                        </div>
                        <div className="flex gap-2 mt-1">
                          <button
                            onClick={() => pauseBuild(planet.id, item.id)}
                            className="text-[10px] text-yellow-400 hover:text-yellow-300 underline"
                          >
                            {isPaused ? 'Resume' : 'Pause'}
                          </button>
                          <button
                            onClick={() => cancelBuild(planet.id, item.id)}
                            className="text-[10px] text-red-400 hover:text-red-300 underline"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-2 text-[10px] text-gray-500">
              Credits: <span className="text-yellow-400">{player?.credits || 0}</span> BC
            </div>
          </div>
        </div>
      </div>

      <BuildMenuDialog
        open={buildMenuOpen}
        buildingTypes={buildingTypes}
        ownedBuildings={(planet.buildings || []).map((b) => b.typeId)}
        credits={player?.credits || 0}
        researchedTechIds={player?.technologies || []}
        onSelect={(id) => setSelectedBuildingType(id)}
        onClose={() => setBuildMenuOpen(false)}
      />

      {/* Creature inspection dialog */}
      <CreatureDialog creature={selectedCreature} onClose={() => setSelectedCreature(null)} onStudy={(creatureId) => {
        // Find first idle biologist and send them
        const idleBio = planet.biologists?.find(b => b.status === 'idle');
        if (idleBio) {
          sendBiologistToStudy(planet.id, idleBio.id, creatureId);
          addToast(`Sent ${idleBio.name} to study creature`, 'info');
        } else {
          addToast('No idle biologist available — recall one first', 'error');
        }
      }} />

      {/* Research Lab dialog */}
      {labDialogOpen && planet.researchLab && (
        <ResearchLabDialog
          planet={planet}
          onClose={() => setLabDialogOpen(false)}
          onSetSpecialization={(spec) => setLabSpecialization(planet.id, spec)}
          onUpgrade={() => upgradeLab(planet.id)}
          onHireBiologist={() => hireBiologist(planet.id)}
          onHirePhysicist={() => hirePhysicist(planet.id)}
          onSendBiologist={(bioId) => sendBiologistToGather(planet.id, bioId)}
          onRecallBiologist={(bioId) => recallBiologist(planet.id, bioId)}
        />
      )}
    </div>
  );
}
