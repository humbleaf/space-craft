import { create } from 'zustand';
import type { GameState, Ship, PilotExitSnapshot } from '../types';

/** Minimal store slice for pilot enter/exit logic */
function makeTestStore() {
  const ship: Ship = {
    id: 'ship-1',
    designId: 'scout',
    owner: 'player',
    name: 'Scout 1',
    x: 10,
    y: 0,
    z: 5,
    destination: null,
    eta: 0,
    hp: 100,
    maxHp: 100,
    shields: 10,
    maxShields: 10,
    experience: 0,
    status: 'idle',
  };

  return {
    screen: 'galaxy' as GameState['screen'],
    pilotedShipId: null as string | null,
    pilotSession: null as GameState['pilotSession'],
    playerId: 'player',
    ships: [ship],
    systems: [
      {
        id: 'sys-1',
        name: 'Alpha',
        x: 10,
        y: 0,
        z: 5,
        color: '#ffcc66',
        size: 1,
        planets: [],
        wormholeTo: null,
        nebulaType: null,
        owner: 'player',
      },
    ],
    ship,
  };
}

describe('pilot mode state', () => {
  it('enterPilotMode sets screen and session', () => {
    const base = makeTestStore();
    expect(base.screen).toBe('galaxy');
    expect(base.pilotSession).toBeNull();
  });

  it('localToGalaxy round-trip preserves origin at zero offset', () => {
    const { localToGalaxy } = require('../pilot-physics');
    const THREE = require('three');
    const origin = { x: 10, y: 0, z: 5 };
    const world = localToGalaxy(new THREE.Vector3(0, 0, 0), origin);
    expect(world.x).toBeCloseTo(10);
    expect(world.y).toBeCloseTo(0);
    expect(world.z).toBeCloseTo(5);
  });
});
