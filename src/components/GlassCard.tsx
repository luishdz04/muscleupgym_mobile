/**
 * GlassCard Component
 * Card con efecto glassmorphism (sin blur nativo)
 * Versión simplificada con transparencia y gradientes
 */

import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colorTokens, shadows } from '../config/theme';

interface GlassCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export default function GlassCard({
  children,
  style
}: GlassCardProps) {
  return (
    <LinearGradient
      colors={[
        'rgba(18, 18, 18, 0.95)',
        'rgba(30, 30, 30, 0.85)'
      ]}
      style={[styles.container, shadows.large, style]}
    >
      <View style={styles.content}>
        {children}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  content: {
    padding: 16,
  },
});
