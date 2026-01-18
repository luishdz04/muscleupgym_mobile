/**
 * Haptic Feedback Utility
 * Proporciona feedback táctil en interacciones para mejor UX
 */

import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Feedback ligero para taps normales (botones, tabs)
 */
export const lightHaptic = () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }
};

/**
 * Feedback medio para selecciones importantes
 */
export const mediumHaptic = () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }
};

/**
 * Feedback fuerte para acciones críticas
 */
export const heavyHaptic = () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  }
};

/**
 * Feedback de éxito (login exitoso, pago completado)
 */
export const successHaptic = () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }
};

/**
 * Feedback de advertencia
 */
export const warningHaptic = () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  }
};

/**
 * Feedback de error
 */
export const errorHaptic = () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  }
};

/**
 * Feedback de selección (para listas, switches)
 */
export const selectionHaptic = () => {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    Haptics.selectionAsync();
  }
};
