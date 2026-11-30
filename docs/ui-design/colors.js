// Campus Store — colour theme
// Built from the logo: forest green #0B3D2E + lime #9BD41F.
// Every text colour here passes WCAG AA (4.5:1) on the background it is meant for.
//
// Usage in a screen:
//   import { useAppTheme } from '../theme/colors';
//   const t = useAppTheme();
//   <View style={{ backgroundColor: t.background }}>
//     <Text style={{ color: t.text, fontFamily: fonts.bold }}>Hello</Text>
//   </View>

import { useColorScheme } from 'react-native';

// Raw brand colours (use the theme tokens below in screens, not these directly)
export const palette = {
  green900: '#06261C',
  green800: '#0B3D2E', // logo green
  green700: '#145C45',
  green100: '#E3EFE8',
  lime500: '#9BD41F', // logo lime
  lime300: '#B6E356',
  lime700: '#3F6B00',
  cream: '#F7F5EE',
  white: '#FFFFFF',
  ink: '#10241C',
};

export const lightTheme = {
  mode: 'light',

  // Screens and cards
  background: '#F7F5EE', // app background (warm off-white)
  surface: '#FFFFFF', // cards, sheets, inputs
  surfaceAlt: '#EEF2EA', // search bar, chips, "their" chat bubble
  border: '#E4E0D5', // card borders, dividers
  inputBorder: '#CFCABD',

  // Text
  text: '#10241C',
  textMuted: '#4F5F57', // secondary text, timestamps
  placeholder: '#5E6D65',
  link: '#0B3D2E',

  // Brand
  primary: '#0B3D2E', // main buttons, active tab, header
  onPrimary: '#FFFFFF', // text/icons on primary
  primaryPressed: '#06261C',
  primary700: '#145C45', // admin active nav, safety-tip text
  accent: '#9BD41F', // Sell button, unread badges, Negotiable/Active pills — a fill colour, never text on white
  accentTint: '#EEF6D9', // selected option, safety tip, photo placeholders
  onAccent: '#0B3D2E', // text/icons on accent
  accentText: '#3F6B00', // when you need "lime" as text on a light background

  // Status
  success: '#1E7A4C', // e.g. "Approved"
  warning: '#9A5B00', // e.g. "Pending approval"
  warningBg: '#FEF3C7',
  warningText: '#92400E', // "Open" report status
  danger: '#C0392B', // delete, report, errors
  onDanger: '#FFFFFF',

  // App-specific
  price: '#0B3D2E',
  soldBadge: '#4F5F57',
  chatMine: '#0B3D2E',
  chatMineText: '#FFFFFF',
  chatTheirs: '#FFFFFF', // with a border
  chatTheirsText: '#10241C',
  sellButton: '#9BD41F',
  sellIcon: '#0B3D2E',
  tabActive: '#0B3D2E',
  tabInactive: '#4F5F57',
  statusBar: 'dark-content',
};

export const darkTheme = {
  mode: 'dark',

  background: '#08140F',
  surface: '#10211A',
  surfaceAlt: '#172E24',
  border: '#26392F',
  inputBorder: '#33483D',

  text: '#EEF3EC',
  textMuted: '#A3B3A9',
  placeholder: '#8FA096',
  link: '#B6E356',

  // In dark mode, lime becomes the main button colour
  primary: '#9BD41F',
  onPrimary: '#08140F',
  primaryPressed: '#B6E356',
  primary700: '#B6E356',
  accent: '#9BD41F',
  onAccent: '#08140F',
  accentTint: '#1F3A12',
  accentText: '#B6E356',

  success: '#6BD69A',
  warning: '#F2B84B',
  warningBg: '#3A2A08',
  warningText: '#F2B84B',
  danger: '#FF7A6E',
  onDanger: '#08140F',

  price: '#B6E356',
  soldBadge: '#A3B3A9',
  chatMine: '#9BD41F',
  chatMineText: '#08140F',
  chatTheirs: '#172E24',
  chatTheirsText: '#EEF3EC',
  sellButton: '#9BD41F',
  sellIcon: '#08140F',
  tabActive: '#9BD41F',
  tabInactive: '#A3B3A9',
  statusBar: 'light-content',
};

// Font names match the .ttf files in /fonts (Space Grotesk, the logo's font)
export const fonts = {
  bold: 'SpaceGrotesk-Bold', // headings, buttons, prices
  medium: 'SpaceGrotesk-Medium', // labels, tabs (use for 600 weights too)
  regular: 'SpaceGrotesk-Regular', // body text
};

// Picks the light or dark theme from the phone's setting
export function useAppTheme() {
  const scheme = useColorScheme();
  return scheme === 'dark' ? darkTheme : lightTheme;
}
