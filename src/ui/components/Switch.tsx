import { Switch as RNSwitch } from 'react-native';

import { useTheme } from '../theme';

export type SwitchProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  /** Ekran okuyucu etiketi (zorunlu: kontrolün yanındaki metin otomatik bağlanmaz). */
  label: string;
  disabled?: boolean;
};

export function Switch({ value, onValueChange, label, disabled = false }: SwitchProps) {
  const { colors } = useTheme();

  return (
    <RNSwitch
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value, disabled }}
      value={value}
      onValueChange={onValueChange}
      disabled={disabled}
      trackColor={{ false: colors.border, true: colors.primary }}
      thumbColor={colors.surface}
      ios_backgroundColor={colors.border}
    />
  );
}
