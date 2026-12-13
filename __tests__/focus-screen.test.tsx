import { screen } from '@testing-library/react-native';

import { renderWithTheme } from '@/test-utils';

import FocusScreen from '../app/(tabs)/index';

describe('FocusScreen', () => {
  it('ekran başlığını gösterir', async () => {
    await renderWithTheme(<FocusScreen />);

    expect(screen.getByText('Odak')).toBeOnTheScreen();
  });
});
