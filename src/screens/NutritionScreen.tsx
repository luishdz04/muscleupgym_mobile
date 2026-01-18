/**
 * NutritionScreen
 *
 * Blog de Nutrición MUP
 * Tips, consejos y artículos sobre nutrición deportiva
 */

import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Text, Card } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colorTokens } from '../config/theme';

export default function NutritionScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <LinearGradient
        colors={[colorTokens.surfaceLevel2, colorTokens.black]}
        style={styles.header}
      >
        <MaterialCommunityIcons
          name="notebook-edit"
          size={64}
          color={colorTokens.brand}
        />
        <Text style={styles.title}>Blog Nutrición MUP</Text>
        <Text style={styles.subtitle}>
          Tips y consejos de nutrición deportiva
        </Text>
      </LinearGradient>

      {/* Coming Soon Card */}
      <Card style={styles.comingSoonCard}>
        <LinearGradient
          colors={[`${colorTokens.brand}20`, colorTokens.surfaceLevel2]}
          style={styles.cardGradient}
        >
          <Card.Content style={styles.comingSoonContent}>
            <MaterialCommunityIcons
              name="post"
              size={80}
              color={colorTokens.brand}
            />
            <Text style={styles.comingSoonTitle}>Próximamente</Text>
            <Text style={styles.comingSoonText}>
              Estamos preparando contenido exclusivo de nutrición deportiva para ti.
            </Text>
            <Text style={styles.comingSoonDescription}>
              Muy pronto encontrarás:
            </Text>

            {/* Features List */}
            <View style={styles.featuresList}>
              <View style={styles.featureItem}>
                <MaterialCommunityIcons
                  name="check-circle"
                  size={20}
                  color={colorTokens.success}
                />
                <Text style={styles.featureText}>
                  Artículos sobre nutrición deportiva
                </Text>
              </View>

              <View style={styles.featureItem}>
                <MaterialCommunityIcons
                  name="check-circle"
                  size={20}
                  color={colorTokens.success}
                />
                <Text style={styles.featureText}>
                  Tips y consejos prácticos
                </Text>
              </View>

              <View style={styles.featureItem}>
                <MaterialCommunityIcons
                  name="check-circle"
                  size={20}
                  color={colorTokens.success}
                />
                <Text style={styles.featureText}>
                  Recetas saludables y fitness
                </Text>
              </View>

              <View style={styles.featureItem}>
                <MaterialCommunityIcons
                  name="check-circle"
                  size={20}
                  color={colorTokens.success}
                />
                <Text style={styles.featureText}>
                  Guías de suplementación
                </Text>
              </View>

              <View style={styles.featureItem}>
                <MaterialCommunityIcons
                  name="check-circle"
                  size={20}
                  color={colorTokens.success}
                />
                <Text style={styles.featureText}>
                  Mitos y realidades nutricionales
                </Text>
              </View>

              <View style={styles.featureItem}>
                <MaterialCommunityIcons
                  name="check-circle"
                  size={20}
                  color={colorTokens.success}
                />
                <Text style={styles.featureText}>
                  Videos y contenido multimedia
                </Text>
              </View>
            </View>

            {/* Info Badge */}
            <View style={styles.infoBadge}>
              <MaterialCommunityIcons
                name="information"
                size={16}
                color={colorTokens.info}
              />
              <Text style={styles.infoBadgeText}>
                Blog actualizado semanalmente
              </Text>
            </View>
          </Card.Content>
        </LinearGradient>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTokens.black,
  },
  content: {
    paddingBottom: 32,
  },
  header: {
    padding: 32,
    paddingTop: 48,
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: colorTokens.brand,
    marginTop: 16,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: colorTokens.textSecondary,
    textAlign: 'center',
    marginTop: 8,
  },
  comingSoonCard: {
    marginHorizontal: 16,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 8,
    borderWidth: 2,
    borderColor: colorTokens.brand,
  },
  cardGradient: {
    borderRadius: 20,
  },
  comingSoonContent: {
    alignItems: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  comingSoonTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: colorTokens.brand,
    marginTop: 24,
    marginBottom: 16,
    textAlign: 'center',
  },
  comingSoonText: {
    fontSize: 16,
    color: colorTokens.textPrimary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  comingSoonDescription: {
    fontSize: 14,
    color: colorTokens.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: '600',
  },
  featuresList: {
    width: '100%',
    gap: 16,
    marginBottom: 32,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: `${colorTokens.success}10`,
    padding: 16,
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: colorTokens.success,
  },
  featureText: {
    flex: 1,
    fontSize: 14,
    color: colorTokens.textPrimary,
    fontWeight: '600',
    lineHeight: 20,
  },
  infoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: `${colorTokens.info}15`,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colorTokens.info,
  },
  infoBadgeText: {
    fontSize: 12,
    color: colorTokens.info,
    fontWeight: '700',
  },
});
