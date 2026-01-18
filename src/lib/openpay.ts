/**
 * Openpay Client Configuration for React Native
 *
 * Implementación usando API REST directamente (sin SDK problemático)
 * Documentación: https://www.openpay.mx/docs/api/
 */

import axios from 'axios';

// Configuración de Openpay
const MERCHANT_ID = process.env.EXPO_PUBLIC_OPENPAY_MERCHANT_ID || '';
const PUBLIC_KEY = process.env.EXPO_PUBLIC_OPENPAY_PUBLIC_KEY || '';
const IS_SANDBOX = process.env.EXPO_PUBLIC_OPENPAY_SANDBOX === 'true';

const API_URL = IS_SANDBOX
  ? 'https://sandbox-api.openpay.mx/v1'
  : 'https://api.openpay.mx/v1';

// Validar credenciales
if (!MERCHANT_ID || !PUBLIC_KEY) {
  console.warn('⚠️ [OPENPAY] Credenciales no configuradas');
}

console.log(`💳 [OPENPAY] Cliente inicializado en modo: ${IS_SANDBOX ? 'SANDBOX' : 'PRODUCCIÓN'}`);

/**
 * Interfaces
 */
export interface CardData {
  card_number: string;
  holder_name: string;
  expiration_year: string;
  expiration_month: string;
  cvv2: string;
}

export interface TokenResponse {
  id: string;
  card: {
    card_number: string;
    holder_name: string;
    expiration_year: string;
    expiration_month: string;
    brand: string;
    type: string;
    bank_name?: string;
  };
}

/**
 * Tokeniza una tarjeta usando la API REST de Openpay
 */
export const tokenizeCard = async (cardData: CardData): Promise<TokenResponse> => {
  try {
    console.log('💳 [OPENPAY] Tokenizando tarjeta...');

    const authString = btoa(`${PUBLIC_KEY}:`);

    const response = await axios.post(
      `${API_URL}/${MERCHANT_ID}/tokens`,
      {
        card_number: cardData.card_number.replace(/\s/g, ''),
        holder_name: cardData.holder_name,
        expiration_year: cardData.expiration_year,
        expiration_month: cardData.expiration_month,
        cvv2: cardData.cvv2,
      },
      {
        headers: {
          'Authorization': `Basic ${authString}`,
          'Content-Type': 'application/json',
        },
      }
    );

    console.log('✅ [OPENPAY] Token creado:', response.data.id);
    return response.data;
  } catch (error: any) {
    console.error('❌ [OPENPAY] Error:', error.response?.data || error.message);
    throw new Error(error.response?.data?.description || 'Error al tokenizar tarjeta');
  }
};

/**
 * Genera Device Session ID
 */
export const getDeviceSessionId = (): string => {
  const sessionId = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
  console.log('📱 [OPENPAY] Device Session ID:', sessionId);
  return sessionId;
};

/**
 * Valida número de tarjeta (algoritmo de Luhn)
 */
export const validateCardNumber = (cardNumber: string): boolean => {
  const sanitized = cardNumber.replace(/\s/g, '');
  if (!/^\d{13,19}$/.test(sanitized)) return false;

  let sum = 0;
  let shouldDouble = false;

  for (let i = sanitized.length - 1; i >= 0; i--) {
    let digit = parseInt(sanitized[i]);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
};

/**
 * Obtiene marca de tarjeta
 */
export const getCardBrand = (cardNumber: string): string => {
  const sanitized = cardNumber.replace(/\s/g, '');
  if (/^4/.test(sanitized)) return 'Visa';
  if (/^5[1-5]/.test(sanitized)) return 'MasterCard';
  if (/^3[47]/.test(sanitized)) return 'American Express';
  if (/^6(?:011|5)/.test(sanitized)) return 'Discover';
  return 'Desconocida';
};

/**
 * Formatea número de tarjeta
 */
export const formatCardNumber = (value: string): string => {
  const sanitized = value.replace(/\D/g, '');
  const parts = sanitized.match(/.{1,4}/g) || [];
  return parts.join(' ');
};

/**
 * Valida fecha de expiración
 */
export const validateExpiry = (month: string, year: string): boolean => {
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear() % 100;
  const currentMonth = currentDate.getMonth() + 1;

  const expMonth = parseInt(month);
  const expYear = parseInt(year);

  if (expMonth < 1 || expMonth > 12) return false;
  if (expYear < currentYear) return false;
  if (expYear === currentYear && expMonth < currentMonth) return false;

  return true;
};

/**
 * Tarjetas de prueba
 */
export const TEST_CARDS = {
  visa: {
    number: '4111111111111111',
    cvv: '123',
    name: 'JUAN PEREZ',
  },
  mastercard: {
    number: '5555555555554444',
    cvv: '123',
    name: 'JUAN PEREZ',
  },
  amex: {
    number: '378282246310005',
    cvv: '1234',
    name: 'JUAN PEREZ',
  },
};

export default {
  tokenizeCard,
  getDeviceSessionId,
  validateCardNumber,
  getCardBrand,
  formatCardNumber,
  validateExpiry,
  TEST_CARDS,
};
