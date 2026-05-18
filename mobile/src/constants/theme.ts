/**
 * TODO: Legacy Expo template color map — prefer `@/shared/theme/theme` or `@/theme`.
 */
import { colors as base } from '@/shared/theme/theme';

const light = {
  text: '#18181b',
  background: '#f7f8fa',
  tint: base.accent,
  icon: '#52525b',
  tabIconDefault: '#71717a',
  tabIconSelected: '#18181b',
} as const;

const dark = {
  text: base.text,
  background: base.background,
  tint: base.accent,
  icon: base.textSecondary,
  tabIconDefault: base.tabInactive,
  tabIconSelected: base.tabActive,
} as const;

export const Colors = { light, dark };
