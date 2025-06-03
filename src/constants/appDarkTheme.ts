import { DarkTheme } from '@react-navigation/native';

const AppDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    text: '#ffffff',
    card: '#191919',
    border: '#444859',
    primary: '#f9f9f9',
    background: '#121212',
  }
}

export default AppDarkTheme;