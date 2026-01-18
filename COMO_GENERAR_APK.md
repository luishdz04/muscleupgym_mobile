# 📱 Cómo Generar el APK de MuscleUp Gym

## ✅ Configuración Completada

Ya se completó la configuración inicial:
- ✅ Logo copiado a `assets/images/`
- ✅ `app.json` configurado con datos de producción
- ✅ `eas.json` creado con perfiles de build
- ✅ EAS CLI instalado globalmente

---

## 🚀 Pasos para Generar tu APK

### Paso 1: Login en Expo/EAS

Abre una terminal (PowerShell o CMD) y ejecuta:

```bash
cd "C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym-mobile"
eas login
```

**Si no tienes cuenta de Expo:**
1. Ve a https://expo.dev
2. Crea una cuenta gratuita
3. Usa ese email y password para el login

**Si ya tienes cuenta:**
- Ingresa tu email y password

---

### Paso 2: Configurar el Proyecto en EAS

```bash
eas build:configure
```

Esto actualizará tu `app.json` con el Project ID de EAS.

---

### Paso 3: Generar el APK (Build Preview)

```bash
eas build --platform android --profile preview
```

**¿Qué hace este comando?**
- Compila tu app en la nube de Expo
- Genera un APK (instalable directamente en Android)
- NO es para Google Play Store (es para distribución interna)

**Durante el proceso te preguntará:**

1. **"Would you like to automatically create an EAS project?"**
   - Responde: `Y` (Yes)

2. **"Generate a new Android Keystore?"**
   - Responde: `Y` (Yes)
   - Esto crea los certificados necesarios para firmar el APK

3. **Espera ~10-15 minutos** mientras compila en la nube

---

### Paso 4: Descargar el APK

Cuando termine, verás algo como:

```
✔ Build finished

https://expo.dev/accounts/tu-usuario/projects/muscleup-gym-mobile/builds/xxxx-xxxx-xxxx
```

**Opciones para descargar:**

1. **Desde el navegador:**
   - Abre el link que te da
   - Haz clic en "Download" para descargar el APK

2. **Desde la terminal:**
   ```bash
   eas build:list
   ```
   Te mostrará tus builds recientes con links de descarga

---

## 📲 Instalar el APK en tu Teléfono

### Opción 1: Cable USB

1. Copia el APK a tu teléfono
2. Activa "Instalar apps desconocidas" en Configuración
3. Abre el APK y toca "Instalar"

### Opción 2: QR Code

1. En el sitio de EAS Build, hay un QR code
2. Escanéalo con tu teléfono Android
3. Descarga e instala directamente

### Opción 3: Compartir por WhatsApp/Email

1. Sube el APK a Google Drive o Dropbox
2. Comparte el link
3. Descarga desde el teléfono e instala

---

## 🔄 Actualizar la App (Nuevo Build)

Cada vez que hagas cambios y quieras una nueva versión:

1. **Actualiza la versión** en `app.json`:
   ```json
   "version": "1.0.1",  // Cambiar de 1.0.0 a 1.0.1
   "versionCode": 2     // Cambiar de 1 a 2
   ```

2. **Genera nuevo build:**
   ```bash
   eas build --platform android --profile preview
   ```

3. **Desinstala la app vieja** del teléfono

4. **Instala la nueva** versión

---

## 💰 Costos y Límites

### Plan Gratuito de EAS:
- ✅ 30 builds por mes
- ✅ Suficiente para desarrollo y testing
- ✅ APK ilimitados para instalar

### Si necesitas más builds:
- 💵 $29/mes = builds ilimitados

---

## 🎯 Para Producción (Google Play Store)

Cuando quieras subir a la tienda oficial:

### 1. Generar AAB (no APK):

```bash
eas build --platform android --profile production
```

### 2. Crear cuenta de Google Play Developer:
- Costo: $25 USD (una sola vez, de por vida)
- https://play.google.com/console

### 3. Submit automático:

```bash
eas submit --platform android
```

---

## 🐛 Troubleshooting

### Error: "eas: command not found"

```bash
npm install -g eas-cli
```

### Error: "Not logged in"

```bash
eas logout
eas login
```

### Error: "Build failed"

Revisa los logs en el link del build. Usualmente es por:
- Dependencias faltantes
- Errores de TypeScript
- Configuración incorrecta en app.json

### APK no se instala en el teléfono

1. Activa "Fuentes desconocidas" o "Instalar apps desconocidas"
2. En Configuración > Seguridad o Configuración > Apps
3. Permite la instalación desde archivos

---

## 📊 Verificar el Estado del Build

```bash
# Ver todos tus builds
eas build:list

# Ver detalles de un build específico
eas build:view [BUILD_ID]

# Cancelar un build en progreso
eas build:cancel
```

---

## 🎨 Actualizar el Logo/Icono

Si necesitas cambiar el logo después:

1. Reemplaza los archivos en `assets/images/`:
   - `icon.png` (1024x1024px)
   - `adaptive-icon.png` (1024x1024px)
   - `splash.png` (1284x2778px)

2. Genera nuevo build:
   ```bash
   eas build --platform android --profile preview
   ```

---

## 📝 Información del Build Actual

- **App Name:** MuscleUp Gym
- **Package:** com.muscleupgym.mobile
- **Version:** 1.0.0
- **Version Code:** 1
- **Platform:** Android
- **Build Type:** APK (preview profile)

---

## 🔗 Links Útiles

- **Expo Dashboard:** https://expo.dev
- **EAS Build Docs:** https://docs.expo.dev/build/introduction/
- **EAS Submit Docs:** https://docs.expo.dev/submit/introduction/

---

## ✅ Checklist Final

Antes de generar el APK, verifica:

- [ ] Logo copiado correctamente
- [ ] app.json con nombre y package correcto
- [ ] Variables de entorno (.env) configuradas
- [ ] Login exitoso en EAS (`eas whoami`)
- [ ] Build profile correcto (preview para APK)

---

¡Listo! Ejecuta los comandos y en ~15 minutos tendrás tu APK descargable! 🎉
