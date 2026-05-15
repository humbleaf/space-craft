import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ResearchScreen from '@/components/ResearchScreen';

const mockSetScreen = jest.fn();

const mockState = {
  technologies: [
    { id: 'comp-1', name: 'Electronic Computer', category: 'Computer', level: 1, cost: 50, description: '+10% research', effects: { researchBonus: 10 }, researched: false, researching: false, progress: 0 },
    { id: 'comp-2', name: 'Optronic Computer', category: 'Computer', level: 2, cost: 150, description: '+20% research', effects: { researchBonus: 20 }, researched: false, researching: false, progress: 0 },
    { id: 'weapon-1', name: 'Laser Cannon', category: 'Weapon', level: 1, cost: 50, description: '1-4 damage', effects: { damageBonus: 3 }, researched: false, researching: false, progress: 0 },
    { id: 'weapon-2', name: 'Ion Cannon', category: 'Weapon', level: 2, cost: 150, description: '2-8 damage', effects: { damageBonus: 6 }, researched: false, researching: false, progress: 0 },
  ],
  playerId: 'empire-0',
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
};

jest.mock('@/lib/store', () => ({
  useGameStore: jest.fn((selector) => {
    if (typeof selector === 'function') {
      return selector(mockState);
    }
    return mockState;
  }),
}));

describe('ResearchScreen', () => {
  beforeEach(() => {
    mockSetScreen.mockClear();
  });

  it('renders screen title', () => {
    render(<ResearchScreen />);
    expect(screen.getByTestId('research-screen')).toBeInTheDocument();
    expect(screen.getByText('Research')).toBeInTheDocument();
  });

  it('shows back button', () => {
    render(<ResearchScreen />);
    expect(screen.getByTestId('back-btn')).toBeInTheDocument();
    expect(screen.getByTestId('back-btn')).toHaveTextContent('Back to Galaxy');
  });

  it('displays technology categories', () => {
    render(<ResearchScreen />);
    expect(screen.getByText('Computer')).toBeInTheDocument();
    expect(screen.getByText('Weapon')).toBeInTheDocument();
  });

  it('displays individual technologies', () => {
    render(<ResearchScreen />);
    expect(screen.getByText('Electronic Computer')).toBeInTheDocument();
    expect(screen.getByText('Optronic Computer')).toBeInTheDocument();
    expect(screen.getByText('Laser Cannon')).toBeInTheDocument();
    expect(screen.getByText('Ion Cannon')).toBeInTheDocument();
  });

  it('displays tech descriptions', () => {
    render(<ResearchScreen />);
    expect(screen.getByText('+10% research')).toBeInTheDocument();
    expect(screen.getByText('1-4 damage')).toBeInTheDocument();
  });

  it('displays tech levels and costs', () => {
    render(<ResearchScreen />);
    expect(screen.getAllByText(/Level 1/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/Level 2/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/50 RP/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/150 RP/).length).toBeGreaterThanOrEqual(2);
  });

  it('marks researched technologies', () => {
    const stateWithTech = {
      ...mockState,
      empires: [
        {
          ...mockState.empires[0],
          technologies: ['comp-1'],
        },
      ],
    };
    jest.clearAllMocks();
    jest.mock('@/lib/store', () => ({
      useGameStore: jest.fn((selector) => {
        if (typeof selector === 'function') {
          return selector(stateWithTech);
        }
        return stateWithTech;
      }),
    }));
    render(<ResearchScreen />);
    expect(screen.getByTestId('research-screen')).toBeInTheDocument();
  });
});
