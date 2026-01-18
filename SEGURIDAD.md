# 🔒 Protecciones de Seguridad Implementadas

Este documento describe las medidas de seguridad implementadas en la aplicación móvil de MuscleUp Gym.

## 📱 1. Protección contra Capturas de Pantalla

**Librería**: `expo-screen-capture` (SDK 52)

### Implementación

La protección se implementa globalmente en [App.tsx](App.tsx):

```typescript
import { usePreventScreenCapture } from 'expo-screen-capture';

export default function App() {
  // Prevenir capturas de pantalla en toda la app
  usePreventScreenCapture();

  // ...resto del código
}
```

### Funcionamiento

- **iOS**:
  - ✅ Previene screenshots (iOS 13+)
  - ✅ Previene grabaciones de pantalla (iOS 11+)
  - ✅ Oculta contenido en App Switcher (vista de apps recientes)

- **Android**:
  - ✅ Previene screenshots usando `FLAG_SECURE`
  - ✅ Previene grabaciones de pantalla
  - ✅ Muestra pantalla negra en vista de apps recientes

### Casos de Uso

Esta protección es especialmente importante para:
- Información sensible de usuarios (datos personales, pagos)
- Contenido premium del gimnasio
- Rutinas y planes personalizados
- Información de membresías

---

## 🚫 2. Protección contra Copiar/Pegar

**Componente**: `SecureTextInput` (customizado)

### Implementación

Componente personalizado en [src/components/SecureTextInput.tsx](src/components/SecureTextInput.tsx) que extiende `TextInput` de React Native Paper.

```typescript
import SecureTextInput from '../components/SecureTextInput';

<SecureTextInput
  label="Email"
  value={email}
  onChangeText={setEmail}
  // ...otros props
/>
```

### Mecanismos de Protección

1. **Ocultar Menú Contextual**:
   ```typescript
   contextMenuHidden={true}
   ```
   - Previene el menú de long-press (copiar/pegar/seleccionar)

2. **Limpiar Clipboard**:
   ```typescript
   const handleFocus = async () => {
     await Clipboard.setStringAsync('');
   };
   ```
   - Limpia el portapapeles al hacer focus
   - Limpia el portapapeles al perder focus
   - Limpia el portapapeles al tocar el input

3. **Validación de Escritura**:
   ```typescript
   const handleChangeText = (text: string) => {
     const diff = Math.abs(text.length - lastValue.length);

     if (diff <= 1) {
       // Permitir solo cambios de 1 carácter (typing normal)
       onChangeText(text);
     } else {
       // Bloquear cambios de múltiples caracteres (paste)
       console.log('🚫 Paste bloqueado');
     }
   };
   ```
   - Solo permite cambios de un carácter a la vez
   - Detecta y bloquea operaciones de paste (múltiples caracteres)

### Pantallas Protegidas

Actualmente implementado en:
- ✅ [LoginScreen](src/screens/LoginScreen.tsx) - Email y Password

### Futuras Implementaciones

Considerar usar `SecureTextInput` en:
- Registro de usuarios (si se implementa en móvil)
- Cambio de contraseña
- Datos de pago
- Información sensible de perfil

---

## 🛡️ Limitaciones Conocidas

### iOS Clipboard Warning (iOS 14+)
- iOS muestra una notificación cada vez que una app accede al clipboard
- Al limpiar el clipboard (`Clipboard.setStringAsync('')`), esto puede mostrar avisos frecuentes
- Es un comportamiento del sistema, no un bug

### Android 13+ Clipboard Toast
- Android 13+ muestra un toast "Copied to clipboard" al usar `Clipboard.setString('')`
- Puede ser confuso para el usuario pero es inofensivo

### Alternativa para Producción

Si estos avisos son problemáticos, considerar:
1. Solo usar `contextMenuHidden={true}` sin limpiar clipboard
2. Usar validación de caracteres únicamente
3. Implementar limpieza de clipboard solo en campos críticos (passwords)

---

## 🔐 Mejores Prácticas Adicionales

### 1. HTTPS en todas las comunicaciones
- ✅ Supabase usa HTTPS por defecto
- ✅ Variables de entorno protegidas

### 2. Tokens seguros
- ✅ Tokens almacenados en Expo Secure Store (encriptado)
- ✅ Auto-refresh de tokens implementado

### 3. Validación del lado del servidor
- ⚠️ IMPORTANTE: Nunca confiar solo en validaciones del cliente
- Todas las operaciones críticas deben validarse en Supabase (RLS policies)

### 4. Biometric Authentication (futuro)
Considerar implementar:
- Face ID / Touch ID en iOS
- Fingerprint / Face Unlock en Android
- Librería: `expo-local-authentication`

---

## 📚 Referencias

- [Expo Screen Capture Docs](https://docs.expo.dev/versions/latest/sdk/screen-capture/)
- [React Native Security Best Practices](https://reactnative.dev/docs/security)
- [Supabase Security Guide](https://supabase.com/docs/guides/auth)

---

**Última actualización**: 2025-10-27
**Versión de la app**: 0.1.0
**Expo SDK**: 52
