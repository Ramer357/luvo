import { DefaultTheme } from '@react-navigation/native';

const AppLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    text: '#000000',
    card: '#cccccc',
    border: '#9F9F9F',
    primary: '#333333',
    cardElement: '#a6a6a6',
    background: '#ffffff',
  }
}

export default AppLightTheme;