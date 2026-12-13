import { fireEvent, screen } from '@testing-library/react-native';
import * as Haptics from 'expo-haptics';

import { renderWithTheme } from '@/test-utils';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  IconButton,
  lightColors,
  ProgressRing,
  Sheet,
  Text,
  type ButtonVariant,
} from '@/ui';

jest.mock('expo-haptics');

const impactAsync = jest.mocked(Haptics.impactAsync);

beforeEach(() => {
  impactAsync.mockReset();
  impactAsync.mockResolvedValue(undefined);
});

describe('Button', () => {
  it('basınca onPress çağrılır ve haptic tetiklenir', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Button title="Başlat" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Başlat' }));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(impactAsync).toHaveBeenCalledTimes(1);
    expect(impactAsync).toHaveBeenCalledWith(Haptics.ImpactFeedbackStyle.Light);
  });

  it('disabled iken ne onPress ne haptic çağrılır', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Button title="Başlat" onPress={onPress} disabled />);

    await fireEvent.press(screen.getByRole('button', { name: 'Başlat' }));

    expect(onPress).not.toHaveBeenCalled();
    expect(impactAsync).not.toHaveBeenCalled();
  });

  it('haptic={false} iken onPress çağrılır ama haptic tetiklenmez', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Button title="Başlat" onPress={onPress} haptic={false} />);

    await fireEvent.press(screen.getByRole('button', { name: 'Başlat' }));

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(impactAsync).not.toHaveBeenCalled();
  });

  it('accessibilityState.disabled, disabled prop değerini yansıtır', async () => {
    await renderWithTheme(
      <>
        <Button title="Etkin" onPress={jest.fn()} />
        <Button title="Pasif" onPress={jest.fn()} disabled />
      </>,
    );

    expect(screen.getByRole('button', { name: 'Etkin' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Pasif' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Pasif' }).props.accessibilityState).toEqual({
      disabled: true,
    });
  });

  it.each<[ButtonVariant, string | undefined]>([
    ['primary', lightColors.primary],
    ['secondary', lightColors.surface],
    ['ghost', undefined],
  ])('%s varyantının zemin rengi %p olur', async (variant, backgroundColor) => {
    await renderWithTheme(<Button title="Kaydet" onPress={jest.fn()} variant={variant} />);

    expect(screen.getByRole('button', { name: 'Kaydet' })).toHaveStyle({ backgroundColor });
  });
});

describe('Card', () => {
  it('onPress verilince buton rolü alır ve basınca onPress çağrılır', async () => {
    const onPress = jest.fn();
    await renderWithTheme(
      <Card onPress={onPress}>
        <Text>Kart içeriği</Text>
      </Card>,
    );

    await fireEvent.press(screen.getByRole('button'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('onPress verilmeyince buton rolü olmadan içeriği gösterir', async () => {
    await renderWithTheme(
      <Card>
        <Text>Kart içeriği</Text>
      </Card>,
    );

    expect(screen.getByText('Kart içeriği')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('IconButton', () => {
  it('accessibilityLabel ile bulunur ve basınca onPress çağrılır', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<IconButton name="add" accessibilityLabel="Ekle" onPress={onPress} />);

    await fireEvent.press(screen.getByLabelText('Ekle'));

    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('disabled iken onPress çağrılmaz', async () => {
    const onPress = jest.fn();
    await renderWithTheme(
      <IconButton name="add" accessibilityLabel="Ekle" onPress={onPress} disabled />,
    );

    await fireEvent.press(screen.getByLabelText('Ekle'));

    expect(onPress).not.toHaveBeenCalled();
    expect(screen.getByLabelText('Ekle')).toBeDisabled();
  });
});

describe('Chip', () => {
  it('selected durumunu accessibilityState ile bildirir', async () => {
    await renderWithTheme(
      <>
        <Chip label="İş" onPress={jest.fn()} selected />
        <Chip label="Okuma" onPress={jest.fn()} />
      </>,
    );

    expect(screen.getByRole('button', { name: 'İş' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Okuma' })).not.toBeSelected();
  });

  it('basınca onPress çağrılır', async () => {
    const onPress = jest.fn();
    await renderWithTheme(<Chip label="İş" onPress={onPress} />);

    await fireEvent.press(screen.getByRole('button', { name: 'İş' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('ProgressRing', () => {
  it.each([
    [0.5, 50],
    [0, 0],
    [1, 100],
    [1.7, 100],
    [-1, 0],
  ])('progress %p için accessibilityValue.now %p olur', async (progress, now) => {
    await renderWithTheme(<ProgressRing progress={progress} />);

    expect(screen.getByRole('progressbar')).toHaveAccessibilityValue({ min: 0, max: 100, now });
  });

  it('children halkanın içinde render edilir', async () => {
    await renderWithTheme(
      <ProgressRing progress={0.25}>
        <Text>25:00</Text>
      </ProgressRing>,
    );

    expect(screen.getByText('25:00')).toBeOnTheScreen();
  });
});

describe('EmptyState', () => {
  it('title ve description gösterir', async () => {
    await renderWithTheme(
      <EmptyState icon="leaf-outline" title="Henüz alışkanlık yok" description="İlkini ekle." />,
    );

    expect(screen.getByText('Henüz alışkanlık yok')).toBeOnTheScreen();
    expect(screen.getByText('İlkini ekle.')).toBeOnTheScreen();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('action butonuna basınca onPress çağrılır', async () => {
    const onPress = jest.fn();
    await renderWithTheme(
      <EmptyState
        icon="leaf-outline"
        title="Henüz alışkanlık yok"
        action={{ title: 'Alışkanlık ekle', onPress }}
      />,
    );

    await fireEvent.press(screen.getByRole('button', { name: 'Alışkanlık ekle' }));

    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('Sheet', () => {
  it('visible=false iken içerik render edilmez', async () => {
    await renderWithTheme(
      <Sheet visible={false} onClose={jest.fn()} title="Etiket seç">
        <Text>Sheet içeriği</Text>
      </Sheet>,
    );

    expect(screen.queryByText('Etiket seç')).toBeNull();
    expect(screen.queryByText('Sheet içeriği')).toBeNull();
  });

  it('visible iken title ve children gösterilir', async () => {
    await renderWithTheme(
      <Sheet visible onClose={jest.fn()} title="Etiket seç">
        <Text>Sheet içeriği</Text>
      </Sheet>,
    );

    expect(screen.getByText('Etiket seç')).toBeOnTheScreen();
    expect(screen.getByText('Sheet içeriği')).toBeOnTheScreen();
  });

  it('karartmaya basınca onClose çağrılır', async () => {
    const onClose = jest.fn();
    await renderWithTheme(
      <Sheet visible onClose={onClose}>
        <Text>Sheet içeriği</Text>
      </Sheet>,
    );

    await fireEvent.press(screen.getByLabelText('Kapat'));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
