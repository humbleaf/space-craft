import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ResearchScreen from '@/components/ResearchScreen';
import type { Technology } from '@/lib/types';

const mockSetScreen = jest.fn();
const mockStartResearch = jest.fn();
const mockCancelResearch = jest.fn();

const mockTechnologies: Technology[] = [
  {
    id: 'bio-test-1',
    name: 'Genetics Alpha',
    category: 'Biology',
    level: 1,
    cost: 50,
    description: '+10% biology throughput',
    effects: {},
    researched: false,
    researching: false,
    progress: 0,
    icon: '🧬',
    prerequisites: [],
  },
  {
    id: 'bio-test-2',
    name: 'Cell Biology Beta',
    category: 'Biology',
    level: 2,
    cost: 150,
    description: '+15% biology throughput',
    effects: {},
    researched: false,
    researching: false,
    progress: 0,
    icon: '🧬',
    prerequisites: ['bio-test-1'],
  },
];

const baseMockState = {
  technologies: mockTechnologies,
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
      rpPool: 500,
      planets: [],
      ships: [],
      technologies: [] as string[],
      shipDesigns: [],
      leaders: [],
      relations: {},
      personality: 'Expansionist',
      government: 'Democracy',
      taxRate: 20,
      spying: 0,
    },
  ],
  setScreen: mockSetScreen,
  startResearch: mockStartResearch,
  cancelResearch: mockCancelResearch,
};

jest.mock('@/lib/store', () => ({
  useGameStore: jest.fn((selector: (s: typeof baseMockState) => unknown) => {
    if (typeof selector === 'function') {
      return selector(baseMockState);
    }
    return baseMockState;
  }),
}));

describe('ResearchScreen', () => {
  beforeEach(() => {
    mockSetScreen.mockClear();
    mockStartResearch.mockClear();
    mockCancelResearch.mockClear();
  });

  it('renders research shell and TechTreeView header', () => {
    render(<ResearchScreen />);
    expect(screen.getByTestId('research-screen')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Research & Technology/i })).toBeInTheDocument();
  });

  it('shows close control returning to galaxy', () => {
    render(<ResearchScreen />);
    expect(screen.getByRole('button', { name: /Close/i })).toBeInTheDocument();
  });

  it('shows branch filters including Biology', () => {
    render(<ResearchScreen />);
    expect(screen.getByRole('button', { name: /All Branches/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '🔬 Biology' })).toBeInTheDocument();
  });

  it('lists mocked technologies by name', () => {
    render(<ResearchScreen />);
    expect(screen.getByRole('button', { name: /Genetics Alpha/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Cell Biology Beta/i })).toBeInTheDocument();
  });

  it('shows RP summary chips', () => {
    render(<ResearchScreen />);
    expect(screen.getByText(/RP\/sec/i)).toBeInTheDocument();
    expect(screen.getByText(/Researched/i)).toBeInTheDocument();
  });
});
