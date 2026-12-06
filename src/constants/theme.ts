/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#17213A',
    background: '#F7F8FC',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E9ECFF',
    textSecondary: '#6F7892',
  },
  dark: {
    text: '#F7F8FC',
    background: '#111522',
    backgroundElement: '#1B2132',
    backgroundSelected: '#2E3868',
    textSecondary: '#A8B0C7',
  },
} as const;

export const Brand = {
  primary: '#5865E8',
  secondary: '#8A7CF8',
  mint: '#49BFA4',
  amber: '#F3AE4B',
  coral: '#EF7A72',
  border: '#E7EAF2',
  softPrimary: '#EEF0FF',
  softMint: '#E8F8F4',
  softAmber: '#FFF5E5',
  softCoral: '#FFF0EF',
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
