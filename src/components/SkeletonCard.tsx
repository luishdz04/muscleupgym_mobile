/**
 * SkeletonCard Component
 * Placeholder animado para estado de carga (sin librerías externas)
 * Muestra la estructura antes de que lleguen los datos
 */

import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Card } from 'react-native-paper';
import { colorTokens } from '../config/theme';

interface SkeletonCardProps {
  variant?: 'default' | 'user' | 'membership' | 'list';
}

// Componente de Skeleton Box animado simple
const SkeletonBox = ({ style }: { style: any }) => {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View
      style={[
        {
          backgroundColor: colorTokens.surfaceLevel3,
          opacity,
        },
        style,
      ]}
    />
  );
};

export default function SkeletonCard({ variant = 'default' }: SkeletonCardProps) {
  return (
    <Card style={styles.card}>
      <Card.Content>
        {variant === 'user' && (
          <>
            <SkeletonBox style={styles.avatar} />
            <SkeletonBox style={styles.userName} />
            <View style={styles.chipsRow}>
              <SkeletonBox style={styles.chip} />
              <SkeletonBox style={styles.chip} />
            </View>
            <SkeletonBox style={styles.infoRow} />
            <SkeletonBox style={styles.infoRow} />
            <SkeletonBox style={styles.infoRow} />
          </>
        )}

        {variant === 'membership' && (
          <>
            <SkeletonBox style={styles.title} />
            <SkeletonBox style={styles.circleProgress} />
            <SkeletonBox style={styles.detailRow} />
            <SkeletonBox style={styles.detailRow} />
          </>
        )}

        {variant === 'list' && (
          <>
            <SkeletonBox style={styles.listItem} />
            <SkeletonBox style={styles.listItem} />
            <SkeletonBox style={styles.listItem} />
          </>
        )}

        {variant === 'default' && (
          <>
            <SkeletonBox style={styles.title} />
            <SkeletonBox style={styles.line} />
            <SkeletonBox style={styles.line} />
          </>
        )}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colorTokens.surfaceLevel2,
    marginBottom: 16,
    marginHorizontal: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignSelf: 'center',
    marginBottom: 16,
  },
  userName: {
    width: 200,
    height: 24,
    borderRadius: 4,
    alignSelf: 'center',
    marginBottom: 12,
  },
  chipsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
  },
  chip: {
    width: 80,
    height: 32,
    borderRadius: 16,
  },
  infoRow: {
    width: '100%',
    height: 20,
    borderRadius: 4,
    marginBottom: 12,
  },
  title: {
    width: '60%',
    height: 24,
    borderRadius: 4,
    marginBottom: 16,
  },
  circleProgress: {
    width: 140,
    height: 140,
    borderRadius: 70,
    alignSelf: 'center',
    marginVertical: 20,
  },
  detailRow: {
    width: '100%',
    height: 16,
    borderRadius: 4,
    marginBottom: 12,
  },
  listItem: {
    width: '100%',
    height: 60,
    borderRadius: 8,
    marginBottom: 12,
  },
  line: {
    width: '100%',
    height: 16,
    borderRadius: 4,
    marginBottom: 8,
  },
});
