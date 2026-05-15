import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import FleetScreen from '@/components/FleetScreen';

const mockSetScreen = jest.fn();

const mockState = {
  ships: [],
  empires: [
    {
      id: 'empire-0',
      name: 'Human Empire',
      race: 'Human',
      color: '#3b82f6',
      credits: 100,
      bcPerTurn: 5,
      researchPoints: 5,
      planets: [],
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
};

jest.mock('@/lib/store', () => ({
  useGameStore: jest.fn((selector) => {
    if (typeof selector === 'function') {
      return selector(mockState);
    }
    return mockState;
  }),
}));

describe('FleetScreen', () => {
  beforeEach(() => {
    mockSetScreen.mockClear();
  });

  it('renders screen title', () => {
    render(<FleetScreen />);
    expect(screen.getByTestId('fleet-screen')).toBeInTheDocument();
    expect(screen.getByText('Fleet')).toBeInTheDocument();
  });

  it('shows back button', () => {
    render(<FleetScreen />);
    expect(screen.getByTestId('back-btn')).toBeInTheDocument();
  });

  it('displays empty fleet message', () => {
    render(<FleetScreen />);
    expect(screen.getByText('No ships in your fleet')).toBeInTheDocument();
    expect(screen.getByText('Build ships at the Ship Design screen first')).toBeInTheDocument();
  });
});
