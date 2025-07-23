import { DefaultTheme } from '@react-navigation/native';

const AppLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    text: '#000000',
    card: '#e6e6e6',
    border: '#9F9F9F',
    primary: '#333333',
    cardElement: '#a6a6a6',
    background: '#ffffff',
    gray: '#666666'
    // placeHolder: '#b3b3b3',
  }
}

export default AppLightTheme;