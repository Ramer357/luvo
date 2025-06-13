import 'react-native';

declare module '@react-navigation/native' {
  export type ExtendedTheme = {
    dark: boolean;
    colors: {
      primary: string;
      background: string;
      card: string;
      text: string;
      border: string;
      notification: string;
      cardElement: string; // ✅ Custom addition
    };
  };

  export function useTheme(): ExtendedTheme;
}