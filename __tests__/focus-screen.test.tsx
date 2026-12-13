import { render, screen } from '@testing-library/react-native';

import FocusScreen from '../app/(tabs)/index';

describe('FocusScreen', () => {
  it('ekran başlığını gösterir', async () => {
    await render(<FocusScreen />);

    expect(screen.getByText('Odak')).toBeOnTheScreen();
  });
});
