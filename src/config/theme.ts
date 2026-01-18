import { MD3LightTheme, MD3DarkTheme } from 'react-native-paper';

export const colorTokens = {
  // Brand colors
  brand: '#FFCC00',
  brandHover: '#e6b800',

  // Background colors
  black: '#000000',
  surfaceLevel1: '#0a0a0a',
  surfaceLevel2: '#121212',
  surfaceLevel3: '#1e1e1e',

  // Text colors
  textPrimary: '#ffffff',
  textSecondary: '#b0b0b0',
  textMuted: '#808080',
  textDisabled: '#4a4a4a',

  // Status colors
  success: '#22C55E',
  info: '#38BDF8',
  warning: '#FFCC00',
  danger: '#EF4444',

  // Utility
  white: '#ffffff',
  border: 'rgba(255, 255, 255, 0.1)',
};

/**
 * Sistema de Elevación (Shadows)
 * Niveles consistentes de profundidad visual
 */
export const shadows = {
  none: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  xlarge: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 12,
  },
};

export const theme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: colorTokens.brand,
    secondary: colorTokens.brandHover,
    background: colorTokens.black,
    surface: colorTokens.surfaceLevel2,
    error: colorTokens.danger,
    onPrimary: colorTokens.black,
    onSecondary: colorTokens.black,
    onBackground: colorTokens.textPrimary,
    onSurface: colorTokens.textPrimary,
  },
};
