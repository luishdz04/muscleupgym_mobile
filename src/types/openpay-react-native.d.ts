/**
 * Type definitions for openpay-react-native
 * Definiciones de TypeScript para el SDK oficial de Openpay
 */

declare module 'openpay-react-native' {
  export interface CardTokenRequest {
    holder_name: string;
    cvv2: string;
    expiration_month: string;
    card_number: string;
    expiration_year: string;
    isProductionMode: boolean;
    merchantId: string;
    publicKey: string;
  }

  export interface CardTokenResponse {
    id: string;
    card: {
      card_number: string;
      holder_name: string;
      expiration_year: string;
      expiration_month: string;
      brand: string;
      type: string;
      bank_name?: string;
      bank_code?: string;
    };
    creation_date?: string;
  }

  export interface OpenpayProps {
    isProductionMode: boolean;
    merchantId: string;
    publicKey: string;
    successToken: (response: CardTokenResponse) => void;
    failToken: (error: any) => void;
    deviceSession?: (sessionId: string) => void;
    buttonText?: string;
    custom?: boolean;
    // Customización de labels
    holderNameLabel?: string;
    cardNumberLabel?: string;
    cvvLabel?: string;
    expiryDateLabel?: string;
    // Placeholders
    holderNamePlaceholder?: string;
    cardNumberPlaceholder?: string;
    cvvPlaceholder?: string;
    expiryDatePlaceholder?: string;
  }

  /**
   * Función para tokenizar tarjeta sin usar el componente visual
   */
  export function createTokenWithCard(
    request: CardTokenRequest
  ): Promise<CardTokenResponse>;

  /**
   * Componente de formulario de pago con UI incluida
   */
  export class Openpay extends React.Component<OpenpayProps> {}
}
