/**
 * PlansScreen
 *
 * Pantalla que muestra los planes de membresía disponibles
 * Solo información, sin funcionalidad de pago (temporalmente deshabilitada)
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import { Card, Text, Button, ActivityIndicator, Chip } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colorTokens } from '../config/theme';
import { supabase } from '../lib/supabase';

interface MembershipPlan {
  id: string;
  name: string;
  monthly_price: string;
  monthly_duration: number;
  description: string | null;
  is_active: boolean;
}

type NavigationProp = NativeStackNavigationProp<any>;

export default function PlansScreen() {
  const navigation = useNavigation<NavigationProp>();
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadPlans();
  }, []);

  const loadPlans = async () => {
    try {
      console.log('📋 [PLANS] Cargando planes de membresía...');

      const { data, error } = await supabase
        .from('membership_plans')
        .select('id, name, description, monthly_price, monthly_duration, is_active')
        .eq('is_active', true)
        .order('monthly_price', { ascending: true });

      if (error) throw error;

      setPlans(data || []);
      console.log(`✅ [PLANS] ${data?.length || 0} planes cargados`);
    } catch (error: any) {
      console.error('❌ [PLANS] Error al cargar planes:', error);
      Alert.alert('Error', 'No se pudieron cargar los planes disponibles');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadPlans();
  };

  const handleSelectPlan = (plan: MembershipPlan) => {
    const price = parseFloat(plan.monthly_price);
    Alert.alert(
      'Confirmar Plan',
      `¿Deseas adquirir el plan "${plan.name}" por $${price.toLocaleString('es-MX')} MXN?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Continuar',
          onPress: () => {
            navigation.navigate('Checkout', {
              planId: plan.id,
              planName: plan.name,
              planPrice: price,
              planDuration: plan.monthly_duration,
            });
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colorTokens.brand} />
        <Text style={styles.loadingText}>Cargando planes...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colorTokens.brand}
        />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <MaterialCommunityIcons
          name="trophy-variant"
          size={40}
          color={colorTokens.brand}
        />
        <Text style={styles.headerTitle}>Planes Disponibles</Text>
        <Text style={styles.headerSubtitle}>
          Consulta nuestros planes y precios
        </Text>
      </View>

      {/* Planes */}
      {plans.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Card.Content style={styles.emptyContent}>
            <MaterialCommunityIcons
              name="clipboard-alert-outline"
              size={64}
              color={colorTokens.textMuted}
            />
            <Text style={styles.emptyText}>
              No hay planes disponibles en este momento
            </Text>
          </Card.Content>
        </Card>
      ) : (
        plans.map((plan, index) => (
          <Card key={plan.id} style={styles.planCard}>
            <Card.Content>
              {/* Badge de Plan Popular */}
              {index === 1 && (
                <Chip
                  mode="flat"
                  icon="star"
                  style={styles.popularBadge}
                  textStyle={styles.popularText}
                >
                  Más Popular
                </Chip>
              )}

              {/* Nombre del Plan */}
              <Text style={styles.planName}>{plan.name}</Text>

              {/* Precio */}
              <View style={styles.priceRow}>
                <Text style={styles.priceSymbol}>$</Text>
                <Text style={styles.priceAmount}>
                  {parseFloat(plan.monthly_price).toLocaleString('es-MX')}
                </Text>
                <Text style={styles.priceCurrency}>MXN</Text>
              </View>

              {/* Duración */}
              <View style={styles.durationRow}>
                <MaterialCommunityIcons
                  name="calendar-month"
                  size={18}
                  color={colorTokens.brand}
                />
                <Text style={styles.durationText}>
                  {plan.monthly_duration} días de acceso
                </Text>
              </View>

              {/* Descripción */}
              {plan.description && (
                <Text style={styles.description}>{plan.description}</Text>
              )}

              {/* Botón de Selección - DESHABILITADO TEMPORALMENTE */}
              {/* <Button
                mode="contained"
                onPress={() => handleSelectPlan(plan)}
                style={styles.selectButton}
                labelStyle={styles.selectButtonLabel}
                buttonColor={colorTokens.brand}
                textColor={colorTokens.black}
              >
                Seleccionar Plan
              </Button> */}
            </Card.Content>
          </Card>
        ))
      )}

      {/* Info */}
      <View style={styles.infoCard}>
        <MaterialCommunityIcons
          name="information-outline"
          size={20}
          color={colorTokens.info}
        />
        <Text style={styles.infoText}>
          Información de planes disponibles. Para adquirir una membresía, acude directamente a nuestras instalaciones.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTokens.black,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colorTokens.black,
  },
  loadingText: {
    marginTop: 16,
    color: colorTokens.textSecondary,
    fontSize: 14,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colorTokens.textPrimary,
    marginTop: 12,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colorTokens.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  emptyCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 12,
  },
  emptyContent: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 14,
    color: colorTokens.textMuted,
    textAlign: 'center',
  },
  planCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  popularBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colorTokens.brand,
    marginBottom: 12,
  },
  popularText: {
    color: colorTokens.black,
    fontWeight: '700',
    fontSize: 12,
  },
  planName: {
    fontSize: 22,
    fontWeight: '800',
    color: colorTokens.textPrimary,
    marginBottom: 8,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 12,
  },
  priceSymbol: {
    fontSize: 20,
    fontWeight: '700',
    color: colorTokens.brand,
  },
  priceAmount: {
    fontSize: 36,
    fontWeight: '800',
    color: colorTokens.brand,
    marginLeft: 4,
  },
  priceCurrency: {
    fontSize: 16,
    fontWeight: '600',
    color: colorTokens.brand,
    marginLeft: 8,
  },
  durationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  durationText: {
    fontSize: 14,
    color: colorTokens.textSecondary,
    fontWeight: '500',
  },
  description: {
    fontSize: 14,
    color: colorTokens.textSecondary,
    marginBottom: 16,
    lineHeight: 20,
  },
  benefitsContainer: {
    gap: 8,
    marginBottom: 16,
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  benefitText: {
    fontSize: 14,
    color: colorTokens.textPrimary,
    flex: 1,
  },
  visitsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    padding: 12,
    backgroundColor: `${colorTokens.info}15`,
    borderRadius: 8,
  },
  visitsText: {
    fontSize: 14,
    color: colorTokens.info,
    fontWeight: '600',
  },
  selectButton: {
    paddingVertical: 8,
    borderRadius: 12,
    marginTop: 8,
  },
  selectButtonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: `${colorTokens.info}15`,
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    color: colorTokens.info,
    lineHeight: 18,
  },
});
