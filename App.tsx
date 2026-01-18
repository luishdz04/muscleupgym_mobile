import React, { useEffect } from 'react';
import { StatusBar, View, StyleSheet, Platform } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { usePreventScreenCapture } from 'expo-screen-capture';
import * as NavigationBar from 'expo-navigation-bar';
import Toast from 'react-native-toast-message';
import { AuthProvider } from './src/contexts/AuthContext';
import AppNavigator from './src/navigation/AppNavigator';
import { theme } from './src/config/theme';
import { toastConfig } from './src/config/toastConfig';

export default function App() {
  // Prevenir capturas de pantalla en toda la app
  usePreventScreenCapture();

  // Configurar modo inmersivo en Android
  useEffect(() => {
    const setupImmersiveMode = async () => {
      if (Platform.OS === 'android') {
        try {
          // Ocultar barra de navegación (botones del sistema)
          await NavigationBar.setVisibilityAsync('hidden');

          // Configurar comportamiento: volver a ocultarse automáticamente
          await NavigationBar.setBehaviorAsync('overlay-swipe');

          // Establecer color negro de fondo
          await NavigationBar.setBackgroundColorAsync('#000000');

          // Ocultar StatusBar completamente
          StatusBar.setHidden(true, 'fade');
        } catch (error) {
          console.log('Error configurando modo inmersivo:', error);
        }
      }
    };

    setupImmersiveMode();
  }, []);

  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <AuthProvider>
          <View style={styles.container}>
            <StatusBar hidden={true} />
            <AppNavigator />
            <Toast config={toastConfig} />
          </View>
        </AuthProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
});
