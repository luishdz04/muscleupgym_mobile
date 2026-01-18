/**
 * CreditCardForm Component
 *
 * Formulario seguro para capturar datos de tarjeta de crédito/débito
 * Incluye validaciones en tiempo real y formateo automático
 */

import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { TextInput, Text, HelperText } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colorTokens } from '../config/theme';
import {
  formatCardNumber,
  validateCardNumber,
  validateExpiry,
  getCardBrand,
  type CardData,
} from '../lib/openpay';

interface CreditCardFormProps {
  onCardDataChange: (data: CardData | null) => void;
  initialHolderName?: string;
}

export default function CreditCardForm({ onCardDataChange, initialHolderName = '' }: CreditCardFormProps) {
  const [cardNumber, setCardNumber] = useState('');
  const [holderName, setHolderName] = useState(initialHolderName.toUpperCase());
  const [expiryMonth, setExpiryMonth] = useState('');
  const [expiryYear, setExpiryYear] = useState('');
  const [cvv, setCvv] = useState('');

  const [touched, setTouched] = useState({
    cardNumber: false,
    holderName: false,
    expiry: false,
    cvv: false,
  });

  // Validaciones
  const isCardNumberValid = validateCardNumber(cardNumber.replace(/\s/g, ''));
  const isHolderNameValid = holderName.trim().length >= 3;
  const isExpiryValid =
    expiryMonth.length === 2 && expiryYear.length === 2 && validateExpiry(expiryMonth, expiryYear);
  const isCvvValid = cvv.length >= 3 && cvv.length <= 4;

  const isFormValid = isCardNumberValid && isHolderNameValid && isExpiryValid && isCvvValid;

  // Actualizar datos del padre
  React.useEffect(() => {
    if (isFormValid) {
      const cardData: CardData = {
        card_number: cardNumber.replace(/\s/g, ''),
        holder_name: holderName.toUpperCase(),
        expiration_year: expiryYear,
        expiration_month: expiryMonth,
        cvv2: cvv,
      };
      onCardDataChange(cardData);
    } else {
      onCardDataChange(null);
    }
  }, [cardNumber, holderName, expiryMonth, expiryYear, cvv, isFormValid]);

  const handleCardNumberChange = (text: string) => {
    const digits = text.replace(/\D/g, '');
    if (digits.length <= 16) {
      setCardNumber(formatCardNumber(digits));
    }
  };

  const handleExpiryMonthChange = (text: string) => {
    const digits = text.replace(/\D/g, '');
    if (digits.length <= 2) {
      const month = parseInt(digits);
      if (digits === '' || (month >= 1 && month <= 12)) {
        setExpiryMonth(digits);
      }
    }
  };

  const handleExpiryYearChange = (text: string) => {
    const digits = text.replace(/\D/g, '');
    if (digits.length <= 2) {
      setExpiryYear(digits);
    }
  };

  const handleCvvChange = (text: string) => {
    const digits = text.replace(/\D/g, '');
    if (digits.length <= 4) {
      setCvv(digits);
    }
  };

  const cardBrand = getCardBrand(cardNumber);

  return (
    <View style={styles.container}>
      {/* Número de Tarjeta */}
      <View style={styles.inputWrapper}>
        <TextInput
          label="Número de Tarjeta"
          value={cardNumber}
          onChangeText={handleCardNumberChange}
          onBlur={() => setTouched({ ...touched, cardNumber: true })}
          keyboardType="numeric"
          maxLength={19}
          mode="outlined"
          style={styles.input}
          outlineColor={colorTokens.border}
          activeOutlineColor={colorTokens.brand}
          textColor={colorTokens.textPrimary}
          left={
            <TextInput.Icon
              icon="credit-card-outline"
              color={colorTokens.textSecondary}
            />
          }
          right={
            cardNumber.length > 0 && (
              <TextInput.Icon
                icon={
                  isCardNumberValid
                    ? 'check-circle'
                    : touched.cardNumber
                    ? 'alert-circle'
                    : 'credit-card'
                }
                color={
                  isCardNumberValid
                    ? colorTokens.success
                    : touched.cardNumber
                    ? colorTokens.danger
                    : colorTokens.textMuted
                }
              />
            )
          }
        />
        {cardNumber.length > 0 && (
          <Text style={styles.cardBrand}>{cardBrand}</Text>
        )}
        <HelperText
          type={touched.cardNumber && !isCardNumberValid ? 'error' : 'info'}
          visible={touched.cardNumber || cardNumber.length > 0}
          style={styles.helperText}
        >
          {touched.cardNumber && !isCardNumberValid
            ? 'Número de tarjeta inválido'
            : 'Ingresa los 16 dígitos'}
        </HelperText>
      </View>

      {/* Nombre del Titular */}
      <View style={styles.inputWrapper}>
        <TextInput
          label="Nombre del Titular"
          value={holderName}
          onChangeText={(text) => setHolderName(text.toUpperCase())}
          onBlur={() => setTouched({ ...touched, holderName: true })}
          autoCapitalize="characters"
          mode="outlined"
          style={styles.input}
          outlineColor={colorTokens.border}
          activeOutlineColor={colorTokens.brand}
          textColor={colorTokens.textPrimary}
          left={
            <TextInput.Icon
              icon="account-outline"
              color={colorTokens.textSecondary}
            />
          }
          right={
            holderName.length > 0 && (
              <TextInput.Icon
                icon={
                  isHolderNameValid
                    ? 'check-circle'
                    : touched.holderName
                    ? 'alert-circle'
                    : 'account'
                }
                color={
                  isHolderNameValid
                    ? colorTokens.success
                    : touched.holderName
                    ? colorTokens.danger
                    : colorTokens.textMuted
                }
              />
            )
          }
        />
        <HelperText
          type={touched.holderName && !isHolderNameValid ? 'error' : 'info'}
          visible={touched.holderName || holderName.length > 0}
          style={styles.helperText}
        >
          {touched.holderName && !isHolderNameValid
            ? 'Nombre debe tener al menos 3 caracteres'
            : 'Como aparece en la tarjeta'}
        </HelperText>
      </View>

      {/* Fecha de Expiración y CVV */}
      <View style={styles.row}>
        {/* Expiración */}
        <View style={[styles.inputWrapper, styles.halfWidth]}>
          <Text style={styles.label}>Fecha de Expiración</Text>
          <View style={styles.expiryRow}>
            <TextInput
              label="MM"
              value={expiryMonth}
              onChangeText={handleExpiryMonthChange}
              onBlur={() => setTouched({ ...touched, expiry: true })}
              keyboardType="numeric"
              maxLength={2}
              mode="outlined"
              style={[styles.input, styles.expiryInput]}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              placeholder="12"
            />
            <Text style={styles.slash}>/</Text>
            <TextInput
              label="AA"
              value={expiryYear}
              onChangeText={handleExpiryYearChange}
              onBlur={() => setTouched({ ...touched, expiry: true })}
              keyboardType="numeric"
              maxLength={2}
              mode="outlined"
              style={[styles.input, styles.expiryInput]}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              placeholder="25"
            />
          </View>
          <HelperText
            type={touched.expiry && !isExpiryValid ? 'error' : 'info'}
            visible={touched.expiry || expiryMonth.length > 0}
            style={styles.helperText}
          >
            {touched.expiry && !isExpiryValid ? 'Fecha inválida' : 'MM/AA'}
          </HelperText>
        </View>

        {/* CVV */}
        <View style={[styles.inputWrapper, styles.halfWidth]}>
          <TextInput
            label="CVV"
            value={cvv}
            onChangeText={handleCvvChange}
            onBlur={() => setTouched({ ...touched, cvv: true })}
            keyboardType="numeric"
            maxLength={4}
            mode="outlined"
            style={styles.input}
            outlineColor={colorTokens.border}
            activeOutlineColor={colorTokens.brand}
            textColor={colorTokens.textPrimary}
            secureTextEntry
            right={
              cvv.length > 0 && (
                <TextInput.Icon
                  icon={
                    isCvvValid
                      ? 'check-circle'
                      : touched.cvv
                      ? 'alert-circle'
                      : 'lock'
                  }
                  color={
                    isCvvValid
                      ? colorTokens.success
                      : touched.cvv
                      ? colorTokens.danger
                      : colorTokens.textMuted
                  }
                />
              )
            }
          />
          <HelperText
            type={touched.cvv && !isCvvValid ? 'error' : 'info'}
            visible={touched.cvv || cvv.length > 0}
            style={styles.helperText}
          >
            {touched.cvv && !isCvvValid ? 'CVV inválido' : '3-4 dígitos atrás'}
          </HelperText>
        </View>
      </View>

      {/* Indicador de Seguridad */}
      <View style={styles.securityBadge}>
        <MaterialCommunityIcons name="shield-check" size={16} color={colorTokens.success} />
        <Text style={styles.securityText}>
          Tus datos están protegidos con encriptación SSL
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  inputWrapper: {
    position: 'relative',
  },
  input: {
    backgroundColor: colorTokens.surfaceLevel2,
  },
  helperText: {
    color: colorTokens.textSecondary,
    fontSize: 12,
  },
  cardBrand: {
    position: 'absolute',
    top: 8,
    right: 12,
    color: colorTokens.brand,
    fontSize: 12,
    fontWeight: '600',
  },
  label: {
    color: colorTokens.textPrimary,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfWidth: {
    flex: 1,
  },
  expiryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  expiryInput: {
    flex: 1,
  },
  slash: {
    color: colorTokens.textPrimary,
    fontSize: 20,
    fontWeight: '600',
  },
  securityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: `${colorTokens.success}15`,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginTop: 8,
  },
  securityText: {
    color: colorTokens.success,
    fontSize: 12,
    fontWeight: '600',
  },
});
