import { View, StyleSheet, type ViewStyle } from 'react-native';
import { theme } from '@/shared/theme/theme';

const { colors } = theme;

type Props = {
  progress: number; // 0–100
  height?: number;
  /** Track behind fill */
  backgroundColor?: string;
  fillColor?: string;
  style?: ViewStyle;
};

export function ProgressBar({
  progress,
  height = 6,
  backgroundColor = colors.border,
  fillColor = colors.accent,
  style,
}: Props) {
  const clamped = Math.min(100, Math.max(0, progress));
  return (
    <View style={[styles.track, { height, backgroundColor }, style]}>
      <View
        style={[
          styles.fill,
          {
            width: `${clamped}%`,
            height,
            backgroundColor: fillColor,
            borderTopLeftRadius: height / 2,
            borderBottomLeftRadius: height / 2,
            borderTopRightRadius: clamped >= 100 ? height / 2 : 0,
            borderBottomRightRadius: clamped >= 100 ? height / 2 : 0,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});
