import { StyleSheet, Text, TextProps } from 'react-native';

import { useThemeColor } from '@/hooks/useThemeColor';

/**
 * @typedef {Object} ThemedTextProps
 * @property {object} [style]
 * @property {string} [lightColor]
 * @property {string} [darkColor]
 * @property {'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link'} [type]
 */

/**
 * @param {object} props
 * @param {object} [props.style]
 * @param {string} [props.lightColor]
 * @param {string} [props.darkColor]
 * @param {'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link'} [props.type]
 */
export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default',
  ...rest
}) {
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');

  return (
    <Text
      style={[
        { color },
        type === 'default' ? styles.default : undefined,
        type === 'title' ? styles.title : undefined,
        type === 'defaultSemiBold' ? styles.defaultSemiBold : undefined,
        type === 'subtitle' ? styles.subtitle : undefined,
        type === 'link' ? styles.link : undefined,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: {
    fontSize: 16,
    lineHeight: 24,
  },
  defaultSemiBold: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '600',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    lineHeight: 32,
  },
  subtitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  link: {
    lineHeight: 30,
    fontSize: 16,
    color: '#0a7ea4',
  },
});
