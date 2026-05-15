import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import MainMenu from '@/components/MainMenu';

// Mock Zustand store
const mockStartGame = jest.fn();
jest.mock('@/lib/store', () => ({
  useGameStore: jest.fn((selector) => {
    if (typeof selector === 'function') {
      return selector({ startGame: mockStartGame });
    }
    return { startGame: mockStartGame };
  }),
}));

describe('MainMenu', () => {
  beforeEach(() => {
    mockStartGame.mockClear();
  });

  it('renders game title', () => {
    render(<MainMenu />);
    expect(screen.getByTestId('game-title')).toHaveTextContent('M3');
    expect(screen.getByText('MASTERS OF ORION II')).toBeInTheDocument();
  });

  it('has new game button', () => {
    render(<MainMenu />);
    expect(screen.getByTestId('new-game-btn')).toBeInTheDocument();
  });

  it('has load game button', () => {
    render(<MainMenu />);
    expect(screen.getByTestId('load-game-btn')).toBeInTheDocument();
  });

  it('has settings button', () => {
    render(<MainMenu />);
    expect(screen.getByTestId('settings-btn')).toBeInTheDocument();
  });

  it('clicking new game starts the game', async () => {
    render(<MainMenu />);
    fireEvent.click(screen.getByTestId('new-game-btn'));
    await waitFor(() => {
      expect(mockStartGame).toHaveBeenCalledWith('Medium', 'Normal', 4);
    });
  });

  it('has version footer', () => {
    render(<MainMenu />);
    expect(screen.getByText(/v1\.0\.0/)).toBeInTheDocument();
    expect(screen.getByText(/Next\.js \+ Three\.js/)).toBeInTheDocument();
  });
});
