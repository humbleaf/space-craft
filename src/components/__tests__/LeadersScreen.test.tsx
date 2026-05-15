import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import LeadersScreen from '@/components/LeadersScreen';

const mockSetScreen = jest.fn();

const mockState = {
  leaders: [
    {
      id: 'leader-0',
      name: 'Admiral Tarsus',
      race: 'Human',
      skills: [{ name: 'Tactics', bonus: 15 }, { name: 'Leadership', bonus: 10 }],
      assignedTo: null,
      level: 1,
      xp: 0,
    },
    {
      id: 'leader-1',
      name: 'Scientist Vance',
      race: 'Human',
      skills: [{ name: 'Research', bonus: 20 }, { name: 'Computer', bonus: 10 }],
      assignedTo: null,
      level: 1,
      xp: 0,
    },
    {
      id: 'leader-2',
      name: 'Governor Mara',
      race: 'Human',
      skills: [{ name: 'Administration', bonus: 15 }, { name: 'Farming', bonus: 10 }],
      assignedTo: null,
      level: 1,
      xp: 0,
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
      planets: [],
      ships: [],
      technologies: [],
      shipDesigns: [],
      leaders: ['leader-0', 'leader-1', 'leader-2'],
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

describe('LeadersScreen', () => {
  beforeEach(() => {
    mockSetScreen.mockClear();
  });

  it('renders screen title', () => {
    render(<LeadersScreen />);
    expect(screen.getByTestId('leaders-screen')).toBeInTheDocument();
    expect(screen.getByText('Leaders')).toBeInTheDocument();
  });

  it('shows back button', () => {
    render(<LeadersScreen />);
    expect(screen.getByTestId('back-btn')).toBeInTheDocument();
  });

  it('displays leader cards', () => {
    render(<LeadersScreen />);
    expect(screen.getByTestId('leader-card-leader-0')).toBeInTheDocument();
    expect(screen.getByTestId('leader-card-leader-1')).toBeInTheDocument();
    expect(screen.getByTestId('leader-card-leader-2')).toBeInTheDocument();
  });

  it('displays leader names', () => {
    render(<LeadersScreen />);
    expect(screen.getByText('Admiral Tarsus')).toBeInTheDocument();
    expect(screen.getByText('Scientist Vance')).toBeInTheDocument();
    expect(screen.getByText('Governor Mara')).toBeInTheDocument();
  });

  it('displays leader races', () => {
    render(<LeadersScreen />);
    // "Human" text is split across elements; verify by card presence instead
    expect(screen.getByTestId('leader-card-leader-0')).toHaveTextContent('Human');
    expect(screen.getByTestId('leader-card-leader-1')).toHaveTextContent('Human');
    expect(screen.getByTestId('leader-card-leader-2')).toHaveTextContent('Human');
  });

  it('displays leader levels', () => {
    render(<LeadersScreen />);
    expect(screen.getByTestId('leader-card-leader-0')).toHaveTextContent('Level 1');
    expect(screen.getByTestId('leader-card-leader-1')).toHaveTextContent('Level 1');
    expect(screen.getByTestId('leader-card-leader-2')).toHaveTextContent('Level 1');
  });

  it('displays skills', () => {
    render(<LeadersScreen />);
    expect(screen.getByText('Tactics')).toBeInTheDocument();
    expect(screen.getByText('Leadership')).toBeInTheDocument();
    expect(screen.getByText('Research')).toBeInTheDocument();
    expect(screen.getByText('Computer')).toBeInTheDocument();
    expect(screen.getByText('Administration')).toBeInTheDocument();
    expect(screen.getByText('Farming')).toBeInTheDocument();
  });

  it('displays skill bonuses', () => {
    render(<LeadersScreen />);
    expect(screen.getAllByText('+15%').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('+10%').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('+20%')).toBeInTheDocument();
  });

  it('displays unassigned status', () => {
    render(<LeadersScreen />);
    expect(screen.getAllByText('Unassigned').length).toBeGreaterThanOrEqual(3);
  });
});
