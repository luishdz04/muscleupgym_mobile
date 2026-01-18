/**
 * CrowdMeter Component
 * Barra visual moderna para mostrar ocupación del gimnasio
 * Inspirado en apps premium de fitness
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colorTokens, shadows } from '../config/theme';

interface CrowdMeterProps {
  currentCount: number;
  maxCapacity: number;
  percentage: number;
}

export default function CrowdMeter({ currentCount, maxCapacity, percentage }: CrowdMeterProps) {
  // Calcular cuántas barras llenar (10 barras totales)
  const totalBars = 10;
  const filledBars = Math.ceil((percentage / 100) * totalBars);

  // Determinar color según nivel
  let barColor = colorTokens.success; // Verde por defecto
  if (percentage >= 80) {
    barColor = colorTokens.danger; // Rojo si está muy lleno
  } else if (percentage >= 60) {
    barColor = colorTokens.warning; // Amarillo si está moderado
  }

  // Mensaje según ocupación
  let statusMessage = 'Excelente momento para entrenar';
  let statusIcon: any = 'check-circle';
  if (percentage >= 80) {
    statusMessage = 'Muy concurrido - Considera venir más tarde';
    statusIcon = 'alert-circle';
  } else if (percentage >= 60) {
    statusMessage = 'Ocupación moderada';
    statusIcon = 'information';
  }

  return (
    <LinearGradient
      colors={[colorTokens.surfaceLevel2, colorTokens.surfaceLevel1]}
      style={[styles.container, shadows.medium]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={[styles.iconContainer, { backgroundColor: barColor }]}>
          <MaterialCommunityIcons name="account-group" size={20} color={colorTokens.white} />
        </View>
        <Text style={styles.title}>Ocupación del Gimnasio</Text>
        <Text style={styles.liveIndicator}>● EN VIVO</Text>
      </View>

      {/* Crowd Meter Bars */}
      <View style={styles.barsContainer}>
        {Array.from({ length: totalBars }).map((_, index) => (
          <View
            key={index}
            style={[
              styles.bar,
              index < filledBars && { backgroundColor: barColor },
            ]}
          />
        ))}
      </View>

      {/* Stats Row - Solo Porcentaje */}
      <View style={styles.statsRow}>
        <View style={styles.statItemCentered}>
          <Text style={[styles.statValueLarge, { color: barColor }]}>{percentage}%</Text>
          <Text style={styles.statLabel}>Ocupación</Text>
        </View>
      </View>

      {/* Status Message */}
      <View style={styles.statusContainer}>
        <MaterialCommunityIcons name={statusIcon} size={16} color={barColor} />
        <Text style={[styles.statusMessage, { color: barColor }]}>
          {statusMessage}
        </Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colorTokens.brand,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: colorTokens.textPrimary,
    flex: 1,
  },
  liveIndicator: {
    fontSize: 10,
    fontWeight: '700',
    color: colorTokens.danger,
    letterSpacing: 0.5,
  },
  barsContainer: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 16,
  },
  bar: {
    flex: 1,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    paddingVertical: 12,
  },
  statItemCentered: {
    alignItems: 'center',
  },
  statValueLarge: {
    fontSize: 48,
    fontWeight: '800',
    color: colorTokens.textPrimary,
    letterSpacing: -1,
  },
  statLabel: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    marginTop: 4,
    fontWeight: '500',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.05)',
  },
  statusMessage: {
    fontSize: 12,
    fontWeight: '600',
  },
});
