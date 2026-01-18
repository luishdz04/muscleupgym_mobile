# MuscleUp Gym - Mobile App

App móvil para clientes y administradores del gimnasio MuscleUp Gym.

## 🚀 Inicio Rápido

### 1. Instalar Expo Go en tu teléfono

- **iOS**: [App Store](https://apps.apple.com/app/expo-go/id982107779)
- **Android**: [Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)

### 2. Iniciar el servidor de desarrollo

```bash
npm start
```

### 3. Escanear el código QR

- **iOS**: Abre la cámara y escanea el QR
- **Android**: Abre Expo Go y escanea el QR

## ✨ Características

### Para Clientes
- ✅ Login seguro con Supabase
- ✅ Dashboard personal
- 📊 Información de membresía
- 📱 Perfil de usuario

### Para Administradores
- ✅ Dashboard con estadísticas
- 👥 Gestión de usuarios
- 💰 Ventas y pagos
- 📊 Métricas en tiempo real

## 🛠️ Tecnologías

- React Native + Expo
- TypeScript
- Supabase (Auth + Database)
- React Navigation
- React Native Paper (Material Design)
- Expo Secure Store

## 📱 Comandos

```bash
npm start          # Iniciar en modo desarrollo
npm run android    # Abrir en Android
npm run ios        # Abrir en iOS (solo macOS)
npm run web        # Abrir en navegador
```

## 🔐 Credenciales de Prueba

**Cliente:**
- Email: cliente@test.com
- Password: [Tu contraseña]

**Admin:**
- Email: admin@muscleupgym.com
- Password: [Tu contraseña]

## 📂 Estructura del Proyecto

```
src/
├── config/         # Configuración (theme)
├── contexts/       # Context API (Auth)
├── lib/            # Librerías (Supabase)
├── navigation/     # Navegación de la app
├── screens/        # Pantallas
├── types/          # TypeScript types
└── components/     # Componentes reutilizables (próximamente)
```

## 🎨 Theme

La app usa el mismo esquema de colores que el sitio web:
- **Brand**: #FFCC00 (Amarillo)
- **Background**: #000000 (Negro)
- **Surface**: #121212, #1e1e1e
- **Text**: #ffffff, #b0b0b0

## 📝 Próximas Características

- [ ] Historial de asistencias
- [ ] Historial de pagos
- [ ] Rutinas de ejercicio
- [ ] Notificaciones push
- [ ] Escáner QR para acceso
- [ ] Perfil editable
- [ ] Métricas detalladas para admin

## 📚 Documentación

- **[CLAUDE.md](./CLAUDE.md)** - Documentación completa para Claude Code
  - Arquitectura del proyecto
  - Guías de implementación
  - Coherencia con proyecto web
  - Sistema de design
  - Patrones de código
  - Base de datos y Supabase

- **[DESARROLLO.md](./DESARROLLO.md)** - Guía rápida para desarrolladores
  - Inicio rápido
  - Patrones comunes
  - Crear pantallas y componentes
  - Debugging y troubleshooting

## 🔗 Proyecto Web (Relacionado)

Esta app móvil es parte del ecosistema MuscleUp Gym:

- **Proyecto Web**: `C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym`
- **Base de Datos**: Compartida con el proyecto web (Supabase)
- **Autenticación**: Mismos usuarios y roles
- **Theme**: Mismos colores y diseño

**Importante**: Los cambios en la base de datos del proyecto web se reflejan automáticamente en la app móvil.
