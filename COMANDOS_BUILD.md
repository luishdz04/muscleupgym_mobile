# 📦 Comandos de Build - MuscleUp Gym Mobile

Guía rápida de comandos para compilar y distribuir la APK.

---

## 🚀 Compilar APK (Preview)

Para generar un APK y descargarlo localmente:

```bash
cd "C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym-mobile"
eas build --platform android --profile preview
```

**Tiempo estimado**: 10-15 minutos
**Resultado**: APK descargable desde el link que te da EAS

---

## 📱 Compilar para Google Play Store (Producción)

Para generar un AAB (App Bundle) para subir a Google Play:

```bash
eas build --platform android --profile production
```

**Nota**: Esto genera un `.aab` en lugar de `.apk`

---

## 🔐 Login en EAS (Solo primera vez)

Si aún no has iniciado sesión:

```bash
eas login
```

Usa tu cuenta de Expo (https://expo.dev)

---

## 📋 Ver Estado de Builds

Para ver el historial de builds:

```bash
eas build:list
```

---

## 🔄 Proceso Completo (Paso a Paso)

### 1. Hacer cambios en el código
Edita archivos, agrega features, corrige bugs, etc.

### 2. Actualizar versión en `app.json`
```json
{
  "expo": {
    "version": "1.0.2",  // ← Incrementar
    "android": {
      "versionCode": 3   // ← Incrementar
    }
  }
}
```

**IMPORTANTE**:
- `version`: Para usuarios (1.0.0, 1.0.1, 1.1.0, 2.0.0)
- `versionCode`: Número entero que siempre incrementa (1, 2, 3, 4...)

### 3. Compilar
```bash
eas build --platform android --profile preview
```

### 4. Descargar APK
Cuando termine, abre el link que te da y descarga el APK.

### 5. Instalar en dispositivos
Copia el APK a los teléfonos Android y ábrelo para instalar.

---

## ⚡ Desarrollo Local (Sin compilar)

Para probar cambios SIN compilar APK:

```bash
npm start
```

Luego escanea el QR con **Expo Go** en tu celular.

**Ventaja**: Cambios instantáneos
**Desventaja**: Requiere Expo Go instalado y conexión a la misma red WiFi

---

## 🆚 ¿Cuándo Compilar vs Desarrollo Local?

### 📱 Desarrollo Local (`npm start`)
✅ Cambios rápidos de UI
✅ Pruebas de funcionalidad
✅ Debugging
✅ No necesitas compilar cada vez
❌ Requiere Expo Go
❌ Requiere misma red WiFi

### 📦 Compilar APK (`eas build`)
✅ App standalone (sin Expo Go)
✅ Distribuir a usuarios finales
✅ Probar funcionalidades nativas
✅ Versión final para producción
❌ Tarda 10-15 minutos
❌ Solo para cambios importantes

---

## 📝 ¿Cada cambio requiere compilar?

**NO**, solo compila cuando:

### ✅ Sí necesitas compilar:
- Cambios en plugins (`app.json`)
- Cambios en dependencias nativas
- Cambios en permisos de Android
- Versión para distribución/producción
- Cambios en configuración de build (`eas.json`)
- Cambios en íconos/splash screen
- **Cuando quieras una APK para compartir/instalar**

### ❌ NO necesitas compilar:
- Cambios en código JavaScript/TypeScript
- Cambios en componentes de UI
- Cambios en estilos/colores
- Cambios en lógica de negocio
- Fixes de bugs en código
- **Usa `npm start` y Expo Go para estos casos**

---

## 🔧 Comandos de Desarrollo

```bash
# Iniciar servidor de desarrollo
npm start

# Iniciar y limpiar caché
npm start --clear

# Solo para Android
npm run android

# Ver logs en tiempo real
npx react-native log-android
```

---

## 📊 Flujo de Trabajo Recomendado

```
1. Hacer cambios en código
   ↓
2. Probar con `npm start` + Expo Go
   ↓
3. Iterar hasta que funcione
   ↓
4. Incrementar versión en app.json
   ↓
5. Compilar APK con `eas build`
   ↓
6. Descargar e instalar
   ↓
7. Probar versión final
```

---

## 🎯 Ejemplo Práctico

**Caso 1: Cambiar color de un botón**
```bash
# 1. Editar código
# 2. Probar con npm start
npm start
# ✅ NO compilar, solo refrescar en Expo Go
```

**Caso 2: Actualizar logo**
```bash
# 1. Cambiar imagen en assets/images/
# 2. Incrementar versión en app.json
# 3. Compilar nuevo APK
eas build --platform android --profile preview
# ✅ SÍ compilar porque es un asset nativo
```

**Caso 3: Agregar nueva pantalla**
```bash
# 1. Crear pantalla nueva
# 2. Probar con npm start
npm start
# 3. Cuando esté lista, compilar
eas build --platform android --profile preview
# ⚠️ Opcional compilar, pero usa npm start para desarrollo
```

---

## ⚙️ Perfiles de Build (eas.json)

### `preview` (Para probar)
- Genera: APK
- Uso: Instalación directa en dispositivos
- Comando: `eas build --platform android --profile preview`

### `production` (Para Play Store)
- Genera: AAB (App Bundle)
- Uso: Subir a Google Play Store
- Comando: `eas build --platform android --profile production`

### `development` (Para desarrollo)
- Genera: APK de desarrollo
- Uso: Testing interno con más logs
- Comando: `eas build --platform android --profile development`

---

## 🐛 Troubleshooting

### Error: "Invalid UUID appId"
**Solución**: EAS creará el proyecto automáticamente, solo acepta con `Y`

### Error: "eas.json is not valid"
**Solución**: Verifica la sintaxis JSON en `eas.json`

### Error: "Failed to read app config"
**Solución**: Verifica que `app.json` esté bien formado

### Build tarda mucho
**Normal**: 10-15 minutos es el tiempo esperado en la nube de EAS

### APK no instala en el celular
**Solución**: Activa "Instalar apps desconocidas" en configuración de Android

---

## 📞 Links Útiles

- **EAS Dashboard**: https://expo.dev/accounts/luishdz04/projects/muscleup-gym-mobile
- **Documentación EAS Build**: https://docs.expo.dev/build/introduction/
- **Expo Status**: https://status.expo.dev/

---

**Última actualización**: 2025-10-28
**Versión actual**: 1.0.1 (versionCode: 2)
