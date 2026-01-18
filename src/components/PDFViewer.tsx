import React, { useState } from 'react';
import { View, StyleSheet, ActivityIndicator, Platform, Alert } from 'react-native';
import { WebView } from 'react-native-webview';
import { Text, IconButton, Button } from 'react-native-paper';
import * as WebBrowser from 'expo-web-browser';
import { colorTokens } from '../config/theme';

interface PDFViewerProps {
  uri: string;
  onClose: () => void;
}

export default function PDFViewer({ uri, onClose }: PDFViewerProps) {
  console.log('🎨 [PDF VIEWER] Componente renderizado');
  console.log('🎨 [PDF VIEWER] URI recibida:', uri);

  // Verificar si es un archivo local o URL remota
  const isLocalFile = uri.startsWith('file://');

  console.log('🎨 [PDF VIEWER] Es archivo local:', isLocalFile);

  // Abrir PDF en navegador externo o compartir si es local
  const openInBrowser = async () => {
    try {
      console.log('📄 [PDF VIEWER] Abriendo PDF:', uri);
      console.log('📄 [PDF VIEWER] Es archivo local:', isLocalFile);

      if (isLocalFile) {
        // Para archivos locales, compartir
        const Sharing = require('expo-sharing');
        console.log('📄 [PDF VIEWER] Verificando disponibilidad de sharing...');

        const isAvailable = await Sharing.isAvailableAsync();
        console.log('📄 [PDF VIEWER] Sharing disponible:', isAvailable);

        if (isAvailable) {
          console.log('📄 [PDF VIEWER] Compartiendo archivo:', uri);
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            dialogTitle: 'Abrir Contrato PDF',
            UTI: 'com.adobe.pdf'
          });
          console.log('✅ [PDF VIEWER] Archivo compartido exitosamente');
        } else {
          console.log('⚠️ [PDF VIEWER] Sharing no disponible en este dispositivo');
          Alert.alert('Info', 'No se puede compartir archivos en este dispositivo. Usa la vista rápida.');
        }
      } else {
        // Para URLs remotas, abrir en navegador
        console.log('📄 [PDF VIEWER] Abriendo URL en navegador:', uri);
        await WebBrowser.openBrowserAsync(uri);
      }

      // No cerrar el modal inmediatamente si es archivo local
      // porque el usuario puede querer volver
      if (!isLocalFile) {
        onClose();
      }
    } catch (error) {
      console.error('❌ [PDF VIEWER] Error abriendo PDF:', error);
      Alert.alert('Error', `No se pudo abrir el PDF: ${error.message || error}`);
    }
  };

  // Vista simplificada - Solo opción de abrir
  console.log('🎨 [PDF VIEWER] Renderizando vista de opciones');
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Ver Contrato</Text>
        <IconButton
          icon="close"
          iconColor={colorTokens.white}
          size={24}
          onPress={onClose}
          style={styles.closeButton}
        />
      </View>

      {/* Opción única: Abrir PDF */}
      <View style={styles.optionsContainer}>
        <View style={styles.optionCard}>
          <IconButton
            icon="file-pdf-box"
            iconColor={colorTokens.brand}
            size={72}
            style={{ margin: 0 }}
          />
          <Text style={styles.optionTitle}>
            {isLocalFile ? 'Abrir Contrato PDF' : 'Abrir en Navegador'}
          </Text>
          <Text style={styles.optionDescription}>
            {isLocalFile
              ? 'El PDF se descargó correctamente. Toca el botón para abrirlo con tu visor de PDFs favorito (Adobe Reader, Chrome, etc.)'
              : 'Abre el PDF en Chrome/Safari con todas las funcionalidades'
            }
          </Text>
          <Button
            mode="contained"
            icon="open-in-new"
            onPress={() => {
              console.log('🎨 [PDF VIEWER] Usuario tocó: Abrir PDF');
              openInBrowser();
            }}
            style={[styles.optionButton, { marginTop: 24 }]}
            buttonColor={colorTokens.brand}
            textColor={colorTokens.black}
          >
            {isLocalFile ? 'Abrir PDF' : 'Abrir en Navegador'}
          </Button>
        </View>

        <Text style={styles.urlText}>Archivo: {uri.split('/').pop()}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTokens.black,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 16,
    backgroundColor: colorTokens.surfaceLevel2,
    borderBottomWidth: 1,
    borderBottomColor: colorTokens.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    flex: 1,
    textAlign: 'center',
  },
  closeButton: {
    margin: 0,
    backgroundColor: colorTokens.danger,
  },
  optionsContainer: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
    gap: 24,
  },
  optionCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colorTokens.border,
  },
  optionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginTop: 12,
    marginBottom: 8,
  },
  optionDescription: {
    fontSize: 14,
    color: colorTokens.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  optionButton: {
    marginTop: 8,
    minWidth: 200,
  },
  urlText: {
    fontSize: 12,
    color: colorTokens.textMuted,
    textAlign: 'center',
    marginTop: 16,
  },
  webview: {
    flex: 1,
    backgroundColor: colorTokens.white,
  },
  loadingContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colorTokens.black,
  },
  loadingText: {
    marginTop: 16,
    color: colorTokens.textSecondary,
    fontSize: 14,
  },
});
