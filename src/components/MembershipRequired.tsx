import React from 'react';
import { View, StyleSheet, Linking, ScrollView } from 'react-native';
import { Card, Text, Button, IconButton } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colorTokens } from '../config/theme';

interface MembershipRequiredProps {
  title: string;
  description: string;
  icon?: string;
}

export default function MembershipRequired({
  title,
  description,
  icon = 'lock-outline'
}: MembershipRequiredProps) {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      <Card style={styles.card}>
        <LinearGradient
          colors={[`${colorTokens.warning}15`, colorTokens.surfaceLevel2]}
          style={styles.gradient}
        >
          <Card.Content style={styles.content}>
            {/* Icon */}
            <View style={styles.iconContainer}>
              <LinearGradient
                colors={[`${colorTokens.warning}30`, `${colorTokens.warning}10`]}
                style={styles.iconGradient}
              >
                <MaterialCommunityIcons
                  name={icon as any}
                  size={52}
                  color={colorTokens.warning}
                />
              </LinearGradient>
            </View>

            {/* Title */}
            <Text style={styles.title}>{title}</Text>

            {/* Description */}
            <Text style={styles.description}>{description}</Text>

            {/* Features List */}
            <View style={styles.featuresList}>
              <View style={styles.featureItem}>
                <MaterialCommunityIcons name="check-circle" size={18} color={colorTokens.success} />
                <Text style={styles.featureText}>Acceso a biblioteca de ejercicios</Text>
              </View>
              <View style={styles.featureItem}>
                <MaterialCommunityIcons name="check-circle" size={18} color={colorTokens.success} />
                <Text style={styles.featureText}>Rutinas personalizadas</Text>
              </View>
              <View style={styles.featureItem}>
                <MaterialCommunityIcons name="check-circle" size={18} color={colorTokens.success} />
                <Text style={styles.featureText}>Seguimiento de progreso</Text>
              </View>
              <View style={styles.featureItem}>
                <MaterialCommunityIcons name="check-circle" size={18} color={colorTokens.success} />
                <Text style={styles.featureText}>Asesoría de entrenadores</Text>
              </View>
            </View>

            {/* Contact Info Title */}
            <Text style={styles.contactTitle}>Contáctanos para Activar tu Membresía</Text>

            {/* Contact Methods */}
            <View style={styles.contactContainer}>
              {/* WhatsApp */}
              <Card
                style={styles.contactCard}
                onPress={() => Linking.openURL('https://wa.me/528661127905')}
              >
                <Card.Content style={styles.contactCardContent}>
                  <MaterialCommunityIcons name="whatsapp" size={24} color={colorTokens.success} />
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactLabel}>WhatsApp</Text>
                    <Text style={styles.contactValue}>866 112 7905</Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={18} color={colorTokens.textMuted} />
                </Card.Content>
              </Card>

              {/* Email */}
              <Card
                style={styles.contactCard}
                onPress={() => Linking.openURL('mailto:administracion@muscleupgym.fitness')}
              >
                <Card.Content style={styles.contactCardContent}>
                  <MaterialCommunityIcons name="email" size={24} color={colorTokens.info} />
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactLabel}>Email</Text>
                    <Text style={styles.contactValue} numberOfLines={1}>administracion@muscleupgym.fitness</Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={18} color={colorTokens.textMuted} />
                </Card.Content>
              </Card>

              {/* Dirección */}
              <Card
                style={styles.contactCard}
                onPress={() => Linking.openURL('https://maps.google.com/?q=MUSCLE+UP+GYM&ftid=0x868bc7097088ba89:0xb8df300649d83db7')}
              >
                <Card.Content style={styles.contactCardContent}>
                  <MaterialCommunityIcons name="map-marker" size={24} color={colorTokens.danger} />
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactLabel}>Visítanos</Text>
                    <Text style={styles.contactValue} numberOfLines={2}>
                      Francisco I. Madero 708{'\n'}
                      Col. Lindavista, San Buenaventura
                    </Text>
                  </View>
                  <MaterialCommunityIcons name="chevron-right" size={18} color={colorTokens.textMuted} />
                </Card.Content>
              </Card>
            </View>

            {/* Help Text */}
            <Text style={styles.helpText}>
              También puedes acudir directamente a nuestras instalaciones y con gusto te atenderemos
            </Text>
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
  scrollContent: {
    flexGrow: 1,
    padding: 16,
    paddingTop: 8,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: `${colorTokens.warning}40`,
    elevation: 8,
    maxWidth: 500,
    width: '100%',
    alignSelf: 'center',
  },
  gradient: {
    borderRadius: 18,
  },
  content: {
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 16,
  },
  iconGradient: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: `${colorTokens.warning}30`,
  },
  title: {
    fontSize: 22,
    fontWeight: '900',
    color: colorTokens.textPrimary,
    textAlign: 'center',
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    color: colorTokens.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  featuresList: {
    width: '100%',
    marginBottom: 20,
    gap: 10,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureText: {
    fontSize: 14,
    color: colorTokens.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  contactTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colorTokens.brand,
    textAlign: 'center',
    marginBottom: 12,
  },
  contactContainer: {
    width: '100%',
    gap: 10,
    marginBottom: 16,
  },
  contactCard: {
    backgroundColor: colorTokens.surfaceLevel3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  contactCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 10,
  },
  contactInfo: {
    flex: 1,
  },
  contactLabel: {
    fontSize: 11,
    color: colorTokens.textMuted,
    fontWeight: '600',
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  contactValue: {
    fontSize: 13,
    color: colorTokens.textPrimary,
    fontWeight: '700',
  },
  helpText: {
    fontSize: 12,
    color: colorTokens.textMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
});
