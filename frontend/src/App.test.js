import { fireEvent, render, screen } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({
    setTransform: jest.fn(),
    fillRect: jest.fn(),
    beginPath: jest.fn(),
    moveTo: jest.fn(),
    lineTo: jest.fn(),
    stroke: jest.fn(),
  }));
  window.requestAnimationFrame = jest.fn(() => 1);
  window.cancelAnimationFrame = jest.fn();
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('renders the TuberGuard leaf checker', () => {
  render(<App />);
  expect(
    screen.getByRole('heading', { name: /catch the signs\. protect the harvest\./i }),
  ).toBeTruthy();
  expect(screen.getByRole('button', { name: /analyze a leaf/i })).toBeTruthy();
  expect(screen.getByText(/your result will appear here/i)).toBeTruthy();
});

test('displays predictions for supported non-potato classes', async () => {
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: jest.fn(() => 'blob:leaf'),
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: jest.fn(),
  });
  jest.spyOn(global, 'fetch').mockResolvedValue({
    ok: true,
    json: async () => ({
      class: 'Pepper Bell Bacterial Spot',
      confidence: 0.91,
    }),
  });

  render(<App />);
  const image = new File(['leaf image'], 'pepper-leaf.jpg', {
    type: 'image/jpeg',
  });
  fireEvent.change(screen.getByLabelText(/choose a plant leaf image/i), {
    target: { files: [image] },
  });

  expect(await screen.findByText('Pepper Bell Bacterial Spot')).toBeTruthy();
});
