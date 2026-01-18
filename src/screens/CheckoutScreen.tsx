/**
 * CheckoutScreen
 *
 * Pantalla de pago para procesar renovación/activación de membresías
 * Integra Openpay para procesamiento seguro de pagos
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Text, Button, Card, Divider, Chip } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colorTokens } from '../config/theme';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import {
  tokenizeCard,
  getDeviceSessionId,
  TEST_CARDS,
  type CardData,
  type TokenResponse,
} from '../lib/openpay';
import CreditCardForm from '../components/CreditCardForm';

type RootStackParamList = {
  Checkout: {
    planId: string;
    planName: string;
    planPrice: number;
    planDuration: number;
  };
};

type CheckoutScreenRouteProp = RouteProp<RootStackParamList, 'Checkout'>;
type CheckoutScreenNavigationProp = NativeStackNavigationProp<RootStackParamList>;

export default function CheckoutScreen() {
  const { user } = useAuth();
  const navigation = useNavigation<CheckoutScreenNavigationProp>();
  const route = useRoute<CheckoutScreenRouteProp>();

  const { planId, planName, planPrice, planDuration } = route.params;

  const [cardData, setCardData] = useState<CardData | null>(null);
  const [processing, setProcessing] = useState(false);
  const [showTestCards, setShowTestCards] = useState(false);

  const handleCardDataChange = (data: CardData | null) => {
    setCardData(data);
  };

  const handlePayment = async () => {
    if (!cardData) {
      Alert.alert('Error', 'Por favor completa todos los datos de la tarjeta');
      return;
    }

    if (!user) {
      Alert.alert('Error', 'Usuario no autenticado');
      return;
    }

    setProcessing(true);

    try {
      console.log('💳 [CHECKOUT] Iniciando proceso de pago...');

      // 1. Tokenizar tarjeta con Openpay
      const tokenResponse = await tokenizeCard(cardData);
      const deviceSessionId = getDeviceSessionId();

      console.log('✅ [CHECKOUT] Token generado:', tokenResponse.id);
      console.log('📱 [CHECKOUT] Device Session ID:', deviceSessionId);

      // 2. Aquí deberías llamar a tu backend/Edge Function para procesar el cargo
      // Por ahora, simularemos el pago exitoso

      // TODO: Implementar llamada a Edge Function
      /*
      const { data: paymentData, error: paymentError } = await supabase.functions.invoke('process-payment', {
        body: {
          userId: user.id,
          planId,
          tokenId: tokenResponse.id,
          deviceSessionId,
          amount: planPrice,
        }
      });

      if (paymentError) throw paymentError;
      */

      // Simulación de pago exitoso (SOLO PARA PRUEBAS)
      await simulatePayment(tokenResponse);

      Alert.alert(
        '¡Pago Exitoso!',
        `Tu membresía "${planName}" ha sido activada correctamente.`,
        [
          {
            text: 'Ver Mi Membresía',
            onPress: () => navigation.navigate('Memberships' as never),
          },
        ]
      );
    } catch (error: any) {
      console.error('❌ [CHECKOUT] Error al procesar pago:', error);

      let errorMessage = 'No se pudo procesar el pago. Intenta de nuevo.';

      if (error.description) {
        errorMessage = error.description;
      } else if (error.message) {
        errorMessage = error.message;
      }

      Alert.alert('Error en el Pago', errorMessage);
    } finally {
      setProcessing(false);
    }
  };

  // Simulación de pago (SOLO PARA DESARROLLO)
  const simulatePayment = async (tokenResponse: TokenResponse) => {
    console.log('🔄 [CHECKOUT] Simulando pago...');

    // Simular delay de red
    await new Promise((resolve) => setTimeout(resolve, 2000));

    console.log('💳 [CHECKOUT] Token de Openpay recibido - pago validado');
    console.log('💳 [CHECKOUT] Tipo de tarjeta:', tokenResponse.card.type);
    console.log('💳 [CHECKOUT] Marca:', tokenResponse.card.brand);

    // 1. Crear membresía del usuario
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + planDuration);

    const { data: membershipData, error: membershipError } = await supabase
      .from('user_memberships')
      .insert({
        userid: user?.id,
        plan_id: planId,
        status: 'active',
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        paid_amount: planPrice,
        total_amount: planPrice,
        payment_type: 'Tarjeta',
        created_by: user?.id, // El usuario se auto-registra
      })
      .select()
      .single();

    if (membershipError) {
      console.error('❌ [CHECKOUT] Error al crear membresía:', membershipError);
      throw membershipError;
    }

    console.log('✅ [CHECKOUT] Membresía creada:', membershipData.id);

    // 2. Calcular comisiones basado en el tipo de tarjeta
    // Openpay retorna: tokenResponse.card.type = "credit" | "debit"
    // Necesitamos mapear a los valores de payment_commissions: "credito" | "debito"
    const cardType = tokenResponse.card.type.toLowerCase();
    let paymentMethodKey = 'credito'; // default

    if (cardType === 'credit') {
      paymentMethodKey = 'credito';
    } else if (cardType === 'debit') {
      paymentMethodKey = 'debito';
    }

    // Obtener la comisión desde la base de datos
    const { data: commissionData, error: commissionError } = await supabase
      .from('payment_commissions')
      .select('commission_value')
      .eq('payment_method', paymentMethodKey)
      .eq('is_active', true)
      .single();

    let commissionRate = 3.5; // default para crédito
    if (!commissionError && commissionData) {
      commissionRate = parseFloat(commissionData.commission_value);
    } else {
      console.warn('⚠️ [CHECKOUT] No se encontró comisión, usando default:', commissionRate);
    }

    const commissionAmount = (planPrice * commissionRate) / 100;

    console.log(`💰 [CHECKOUT] Método de pago: ${paymentMethodKey}`);
    console.log(`💰 [CHECKOUT] Comisión calculada: ${commissionRate}% = $${commissionAmount.toFixed(2)} MXN`);

    // 3. Crear detalle de pago con comisión
    const { data: paymentData, error: paymentError } = await supabase
      .from('membership_payment_details')
      .insert({
        membership_id: membershipData.id,
        payment_method: cardType === 'debit' ? 'Tarjeta de Débito' : 'Tarjeta de Crédito',
        amount: planPrice,
        commission_rate: commissionRate.toString(),
        commission_amount: commissionAmount.toFixed(2),
        payment_reference: `Openpay - ${tokenResponse.id}`,
        sequence_order: 1,
      })
      .select()
      .single();

    if (paymentError) {
      console.error('❌ [CHECKOUT] Error al crear detalle de pago:', paymentError);
      // No hacemos throw porque la membresía ya se creó
    } else {
      console.log('✅ [CHECKOUT] Detalle de pago registrado:', paymentData.id);
    }
  };

  const fillTestCard = (type: 'visa' | 'mastercard' | 'amex') => {
    const testCard = TEST_CARDS[type];
    const today = new Date();
    const month = String(today.getMonth() + 2).padStart(2, '0');
    const year = String(today.getFullYear() + 2).slice(-2);

    setCardData({
      card_number: testCard.number,
      holder_name: testCard.name,
      expiration_month: month,
      expiration_year: year,
      cvv2: testCard.cvv,
    });

    Alert.alert(
      'Tarjeta de Prueba Cargada',
      `Se ha cargado la tarjeta de prueba ${type.toUpperCase()}. Los datos ya están en el formulario.`
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Resumen del Plan */}
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.header}>
            <MaterialCommunityIcons
              name="cart-outline"
              size={32}
              color={colorTokens.brand}
            />
            <Text style={styles.title}>Resumen de Compra</Text>
          </View>

          <Divider style={styles.divider} />

          <View style={styles.summaryRow}>
            <Text style={styles.label}>Plan:</Text>
            <Text style={styles.value}>{planName}</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.label}>Duración:</Text>
            <Text style={styles.value}>{planDuration} días</Text>
          </View>

          <View style={styles.summaryRow}>
            <Text style={styles.label}>Usuario:</Text>
            <Text style={styles.value}>
              {user?.firstName} {user?.lastName}
            </Text>
          </View>

          <Divider style={styles.divider} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total a Pagar:</Text>
            <Text style={styles.totalValue}>
              ${planPrice.toLocaleString('es-MX', { minimumFractionDigits: 2 })} MXN
            </Text>
          </View>
        </Card.Content>
      </Card>

      {/* Formulario de Tarjeta */}
      <Card style={styles.card}>
        <Card.Content>
          <View style={styles.header}>
            <MaterialCommunityIcons
              name="credit-card-outline"
              size={28}
              color={colorTokens.brand}
            />
            <Text style={styles.title}>Datos de Pago</Text>
          </View>

          <CreditCardForm
            onCardDataChange={handleCardDataChange}
            initialHolderName={`${user?.firstName || ''} ${user?.lastName || ''}`.trim()}
          />

          {/* Tarjetas de Prueba (Solo Sandbox) */}
          <View style={styles.testCardsContainer}>
            <Button
              mode="text"
              onPress={() => setShowTestCards(!showTestCards)}
              textColor={colorTokens.info}
              compact
            >
              {showTestCards ? 'Ocultar' : 'Mostrar'} Tarjetas de Prueba (Sandbox)
            </Button>

            {showTestCards && (
              <View style={styles.testCardsGrid}>
                <Chip
                  mode="outlined"
                  icon="credit-card"
                  onPress={() => fillTestCard('visa')}
                  style={styles.testCardChip}
                  textStyle={styles.testCardText}
                >
                  Visa
                </Chip>
                <Chip
                  mode="outlined"
                  icon="credit-card"
                  onPress={() => fillTestCard('mastercard')}
                  style={styles.testCardChip}
                  textStyle={styles.testCardText}
                >
                  MasterCard
                </Chip>
                <Chip
                  mode="outlined"
                  icon="credit-card"
                  onPress={() => fillTestCard('amex')}
                  style={styles.testCardChip}
                  textStyle={styles.testCardText}
                >
                  AMEX
                </Chip>
              </View>
            )}
          </View>
        </Card.Content>
      </Card>

      {/* Botones */}
      <View style={styles.actions}>
        <Button
          mode="contained"
          onPress={handlePayment}
          disabled={!cardData || processing}
          loading={processing}
          style={styles.payButton}
          labelStyle={styles.payButtonLabel}
          buttonColor={colorTokens.brand}
          textColor={colorTokens.black}
        >
          {processing ? 'Procesando...' : 'Pagar Ahora'}
        </Button>

        <Button
          mode="text"
          onPress={() => navigation.goBack()}
          disabled={processing}
          textColor={colorTokens.textSecondary}
        >
          Cancelar
        </Button>
      </View>

      {/* Información de Seguridad */}
      <View style={styles.securityInfo}>
        <MaterialCommunityIcons
          name="information-outline"
          size={16}
          color={colorTokens.textMuted}
        />
        <Text style={styles.securityInfoText}>
          Este es un entorno de pruebas (Sandbox). Los pagos no son reales.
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
  card: {
    backgroundColor: colorTokens.surfaceLevel2,
    marginBottom: 16,
    borderRadius: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colorTokens.textPrimary,
  },
  divider: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    color: colorTokens.textSecondary,
  },
  value: {
    fontSize: 14,
    fontWeight: '600',
    color: colorTokens.textPrimary,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: colorTokens.textPrimary,
  },
  totalValue: {
    fontSize: 24,
    fontWeight: '800',
    color: colorTokens.brand,
  },
  testCardsContainer: {
    marginTop: 16,
    alignItems: 'center',
  },
  testCardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  testCardChip: {
    backgroundColor: colorTokens.surfaceLevel3,
    borderColor: colorTokens.brand,
  },
  testCardText: {
    color: colorTokens.textPrimary,
    fontSize: 12,
  },
  actions: {
    gap: 12,
    marginTop: 8,
  },
  payButton: {
    paddingVertical: 8,
    borderRadius: 12,
  },
  payButtonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  securityInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
    paddingHorizontal: 16,
  },
  securityInfoText: {
    fontSize: 12,
    color: colorTokens.textMuted,
    textAlign: 'center',
    flex: 1,
  },
});
