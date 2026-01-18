# 🏛️ Arquitectura del Sistema MuscleUp Gym

Documentación de la arquitectura completa del ecosistema MuscleUp Gym.

## 📊 Diagrama del Sistema

```
┌─────────────────────────────────────────────────────────────┐
│                     SUPABASE CLOUD                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Auth Service │  │  PostgreSQL  │  │   Storage    │     │
│  │   (JWT)      │  │   Database   │  │  (Files)     │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
           ▲                 ▲                 ▲
           │                 │                 │
           │    HTTPS/WSS    │                 │
           │                 │                 │
    ┌──────┴─────────────────┴─────────────────┴───────┐
    │                                                    │
    │                                                    │
┌───▼──────────────────┐              ┌─────────────────▼────┐
│   WEB APPLICATION    │              │  MOBILE APPLICATION  │
│   (Next.js 15)       │              │  (React Native)      │
│                      │              │                      │
│  - Admin Dashboard   │              │  - Client Dashboard  │
│  - User Management   │              │  - Admin Dashboard   │
│  - Reports           │              │  - Attendance        │
│  - POS System        │              │  - Payments          │
│  - Biometric Setup   │              │  - Profile           │
│                      │              │                      │
│  Port: 3000          │              │  Expo Go             │
│  Desktop: Electron   │              │  iOS / Android       │
└──────────────────────┘              └──────────────────────┘
```

## 🌐 Componentes del Ecosistema

### 1. Proyecto Web (Next.js)
**Ubicación**: `C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym`

**Propósito**: Sistema completo de administración del gimnasio

**Usuarios**:
- Administradores (rol: `admin`)
- Empleados (rol: `empleado`)
- Clientes (visualización limitada)

**Características Principales**:
- ✅ Gestión completa de usuarios
- ✅ Sistema POS (punto de venta)
- ✅ Control de acceso biométrico (ZKTeco ZK9500)
- ✅ Reportes y analytics avanzados
- ✅ Gestión de membresías
- ✅ Inventario y productos
- ✅ Sistema de pagos y apartados
- ✅ Configuración del gimnasio
- ✅ Backups y exportaciones

**Tecnologías**:
- Framework: Next.js 15 (App Router)
- UI: Material-UI v7 + Tailwind CSS
- Charts: MUI X Charts v8.14.0
- Desktop: Electron 38.x

### 2. App Móvil (React Native)
**Ubicación**: `C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym-mobile`

**Propósito**: Acceso móvil para clientes y administración básica

**Usuarios**:
- Clientes (visualización completa)
- Administradores (funciones básicas)

**Características Principales**:
- ✅ Login con autenticación
- ✅ Dashboard personalizado por rol
- 📱 Información de membresía
- 📱 Historial de asistencias (próximo)
- 📱 Historial de pagos (próximo)
- 📱 Perfil editable (próximo)
- 📱 Notificaciones push (próximo)

**Tecnologías**:
- Framework: React Native + Expo
- UI: React Native Paper (Material Design 3)
- Navigation: React Navigation 7

### 3. Backend (Supabase)
**URL**: `https://tyuuyqypgwvdtpfvumxx.supabase.co`

**Servicios**:
1. **Authentication**: JWT-based auth
2. **Database**: PostgreSQL con Prisma ORM
3. **Storage**: Archivos de usuario (fotos, contratos, documentos)
4. **Realtime** (futuro): Subscripciones en tiempo real

## 🔄 Flujo de Datos

### Autenticación

```
┌─────────┐                ┌──────────┐                ┌──────────┐
│ Cliente │   Login        │ Supabase │   Verify       │ Database │
│  (Web/  │───────────────>│   Auth   │───────────────>│  Users   │
│ Mobile) │                │          │                │          │
└─────────┘                └──────────┘                └──────────┘
     │                           │                           │
     │    JWT Token              │    User Data              │
     │<──────────────────────────│<──────────────────────────│
     │                           │                           │
     │    Store Token            │                           │
     │  (SecureStore/Cookie)     │                           │
     │                           │                           │
```

### Lectura de Datos

```
┌─────────┐                ┌──────────┐                ┌──────────┐
│ Cliente │   Query        │ Supabase │   SQL Query    │   Users  │
│         │───────────────>│  Client  │───────────────>│Memberships│
│         │  + JWT Token   │          │                │ Payments │
└─────────┘                └──────────┘                └──────────┘
     │                           │                           │
     │    JSON Response          │    Rows                   │
     │<──────────────────────────│<──────────────────────────│
     │                           │                           │
```

### Escritura de Datos

```
┌─────────┐                ┌──────────┐                ┌──────────┐
│ Cliente │   Mutation     │ Supabase │   INSERT/      │ Database │
│         │───────────────>│  Client  │   UPDATE       │          │
│         │  + JWT Token   │          │───────────────>│          │
└─────────┘                └──────────┘                └──────────┘
     │                           │                           │
     │    Success/Error          │    Confirmation           │
     │<──────────────────────────│<──────────────────────────│
     │                           │                           │
```

## 🔐 Roles y Permisos

### Admin (Web + Mobile)
```
Permisos:
  ✅ Full access a todas las tablas
  ✅ Crear/editar/eliminar usuarios
  ✅ Configurar sistema
  ✅ Ver reportes completos
  ✅ Gestionar inventario
  ✅ Sistema POS
  ✅ Control biométrico

  Móvil:
  ✅ Dashboard con métricas
  ✅ Lista de usuarios
  ✅ Registro de asistencia
  ✅ Ventas básicas
```

### Empleado (Web)
```
Permisos:
  ✅ Acceso a dashboard admin
  ✅ Ver usuarios
  ✅ Registrar asistencias
  ✅ Sistema POS
  ❌ No puede editar configuración
  ❌ No puede eliminar usuarios
  ❌ No puede ver reportes financieros
```

### Cliente (Web + Mobile)
```
Permisos:
  ✅ Ver su propio perfil
  ✅ Ver su membresía
  ✅ Ver historial de asistencias
  ✅ Ver historial de pagos
  ✅ Ver historial de compras
  ❌ No puede ver otros usuarios
  ❌ No puede acceder a admin
```

## 📊 Base de Datos Compartida

### Tablas Principales

**Users** (Usuarios del sistema):
- Almacena todos los usuarios (admin, empleado, cliente)
- Campo `rol` determina permisos
- Relacionada con: addresses, emergency_contacts, membership_info

**user_memberships** (Membresías activas):
- Estado de membresía de cada usuario
- Fechas de inicio/fin
- Visitas restantes
- Monto pagado/pendiente

**access_logs** (Historial de accesos):
- Registro de cada entrada al gimnasio
- Timestamp y usuario
- Acceso granted/denied
- Razón (si fue denegado)

**payments** (Pagos):
- Historial de todos los pagos
- Método de pago
- Estado (pending/completed/failed)

### Sincronización de Datos

**Web → Móvil**:
- Usuarios creados en web aparecen automáticamente en móvil
- Membresías asignadas en web se reflejan en móvil
- Pagos registrados en web visibles en móvil

**Móvil → Web**:
- Asistencias registradas en móvil aparecen en web
- Perfil editado en móvil se actualiza en web
- Sesiones iniciadas en móvil son válidas en web

**Tiempo de Sincronización**:
- Inmediato (al hacer request)
- Futuro: Realtime con Supabase Subscriptions

## 🎨 Diseño y Branding

### Paleta de Colores (Consistente en Web y Móvil)

```typescript
colorTokens = {
  // Brand
  brand: '#FFCC00',        // Amarillo MuscleUp
  brandHover: '#e6b800',

  // Backgrounds (Dark Theme)
  black: '#000000',
  surfaceLevel1: '#0a0a0a',
  surfaceLevel2: '#121212',
  surfaceLevel3: '#1e1e1e',

  // Text
  textPrimary: '#ffffff',
  textSecondary: '#b0b0b0',
  textMuted: '#808080',

  // Status
  success: '#22C55E',
  info: '#38BDF8',
  warning: '#FFCC00',
  danger: '#EF4444',
}
```

### Principios de Diseño

1. **Consistencia**: Mismos colores, espaciados, tipografía
2. **Dark Theme**: Fondo negro con acentos amarillos
3. **Material Design**: Siguiendo guías de Material Design 3
4. **Responsive**: Adaptable a todos los tamaños
5. **Accesibilidad**: Contraste WCAG AAA

## 🔧 Variables de Entorno

### Web (.env.local)
```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://tyuuyqypgwvdtpfvumxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=[anon-key]
SUPABASE_SERVICE_ROLE_KEY=[service-role-key]

# Database
DATABASE_URL=postgresql://[connection-string]

# External Services
TWILIO_ACCOUNT_SID=[twilio-sid]
TWILIO_AUTH_TOKEN=[twilio-token]
```

### Móvil (.env)
```env
# Supabase (solo cliente)
EXPO_PUBLIC_SUPABASE_URL=https://tyuuyqypgwvdtpfvumxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=[anon-key]
```

**Importante**:
- ❌ NO exponer Service Role Key en móvil
- ✅ Solo usar Anon Key en cliente
- ✅ Row Level Security (RLS) en Supabase

## 🚀 Desarrollo Local

### Web
```bash
cd "C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym"
npm run dev              # Puerto 3000
npm run electron:dev     # Electron app
```

### Móvil
```bash
cd "C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym-mobile"
npm start               # Expo DevTools
```

### Requisitos
- Node.js 20+
- npm 10+
- Git
- Expo Go (para testing móvil)

## 🔄 Deployment

### Web (Vercel)
```bash
npm run build
# Deploy automático desde GitHub
```

### Móvil (App Stores)
```bash
# Android
eas build --platform android

# iOS
eas build --platform ios
```

## 📈 Escalabilidad

### Base de Datos
- **Actual**: Supabase Free Tier
- **Límites**: 500 MB storage, 2 GB bandwidth/mes
- **Upgrade**: Pro tier cuando sea necesario

### Storage
- **Actual**: 1 GB de archivos (fotos, contratos)
- **Optimización**: Comprimir imágenes antes de subir
- **Upgrade**: Pro tier para más storage

### Auth
- **Actual**: Email/Password
- **Futuro**:
  - Biometric login (Face ID, Touch ID)
  - Social login (Google, Facebook)
  - Magic links

## 🛡️ Seguridad

### Autenticación
- JWT tokens con expiración
- Auto-refresh de tokens
- Secure storage (cookies en web, SecureStore en móvil)

### Autorización
- Row Level Security (RLS) en Supabase
- Validación de roles en cada query
- Middleware en Next.js para rutas protegidas

### Datos Sensibles
- Passwords hasheados con bcrypt
- Datos personales encriptados
- Backups automáticos diarios

## 📊 Monitoreo

### Métricas Clave
- Usuarios activos diarios/mensuales
- Asistencias por día
- Ventas diarias/mensuales
- Tiempo de respuesta de API
- Errores y crashes

### Logging
- Console logs estructurados con emojis
- Supabase logs para queries
- Error tracking (futuro: Sentry)

## 🔮 Roadmap

### Q1 2025
- ✅ App móvil MVP
- ✅ Login y dashboards básicos
- [ ] Historial de asistencias
- [ ] Historial de pagos

### Q2 2025
- [ ] Notificaciones push
- [ ] QR scanner
- [ ] Perfil editable
- [ ] Modo offline básico

### Q3 2025
- [ ] Rutinas de ejercicio
- [ ] Estadísticas personales
- [ ] Gamificación
- [ ] Social features

### Q4 2025
- [ ] Biometric login
- [ ] Apple Watch / Wear OS
- [ ] AI coach (recomendaciones)

---

**Versión**: 1.0.0
**Última actualización**: 2025-10-27
**Mantenido por**: MuscleUp Gym Tech Team
