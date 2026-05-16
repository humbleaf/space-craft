import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import HUD from '@/components/HUD';

const mockSetScreen = jest.fn();
const mockNextTurn = jest.fn();
const mockSaveGame = jest.fn();

const mockState = {
  turn: 1,
  screen: 'galaxy',
  selectedSystem: 'star-1',
  ships: [] as any[],
  shipDesigns: [] as any[],
  selectedShip: null,
  selectedShips: [] as string[],
  selectShip: jest.fn(),
  setShipDestination: jest.fn(),
  buildShip: jest.fn(),
  viewedSystem: null,
  setViewedSystem: jest.fn(),
  discoveredSystems: [] as string[],
  enterPilotMode: jest.fn(),
  setScreen: mockSetScreen,
  nextTurn: mockNextTurn,
  saveGame: mockSaveGame,
  systems: [
    {
      id: 'star-1',
      name: 'Alpha Centauri',
      x: 1, y: 0, z: 1,
      color: '#ffdd88',
      size: 0.5,
      planets: [
        {
          id: 'star-1-p0',
          name: 'Alpha Centauri I',
          starId: 'star-1',
          orbit: 0,
          type: 'Terran',
          size: 'Medium',
          richness: 'Abundant',
          population: 5,
          maxPopulation: 6,
          factories: 3,
          maxFactories: 6,
          production: 5,
          research: 3,
          owner: 'empire-0',
          shield: 0,
          missileBases: 0,
          hasStargate: false,
          hasScanner: false,
          terraformLevel: 0,
          taxRate: 20,
          ecoSpending: 30,
          indSpending: 40,
          resSpending: 30,
          food: 0,
          pollution: 0,
          growthRate: 0,
          buildQueue: [],
          planetBuildQueue: [],
          buildings: [],
          gridCols: 128,
          gridRows: 128,
        },
      ],
      wormholeTo: null,
      nebulaType: null,
      owner: 'empire-0',
    },
  ],
  empires: [
    {
      id: 'empire-0',
      name: 'Human Empire',
      race: 'Human',
      color: '#3b82f6',
      credits: 100,
      bcPerTurn: 5,
      researchPoints: 5,
      rpPool: 10,
      planets: ['star-1-p0'],
      ships: [],
      technologies: [],
      shipDesigns: [],
      leaders: ['leader-0'],
      relations: {},
      personality: 'Expansionist',
      government: 'Democracy',
      taxRate: 20,
      spying: 0,
    },
    {
      id: 'empire-1',
      name: 'Meklar Empire',
      race: 'Meklar',
      color: '#ef4444',
      credits: 100,
      bcPerTurn: 4,
      researchPoints: 6,
      planets: [],
      ships: [],
      technologies: [],
      shipDesigns: [],
      leaders: [],
      relations: {},
      personality: 'Technologist',
      government: 'Dictatorship',
      taxRate: 30,
      spying: 0,
    },
  ],
  playerId: 'empire-0',
  showGrid: true,
  showRange: true,
  showNames: true,
  showTradeRoutes: false,
  selectPlanet: jest.fn(),
};

jest.mock('@/lib/store', () => ({
  useGameStore: jest.fn((selector) => {
    if (typeof selector === 'function') {
      return selector(mockState);
    }
    return mockState;
  }),
}));

describe('HUD', () => {
  beforeEach(() => {
    mockSetScreen.mockClear();
    mockNextTurn.mockClear();
  });

  it('renders top bar with turn info', () => {
    render(<HUD />);
    expect(screen.getByText(/Year:/)).toBeInTheDocument();
    expect(screen.getByText('3501')).toBeInTheDocument();
  });

  it('renders empire stats', () => {
    render(<HUD />);
    expect(screen.getByText(/Credits:/)).toBeInTheDocument();
    expect(screen.getByText('100')).toBeInTheDocument();
    expect(screen.getByText(/RP:/)).toBeInTheDocument();
    expect(screen.getByText(/Planets:/)).toBeInTheDocument();
  });

  it('renders end turn button', () => {
    render(<HUD />);
    expect(screen.getByTestId('end-turn-btn')).toBeInTheDocument();
    expect(screen.getByTestId('end-turn-btn')).toHaveTextContent('End Turn');
  });

  it('renders bottom navigation buttons', () => {
    render(<HUD />);
    expect(screen.getByTestId('nav-galaxy')).toBeInTheDocument();
    expect(screen.getByTestId('nav-colony')).toBeInTheDocument();
    expect(screen.getByTestId('nav-research')).toBeInTheDocument();
    expect(screen.getByTestId('nav-ship-design')).toBeInTheDocument();
    expect(screen.getByTestId('nav-fleet')).toBeInTheDocument();
    expect(screen.getByTestId('nav-diplomacy')).toBeInTheDocument();
    expect(screen.getByTestId('nav-leaders')).toBeInTheDocument();
  });

  it('shows selected system panel', () => {
    render(<HUD />);
    expect(screen.getByText('Alpha Centauri')).toBeInTheDocument();
    expect(screen.getByText('1 planets')).toBeInTheDocument();
  });

  it('shows empire list', () => {
    render(<HUD />);
    expect(screen.getByText('Human Empire')).toBeInTheDocument();
    expect(screen.getByText('Meklar Empire')).toBeInTheDocument();
  });
});
