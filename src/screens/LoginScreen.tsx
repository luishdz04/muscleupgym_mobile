import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Linking,
} from 'react-native';
import { TextInput, Button, Text, ActivityIndicator, Portal, Dialog } from 'react-native-paper';
import Toast from 'react-native-toast-message';
import { useAuth } from '../contexts/AuthContext';
import { colorTokens } from '../config/theme';
import SecureTextInput from '../components/SecureTextInput';
import { lightHaptic, successHaptic, errorHaptic } from '../utils/haptics';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotPasswordDialog, setShowForgotPasswordDialog] = useState(false);
  const { signIn } = useAuth();

  const handleLogin = async () => {
    if (!email || !password) {
      errorHaptic();
      Toast.show({
        type: 'error',
        text1: 'Campos requeridos',
        text2: 'Por favor ingresa email y contraseña',
      });
      return;
    }

    lightHaptic();
    setLoading(true);
    try {
      await signIn(email, password);
      successHaptic();
      Toast.show({
        type: 'success',
        text1: '¡Bienvenido!',
        text2: 'Inicio de sesión exitoso',
      });
    } catch (error: any) {
      errorHaptic();
      Toast.show({
        type: 'error',
        text1: 'Error de inicio de sesión',
        text2: error.message || 'Credenciales inválidas',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    lightHaptic();
    const url = 'https://muscleupgym.fitness/registro';
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        errorHaptic();
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'No se pudo abrir el navegador',
        });
      }
    } catch (error) {
      errorHaptic();
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'No se pudo abrir el enlace de registro',
      });
    }
  };

  const handleForgotPassword = async () => {
    lightHaptic();
    const url = 'https://muscleupgym.fitness/login';
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
        setShowForgotPasswordDialog(false);
      } else {
        errorHaptic();
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: 'No se pudo abrir el navegador',
        });
      }
    } catch (error) {
      errorHaptic();
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'No se pudo abrir el enlace',
      });
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Image
            source={require('../../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.tagline}>Tu salud y bienestar son nuestra misión</Text>
          <Text style={styles.subtitle}>Bienvenido de vuelta</Text>
        </View>

        <View style={styles.form}>
          <SecureTextInput
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            mode="outlined"
            style={styles.input}
            theme={{ colors: { primary: colorTokens.brand } }}
            left={<TextInput.Icon icon="email" />}
            disabled={loading}
          />

          <SecureTextInput
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            mode="outlined"
            style={styles.input}
            theme={{ colors: { primary: colorTokens.brand } }}
            left={<TextInput.Icon icon="lock" />}
            right={
              <TextInput.Icon
                icon={showPassword ? 'eye-off' : 'eye'}
                onPress={() => setShowPassword(!showPassword)}
              />
            }
            disabled={loading}
          />

          <Button
            mode="contained"
            onPress={handleLogin}
            style={styles.button}
            contentStyle={styles.buttonContent}
            labelStyle={styles.buttonLabel}
            disabled={loading}
          >
            {loading ? <ActivityIndicator color={colorTokens.black} /> : 'Iniciar Sesión'}
          </Button>

          <Button
            mode="text"
            onPress={() => setShowForgotPasswordDialog(true)}
            style={styles.forgotButton}
            labelStyle={styles.forgotButtonLabel}
            disabled={loading}
          >
            ¿Olvidaste tu contraseña?
          </Button>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>¿No tienes cuenta?</Text>
          <Button
            mode="text"
            onPress={handleRegister}
            style={styles.registerButton}
            labelStyle={styles.registerButtonLabel}
            disabled={loading}
          >
            Regístrate aquí
          </Button>
        </View>
      </ScrollView>

      <Portal>
        <Dialog
          visible={showForgotPasswordDialog}
          onDismiss={() => setShowForgotPasswordDialog(false)}
          style={styles.dialog}
        >
          <Dialog.Title style={styles.dialogTitle}>
            Recuperar Contraseña
          </Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogText}>
              Para recuperar tu contraseña, por favor visita nuestro sitio web.
            </Text>
            <Text style={styles.dialogTextSecondary}>
              Serás redirigido al sitio web donde podrás solicitar el restablecimiento de tu contraseña.
            </Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              onPress={() => setShowForgotPasswordDialog(false)}
              labelStyle={styles.dialogCancelButton}
            >
              Cancelar
            </Button>
            <Button
              onPress={handleForgotPassword}
              labelStyle={styles.dialogConfirmButton}
            >
              Ir al sitio web
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTokens.black,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 48,
  },
  logo: {
    width: 200,
    height: 200,
    marginBottom: 16,
  },
  tagline: {
    fontSize: 16,
    color: colorTokens.brand,
    textAlign: 'center',
    marginBottom: 8,
    fontWeight: '500',
  },
  subtitle: {
    fontSize: 16,
    color: colorTokens.textSecondary,
    marginTop: 8,
  },
  form: {
    width: '100%',
    marginBottom: 24,
  },
  input: {
    marginBottom: 16,
    backgroundColor: colorTokens.surfaceLevel2,
  },
  button: {
    marginTop: 16,
    backgroundColor: colorTokens.brand,
  },
  buttonContent: {
    paddingVertical: 8,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colorTokens.black,
  },
  footer: {
    alignItems: 'center',
    marginTop: 24,
  },
  footerText: {
    color: colorTokens.textSecondary,
    textAlign: 'center',
    fontSize: 14,
    marginBottom: 8,
  },
  registerButton: {
    marginTop: 4,
  },
  registerButtonLabel: {
    color: colorTokens.brand,
    fontSize: 16,
    fontWeight: '600',
  },
  forgotButton: {
    marginTop: 8,
    alignSelf: 'center',
  },
  forgotButtonLabel: {
    color: colorTokens.textSecondary,
    fontSize: 14,
  },
  dialog: {
    backgroundColor: colorTokens.surfaceLevel2,
  },
  dialogTitle: {
    color: colorTokens.textPrimary,
    fontSize: 20,
    fontWeight: 'bold',
  },
  dialogText: {
    color: colorTokens.textPrimary,
    fontSize: 16,
    marginBottom: 12,
  },
  dialogTextSecondary: {
    color: colorTokens.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  dialogCancelButton: {
    color: colorTokens.textSecondary,
  },
  dialogConfirmButton: {
    color: colorTokens.brand,
    fontWeight: 'bold',
  },
});
