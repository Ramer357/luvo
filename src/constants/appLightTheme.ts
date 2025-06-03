import { DefaultTheme } from '@react-navigation/native';

const AppLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    text: '#000000',
    card: '#f9f9f9',
    border: '#9F9F9F',
    primary: '#333333',
    cardElement: '#dadada',
    background: '#ffffff',
  }
}

export default AppLightTheme;