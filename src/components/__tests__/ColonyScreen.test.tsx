import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ColonyScreen from '@/components/ColonyScreen';

const mockSetScreen = jest.fn();

const mockState = {
  empires: [
    {
      id: 'empire-0',
      name: 'Human Empire',
      race: 'Human',
      color: '#3b82f6',
      credits: 100,
      bcPerTurn: 5,
      researchPoints: 5,
      planets: ['p1'],
      ships: [],
      technologies: [],
      shipDesigns: [],
      leaders: [],
      relations: {},
      personality: 'Expansionist',
      government: 'Democracy',
      taxRate: 20,
      spying: 0,
    },
  ],
  playerId: 'empire-0',
  systems: [
    {
      id: 's1',
      name: 'Sol',
      x: 0, y: 0, z: 0,
      color: '#ffdd88',
      size: 0.5,
      planets: [
        {
          id: 'p1',
          name: 'Earth',
          starId: 's1',
          orbit: 2,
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
          shield: 1,
          missileBases: 0,
          hasStargate: false,
          hasScanner: false,
          terraformLevel: 0,
          taxRate: 20,
          ecoSpending: 30,
          indSpending: 40,
          resSpending: 30,
        },
      ],
      wormholeTo: null,
      nebulaType: null,
      owner: 'empire-0',
    },
  ],
};

jest.mock('@/lib/store', () => ({
  useGameStore: jest.fn((selector) => {
    const actions = {
      setScreen: mockSetScreen,
      setPlanetSpending: jest.fn(),
      previewPlanetSpending: () => ({
        food: 6, income: 15, research: 3, production: 5, status: 'Growing',
      }),
    };
    const wrappedState = { ...mockState, ...actions };
    if (typeof selector === 'function') {
      return selector(wrappedState);
    }
    return wrappedState;
  }),
}));

describe('ColonyScreen', () => {
  beforeEach(() => {
    mockSetScreen.mockClear();
  });

  it('renders screen title', () => {
    render(<ColonyScreen />);
    expect(screen.getByTestId('colony-screen')).toBeInTheDocument();
    expect(screen.getByText(/Colonies/)).toBeInTheDocument();
  });

  it('shows back button', () => {
    render(<ColonyScreen />);
    expect(screen.getByTestId('back-btn')).toBeInTheDocument();
  });

  it('displays colony cards', () => {
    render(<ColonyScreen />);
    expect(screen.getByTestId('colony-card-p1')).toBeInTheDocument();
  });

  it('displays planet name', () => {
    render(<ColonyScreen />);
    expect(screen.getByText('Earth')).toBeInTheDocument();
  });

  it('displays population stats', () => {
    render(<ColonyScreen />);
    expect(screen.getByText('5/6')).toBeInTheDocument();
  });

  it('displays factory stats', () => {
    render(<ColonyScreen />);
    expect(screen.getByText('3/6')).toBeInTheDocument();
  });

  it('displays production value', () => {
    render(<ColonyScreen />);
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('displays income value', () => {
    render(<ColonyScreen />);
    expect(screen.getByText('15')).toBeInTheDocument();
  });

  it('displays planet details', () => {
    render(<ColonyScreen />);
    expect(screen.getByText(/Terran/)).toBeInTheDocument();
    expect(screen.getByText(/Abundant/)).toBeInTheDocument();
  });
});
