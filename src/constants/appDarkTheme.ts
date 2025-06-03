import { DarkTheme } from '@react-navigation/native';

const AppDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    text: '#ffffff',
    card: '#191919',
    border: '#444859',
    cardElement: '#2a2a2a',
    primary: '#f9f9f9',
    background: '#121212',
  }
}

export default AppDarkTheme;