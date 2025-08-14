import { View } from 'react-native';

import { useThemeColor } from '@/hooks/useThemeColor';

import PropTypes from 'prop-types';

export function ThemedView({ style, lightColor, darkColor, ...otherProps }) {
  const backgroundColor = useThemeColor({ light: lightColor, dark: darkColor }, 'background');

  return <View style={[{ backgroundColor }, style]} {...otherProps} />;
}

ThemedView.propTypes = {
  style: PropTypes.any,
  lightColor: PropTypes.string,
  darkColor: PropTypes.string,
};
