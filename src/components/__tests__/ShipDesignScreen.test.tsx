import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ShipDesignScreen from '@/components/ShipDesignScreen';

const mockSetScreen = jest.fn();
const mockIsShipDesignAvailable = jest.fn();
const mockGetAvailableShipDesigns = jest.fn();

const mockState = {
  shipDesigns: [
    {
      id: 'scout-design',
      name: 'Scout',
      class: 'Frigate',
      role: 'Scout',
      hullPoints: 20,
      shields: 0,
      beamDefense: 20,
      missileDefense: 20,
      speed: 3,
      range: 4,
      weapons: [],
      specials: ['Scanner'],
      cost: 20,
      maintenance: 0.5,
      spaceUsed: 20,
      spaceTotal: 30,
    },
    {
      id: 'colony-design',
      name: 'Colony Ship',
      class: 'Frigate',
      role: 'Colony',
      hullPoints: 20,
      shields: 0,
      beamDefense: 10,
      missileDefense: 10,
      speed: 2,
      range: 3,
      weapons: [],
      specials: ['Colony Module'],
      cost: 100,
      maintenance: 1,
      spaceUsed: 20,
      spaceTotal: 30,
    },
    {
      id: 'fighter-design',
      name: 'Fighter',
      class: 'Frigate',
      role: 'Combat',
      hullPoints: 30,
      shields: 5,
      beamDefense: 30,
      missileDefense: 20,
      speed: 3,
      range: 3,
      weapons: [{ type: 'Laser Cannon', count: 2, damage: 3, range: 2 }],
      specials: [],
      cost: 35,
      maintenance: 0.5,
      spaceUsed: 28,
      spaceTotal: 30,
    },
  ],
  technologies: [],
};

jest.mock('@/lib/store', () => ({
  useGameStore: jest.fn((selector) => {
    const state = {
      ...mockState,
      isShipDesignAvailable: mockIsShipDesignAvailable,
      getAvailableShipDesigns: mockGetAvailableShipDesigns,
      setScreen: mockSetScreen,
    };
    if (typeof selector === 'function') {
      return selector(state);
    }
    return state;
  }),
}));

describe('ShipDesignScreen', () => {
  beforeEach(() => {
    mockSetScreen.mockClear();
    mockIsShipDesignAvailable.mockReturnValue(true);
    mockGetAvailableShipDesigns.mockReturnValue(mockState.shipDesigns);
  });

  it('renders screen title', () => {
    render(<ShipDesignScreen />);
    expect(screen.getByTestId('ship-design-screen')).toBeInTheDocument();
    expect(screen.getByText('Ship Design')).toBeInTheDocument();
  });

  it('shows back button', () => {
    render(<ShipDesignScreen />);
    expect(screen.getByTestId('back-btn')).toBeInTheDocument();
  });

  it('displays ship design cards', () => {
    render(<ShipDesignScreen />);
    expect(screen.getByTestId('design-card-scout-design')).toBeInTheDocument();
    expect(screen.getByTestId('design-card-colony-design')).toBeInTheDocument();
    expect(screen.getByTestId('design-card-fighter-design')).toBeInTheDocument();
  });

  it('displays ship names', () => {
    render(<ShipDesignScreen />);
    expect(screen.getByTestId('design-card-scout-design')).toHaveTextContent('Scout');
    expect(screen.getByTestId('design-card-colony-design')).toHaveTextContent('Colony Ship');
    expect(screen.getByTestId('design-card-fighter-design')).toHaveTextContent('Fighter');
  });

  it('displays ship classes', () => {
    render(<ShipDesignScreen />);
    expect(screen.getAllByText('Frigate').length).toBeGreaterThanOrEqual(3);
  });

  it('displays ship roles', () => {
    render(<ShipDesignScreen />);
    expect(screen.getByTestId('design-card-scout-design')).toHaveTextContent('Scout');
    expect(screen.getByTestId('design-card-colony-design')).toHaveTextContent('Colony');
    expect(screen.getByTestId('design-card-fighter-design')).toHaveTextContent('Combat');
  });

  it('displays hull points', () => {
    render(<ShipDesignScreen />);
    expect(screen.getByTestId('design-card-scout-design')).toHaveTextContent('Hull');
    expect(screen.getByTestId('design-card-fighter-design')).toHaveTextContent('30');
  });

  it('displays shield values', () => {
    render(<ShipDesignScreen />);
    expect(screen.getByTestId('design-card-scout-design')).toHaveTextContent('0');
    expect(screen.getByTestId('design-card-fighter-design')).toHaveTextContent('5');
  });

  it('displays speed and range', () => {
    render(<ShipDesignScreen />);
    expect(screen.getByTestId('design-card-scout-design')).toHaveTextContent('Speed');
    expect(screen.getByTestId('design-card-colony-design')).toHaveTextContent('2');
    expect(screen.getByTestId('design-card-fighter-design')).toHaveTextContent('3');
  });

  it('displays weapon info', () => {
    render(<ShipDesignScreen />);
    expect(screen.getByText(/2x Laser Cannon/)).toBeInTheDocument();
    expect(screen.getByText(/3 dmg/)).toBeInTheDocument();
  });

  it('displays costs', () => {
    render(<ShipDesignScreen />);
    expect(screen.getByText(/20 BC/)).toBeInTheDocument();
    expect(screen.getByText(/100 BC/)).toBeInTheDocument();
    expect(screen.getByText(/35 BC/)).toBeInTheDocument();
  });

  it('displays maintenance costs', () => {
    render(<ShipDesignScreen />);
    expect(screen.getAllByText(/0\.5 BC\/turn/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(/1 BC\/turn/)).toBeInTheDocument();
  });
});
