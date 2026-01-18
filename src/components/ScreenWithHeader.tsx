import React from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { colorTokens } from '../config/theme';

interface ScreenWithHeaderProps {
  children: React.ReactNode;
  ProfileMenu: React.ComponentType;
}

export default function ScreenWithHeader({ children, ProfileMenu }: ScreenWithHeaderProps) {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>
        <ProfileMenu />
      </View>
      {/* Content */}
      <View style={styles.content}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTokens.black,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colorTokens.black,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    paddingTop: 48,
    paddingBottom: 12,
    paddingHorizontal: 12,
  },
  logoContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 120,
    height: 40,
  },
  content: {
    flex: 1,
  },
});
