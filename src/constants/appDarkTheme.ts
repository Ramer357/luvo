import { DarkTheme } from '@react-navigation/native';

const AppDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    text: '#ffffff',
    card: '#262626',
    border: '#444859',
    cardElement: '#595959',
    primary: '#f9f9f9',
    // background: '#121212',
    background: '#0d0d0d',
    // placeHolder: '#737373',
  }
}

export default AppDarkTheme;