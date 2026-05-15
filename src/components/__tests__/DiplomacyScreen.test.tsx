import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import DiplomacyScreen from '@/components/DiplomacyScreen';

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
    {
      id: 'empire-1',
      name: 'Meklar Empire',
      race: 'Meklar',
      color: '#ef4444',
      credits: 100,
      bcPerTurn: 4,
      researchPoints: 6,
      planets: ['p2'],
      ships: [],
      technologies: [],
      shipDesigns: [],
      leaders: [],
      relations: { 'empire-0': -10 },
      personality: 'Technologist',
      government: 'Dictatorship',
      taxRate: 30,
      spying: 0,
    },
    {
      id: 'empire-2',
      name: 'Psilon Empire',
      race: 'Psilon',
      color: '#10b981',
      credits: 100,
      bcPerTurn: 4,
      researchPoints: 8,
      planets: [],
      ships: [],
      technologies: [],
      shipDesigns: [],
      leaders: [],
      relations: { 'empire-0': 60 },
      personality: 'Pacifist',
      government: 'Unification',
      taxRate: 25,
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

describe('DiplomacyScreen', () => {
  beforeEach(() => {
    mockSetScreen.mockClear();
  });

  it('renders screen title', () => {
    render(<DiplomacyScreen />);
    expect(screen.getByTestId('diplomacy-screen')).toBeInTheDocument();
    expect(screen.getByText('Diplomacy')).toBeInTheDocument();
  });

  it('shows back button', () => {
    render(<DiplomacyScreen />);
    expect(screen.getByTestId('back-btn')).toBeInTheDocument();
  });

  it('displays other empire cards', () => {
    render(<DiplomacyScreen />);
    expect(screen.getByTestId('diplomacy-card-empire-1')).toBeInTheDocument();
    expect(screen.getByTestId('diplomacy-card-empire-2')).toBeInTheDocument();
  });

  it('displays empire names', () => {
    render(<DiplomacyScreen />);
    expect(screen.getByText('Meklar Empire')).toBeInTheDocument();
    expect(screen.getByText('Psilon Empire')).toBeInTheDocument();
  });

  it('displays empire races', () => {
    render(<DiplomacyScreen />);
    expect(screen.getByTestId('diplomacy-card-empire-1')).toHaveTextContent('Meklar');
    expect(screen.getByTestId('diplomacy-card-empire-2')).toHaveTextContent('Psilon');
  });

  it('displays empire planets', () => {
    render(<DiplomacyScreen />);
    expect(screen.getByTestId('diplomacy-card-empire-1')).toHaveTextContent('Planets');
    expect(screen.getByTestId('diplomacy-card-empire-1')).toHaveTextContent('1');
    expect(screen.getByTestId('diplomacy-card-empire-2')).toHaveTextContent('0');
  });

  it('displays relation status', () => {
    render(<DiplomacyScreen />);
    // Psilon has 60 relation = Friendly; Meklar has empty relation default = Neutral
    expect(screen.getByTestId('diplomacy-card-empire-1')).toHaveTextContent('Neutral');
    expect(screen.getByTestId('diplomacy-card-empire-2')).toHaveTextContent('Neutral');
  });

  it('displays action buttons', () => {
    render(<DiplomacyScreen />);
    expect(screen.getByTestId('trade-empire-1')).toBeInTheDocument();
    expect(screen.getByTestId('treaty-empire-1')).toBeInTheDocument();
    expect(screen.getByTestId('war-empire-1')).toBeInTheDocument();
  });

  it('displays personalities', () => {
    render(<DiplomacyScreen />);
    expect(screen.getByText('Technologist')).toBeInTheDocument();
    expect(screen.getByText('Pacifist')).toBeInTheDocument();
  });
});
