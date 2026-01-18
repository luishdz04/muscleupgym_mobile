/**
 * Configuración de Toast Messages
 * Diseño personalizado con el theme de MuscleUp Gym
 */

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colorTokens } from './theme';

export const toastConfig = {
  success: (props: any) => (
    <View style={styles.successContainer}>
      <MaterialCommunityIcons name="check-circle" size={24} color={colorTokens.success} />
      <View style={styles.textContainer}>
        <Text style={styles.title}>{props.text1}</Text>
        {props.text2 && <Text style={styles.subtitle}>{props.text2}</Text>}
      </View>
    </View>
  ),

  error: (props: any) => (
    <View style={styles.errorContainer}>
      <MaterialCommunityIcons name="alert-circle" size={24} color={colorTokens.danger} />
      <View style={styles.textContainer}>
        <Text style={styles.title}>{props.text1}</Text>
        {props.text2 && <Text style={styles.subtitle}>{props.text2}</Text>}
      </View>
    </View>
  ),

  info: (props: any) => (
    <View style={styles.infoContainer}>
      <MaterialCommunityIcons name="information" size={24} color={colorTokens.info} />
      <View style={styles.textContainer}>
        <Text style={styles.title}>{props.text1}</Text>
        {props.text2 && <Text style={styles.subtitle}>{props.text2}</Text>}
      </View>
    </View>
  ),

  warning: (props: any) => (
    <View style={styles.warningContainer}>
      <MaterialCommunityIcons name="alert" size={24} color={colorTokens.brand} />
      <View style={styles.textContainer}>
        <Text style={styles.title}>{props.text1}</Text>
        {props.text2 && <Text style={styles.subtitle}>{props.text2}</Text>}
      </View>
    </View>
  ),
};

const styles = StyleSheet.create({
  successContainer: {
    height: 60,
    width: '90%',
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: colorTokens.success,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  errorContainer: {
    height: 60,
    width: '90%',
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: colorTokens.danger,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  infoContainer: {
    height: 60,
    width: '90%',
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: colorTokens.info,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  warningContainer: {
    height: 60,
    width: '90%',
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: colorTokens.brand,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  textContainer: {
    marginLeft: 12,
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: colorTokens.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    marginTop: 2,
  },
});
