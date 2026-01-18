import React, { useState } from 'react';
import { TextInput as RNTextInput } from 'react-native';
import { TextInput, TextInputProps } from 'react-native-paper';
import * as Clipboard from 'expo-clipboard';

interface SecureTextInputProps extends Omit<TextInputProps, 'value' | 'onChangeText'> {
  value: string;
  onChangeText: (text: string) => void;
}

/**
 * TextInput seguro que previene copiar/pegar
 * - Oculta el menú contextual (long press)
 * - Limpia el clipboard al hacer focus
 * - Valida que solo se escriba un carácter a la vez (previene paste)
 */
export default function SecureTextInput({
  value,
  onChangeText,
  ...props
}: SecureTextInputProps) {
  const [lastValue, setLastValue] = useState(value);

  const handleFocus = async () => {
    // Limpiar clipboard al hacer focus para prevenir paste
    await Clipboard.setStringAsync('');
  };

  const handleBlur = async () => {
    // Limpiar clipboard al perder focus
    await Clipboard.setStringAsync('');
  };

  const handleChangeText = (text: string) => {
    // Solo permitir cambios de un carácter a la vez (escribir)
    // Esto previene paste que cambia múltiples caracteres
    const diff = Math.abs(text.length - lastValue.length);

    if (diff <= 1) {
      setLastValue(text);
      onChangeText(text);
    } else {
      // Si el cambio es mayor a 1 carácter, es probable que sea un paste
      // No hacemos nada (bloqueamos el cambio)
      console.log('🚫 [SECURE INPUT] Paste bloqueado');
    }
  };

  const handleTouchEnd = async () => {
    // Limpiar clipboard al tocar para prevenir paste en Android
    await Clipboard.setStringAsync('');
  };

  return (
    <TextInput
      {...props}
      value={value}
      onChangeText={handleChangeText}
      onFocus={handleFocus}
      onBlur={handleBlur}
      // @ts-ignore - contextMenuHidden existe pero no está en los tipos
      contextMenuHidden={true}
      render={(innerProps) => (
        <RNTextInput
          {...innerProps}
          onTouchEnd={handleTouchEnd}
        />
      )}
    />
  );
}
