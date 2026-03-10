/**
 * Bully app theme — bright, energetic, playful
 * Primary: Bright Orange #FF7A00
 * Accent: Electric Blue #007BFF
 */

export const colors = {
  primary: '#FF7A00',
  accent: '#007BFF',
  background: '#F7F9FC',
  surface: '#FFFFFF',
  success: '#28C76F',
  warning: '#FFD166',
  error: '#E53935',
  text: '#2C2C2C',
  textSecondary: '#6B7280',
  border: '#E5E7EB',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 9999,
};

export const typography = {
  title: {
    fontSize: 24,
    fontWeight: '700' as const,
  },
  subtitle: {
    fontSize: 18,
    fontWeight: '600' as const,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
  },
  caption: {
    fontSize: 14,
    fontWeight: '400' as const,
  },
  label: {
    fontSize: 12,
    fontWeight: '600' as const,
  },
};
