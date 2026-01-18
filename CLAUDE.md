# CLAUDE.md - MuscleUp Gym Mobile App

Este archivo proporciona guía completa a Claude Code cuando trabaja en la aplicación móvil de MuscleUp Gym.

## 🎯 Visión General del Proyecto

**MuscleUp Gym Mobile** es la aplicación móvil nativa (iOS/Android) para clientes y administradores del gimnasio MuscleUp Gym. Complementa el sistema web existente y comparte la misma base de datos Supabase.

### Relación con el Proyecto Web

- **Proyecto Web**: `C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym`
- **Proyecto Móvil**: `C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym-mobile`

**IMPORTANTE**: Ambos proyectos:
- ✅ Usan la **MISMA base de datos** Supabase
- ✅ Comparten el **MISMO esquema** de base de datos
- ✅ Usan la **MISMA autenticación** Supabase
- ✅ Siguen el **MISMO theme** (negro + amarillo #FFCC00)
- ✅ Respetan los **MISMOS roles** (admin, empleado, cliente)
- ✅ Implementan la **MISMA lógica de negocio**

## 🏗️ Stack Tecnológico

### Framework
- **React Native**: Framework para apps nativas
- **Expo SDK 52**: Toolchain y servicios
- **TypeScript**: Tipado estático

### Navegación
- **React Navigation 7**: Navegación nativa
  - `@react-navigation/native-stack`: Stack navigation
  - `@react-navigation/bottom-tabs`: Tab navigation
  - `react-native-screens`: Optimización de pantallas
  - `react-native-safe-area-context`: Áreas seguras

### UI/Design
- **React Native Paper 5**: Material Design 3
- **Theme oscuro**: Negro (#000000) + Amarillo (#FFCC00)
- **Responsive**: Adaptable a todos los tamaños de pantalla

### Base de Datos & Auth
- **Supabase**: Backend as a Service
  - Auth: Autenticación con email/password
  - Database: PostgreSQL con Prisma ORM (en web)
  - Storage: Archivos de usuario (fotos, contratos)
- **Expo Secure Store**: Almacenamiento seguro de tokens

### State Management
- **Context API**: AuthContext para autenticación
- **React Query** (futuro): Caché y sincronización de datos

## 📂 Estructura del Proyecto

```
muscleup-gym-mobile/
├── src/
│   ├── config/
│   │   └── theme.ts              # Theme centralizado (CRÍTICO)
│   ├── contexts/
│   │   └── AuthContext.tsx       # Context de autenticación
│   ├── lib/
│   │   └── supabase.ts           # Cliente Supabase configurado
│   ├── navigation/
│   │   └── AppNavigator.tsx      # Navegación principal por roles
│   ├── screens/
│   │   ├── LoginScreen.tsx       # Pantalla de login
│   │   ├── ClientDashboard.tsx   # Dashboard para clientes
│   │   └── AdminDashboard.tsx    # Dashboard para admin/empleado
│   ├── components/               # Componentes reutilizables
│   └── types/
│       └── index.ts              # TypeScript types
├── App.tsx                        # Entry point
├── .env                           # Variables de entorno
├── package.json
├── tsconfig.json
├── metro.config.js               # Configuración Metro bundler
└── app.json                      # Configuración Expo
```

## 🎨 Sistema de Design

### Theme Centralizado (`src/config/theme.ts`)

**CRÍTICO**: SIEMPRE importar y usar `colorTokens` del theme centralizado.

```typescript
import { colorTokens } from '../config/theme';

// ✅ CORRECTO
backgroundColor: colorTokens.black
color: colorTokens.brand
backgroundColor: colorTokens.surfaceLevel2

// ❌ INCORRECTO - NO hardcodear colores
backgroundColor: '#000000'
color: '#FFCC00'
backgroundColor: '#121212'
```

### Paleta de Colores

```typescript
// Brand colors
brand: '#FFCC00'           // Amarillo principal
brandHover: '#e6b800'      // Amarillo hover

// Background colors (dark theme)
black: '#000000'           // Fondo principal
surfaceLevel1: '#0a0a0a'   // Superficie nivel 1
surfaceLevel2: '#121212'   // Superficie nivel 2 (cards)
surfaceLevel3: '#1e1e1e'   // Superficie nivel 3

// Text colors
textPrimary: '#ffffff'     // Texto principal
textSecondary: '#b0b0b0'   // Texto secundario
textMuted: '#808080'       // Texto atenuado
textDisabled: '#4a4a4a'    // Texto deshabilitado

// Status colors
success: '#22C55E'         // Verde
info: '#38BDF8'            // Azul
warning: '#FFCC00'         // Amarillo
danger: '#EF4444'          // Rojo

// Utility
white: '#ffffff'
border: 'rgba(255, 255, 255, 0.1)'
```

### Espaciado y Tipografía

```typescript
// Espaciado consistente (múltiplos de 8)
padding: 8, 16, 24, 32, 40, 48

// Tamaños de fuente
fontSize: {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 30,
  '4xl': 36
}

// Font weights
fontWeight: {
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800'
}
```

### Componentes de React Native Paper

Usar componentes de Paper con theme configurado:

```typescript
import { Button, Card, Text, TextInput } from 'react-native-paper';

// Los componentes heredan el theme automáticamente
<Button mode="contained">Login</Button>
<Card style={{ backgroundColor: colorTokens.surfaceLevel2 }}>
  <Card.Content>
    <Text style={{ color: colorTokens.textPrimary }}>Contenido</Text>
  </Card.Content>
</Card>
```

## 🔐 Autenticación

### Flujo de Autenticación

1. **Login** (`LoginScreen.tsx`):
   - Solo email y password
   - NO hay registro en móvil (se hace en web)
   - Valida credenciales con Supabase Auth

2. **Verificación de Sesión** (`AuthContext.tsx`):
   - Al iniciar app, verifica sesión existente
   - Si existe sesión válida, carga datos del usuario

3. **Carga de Datos de Usuario**:
   - Query a tabla `Users` en Supabase
   - Obtiene: `id, email, firstName, lastName, rol, profilePictureUrl, whatsapp, points_balance`
   - **CRÍTICO**: El campo `rol` determina la navegación

4. **Navegación por Rol** (`AppNavigator.tsx`):
   - `rol === 'cliente'` → `ClientDashboard`
   - `rol === 'admin' || rol === 'empleado'` → `AdminDashboard`

5. **Persistencia**:
   - Tokens almacenados en Expo Secure Store (encriptado)
   - Auto-refresh de tokens habilitado
   - Sesión persiste entre cierres de app

### AuthContext API

```typescript
const { user, session, loading, signIn, signOut } = useAuth();

// user: Objeto User completo
// session: Sesión de Supabase
// loading: Estado de carga inicial
// signIn: (email, password) => Promise<void>
// signOut: () => Promise<void>
```

## 🗄️ Esquema de Base de Datos

**CRÍTICO**: La app móvil usa la **MISMA base de datos** que el proyecto web.

### Referencia Completa

El esquema completo está en el proyecto web:
```
C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym\SCHEMA_COMPLETO.txt
```

### Tablas Principales

**Users** (camelCase):
```sql
- id: uuid (PK)
- email: string
- firstName: string
- lastName: string
- rol: 'admin' | 'empleado' | 'cliente'
- whatsapp: string
- birthDate: date
- gender: string
- profilePictureUrl: string
- points_balance: number
- createdAt: timestamp
```

**user_memberships**:
```sql
- id: uuid (PK)
- userid: uuid (FK -> Users)
- plan_id: uuid (FK -> membership_plans)
- status: 'active' | 'expired' | 'frozen' | 'cancelled'
- start_date: date
- end_date: date
- remaining_visits: number
- total_visits: number
- paid_amount: decimal
- total_amount: decimal
- payment_type: string
```

**access_logs**:
```sql
- id: uuid (PK)
- userid: uuid (FK -> Users)
- timestamp: timestamp
- granted: boolean
- reason: string
```

**payments**:
```sql
- id: uuid (PK)
- userid: uuid (FK -> Users)
- amount: decimal
- payment_method: string
- status: string
- created_at: timestamp
```

### Nombres de Campos

**IMPORTANTE**: La base de datos usa **camelCase** para columnas:
- ✅ `firstName`, `lastName`, `createdAt`
- ❌ NO `first_name`, `last_name`, `created_at`

Excepto tablas de relaciones que usan snake_case:
- `user_memberships`, `access_logs`, `fingerprint_templates`

## 📡 Integración con Supabase

### Cliente Supabase (`src/lib/supabase.ts`)

```typescript
import { supabase } from '../lib/supabase';

// Queries
const { data, error } = await supabase
  .from('Users')
  .select('id, firstName, lastName, email, rol')
  .eq('id', userId)
  .single();

// Auth
const { data, error } = await supabase.auth.signInWithPassword({
  email,
  password
});

// Storage
const { data, error } = await supabase.storage
  .from('user-files')
  .download(`${userId}/profile.jpg`);
```

### Patrones de Queries

**Select con relaciones**:
```typescript
const { data } = await supabase
  .from('user_memberships')
  .select(`
    *,
    membership_plans!plan_id (name, duration, price)
  `)
  .eq('userid', userId)
  .eq('status', 'active');
```

**Filtros comunes**:
```typescript
.eq('status', 'active')          // Igual a
.neq('status', 'cancelled')      // Diferente de
.gt('end_date', new Date())      // Mayor que
.gte('created_at', startDate)    // Mayor o igual
.order('created_at', { ascending: false })
.limit(10)
```

## 🔄 Sincronización Web ↔ Móvil

### Coherencia de Datos

**CRÍTICO**: Los cambios en una plataforma deben reflejarse en la otra.

1. **Tiempo Real** (futuro con Supabase Realtime):
   ```typescript
   supabase
     .channel('user-changes')
     .on('postgres_changes', {
       event: '*',
       schema: 'public',
       table: 'Users',
       filter: `id=eq.${userId}`
     }, (payload) => {
       // Actualizar estado local
     })
     .subscribe();
   ```

2. **Pull to Refresh**:
   ```typescript
   const [refreshing, setRefreshing] = useState(false);

   const onRefresh = async () => {
     setRefreshing(true);
     await loadUserData();
     setRefreshing(false);
   };

   <ScrollView
     refreshControl={
       <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
     }
   >
   ```

### Datos que NO se modifican en móvil

- ❌ Creación de usuarios (solo en web)
- ❌ Edición de planes de membresía (solo en web)
- ❌ Configuración del gimnasio (solo en web)
- ❌ Gestión de inventario (solo en web)
- ❌ Reportes avanzados (solo en web)

### Datos que SÍ se modifican en móvil

- ✅ Registro de asistencias (admin)
- ✅ Consulta de membresías (cliente)
- ✅ Historial de pagos (lectura)
- ✅ Perfil de usuario (edición limitada)
- ✅ Notificaciones (lectura)

## 🎯 Funcionalidades Implementadas

### ✅ Login Screen
- Email y password
- Validación de campos
- Manejo de errores con Alerts
- Diseño Material Design
- Theme oscuro

### ✅ Client Dashboard
- Avatar con iniciales
- Información personal
- Estado de membresía básico
- Chip de rol
- Botón de logout

### ✅ Admin Dashboard
- 4 métricas principales (placeholder)
- Grid responsive 2x2
- Iconos de Material Icons
- Botón de logout

## 🚀 Funcionalidades por Implementar

### Alta Prioridad

1. **Membresía Detallada (Cliente)**:
   - Días restantes con circular progress
   - Visitas restantes
   - Fecha de inicio/fin
   - Plan activo
   - Estado (activa/congelada/vencida)

2. **Historial de Asistencias (Cliente)**:
   - Lista de check-ins
   - Filtros por fecha
   - Indicadores visuales
   - Total de visitas

3. **Historial de Pagos (Cliente)**:
   - Lista de pagos
   - Monto y método
   - Estado (pendiente/completado)
   - Descargar recibos

4. **Lista de Usuarios (Admin)**:
   - Tabla con usuarios
   - Búsqueda
   - Filtros por rol
   - Ver detalles

5. **Registro de Asistencia (Admin)**:
   - Buscar usuario
   - Validar membresía activa
   - Registrar check-in
   - Historial reciente

### Media Prioridad

6. **Perfil Editable**:
   - Editar datos personales
   - Cambiar foto de perfil
   - Cambiar contraseña

7. **Notificaciones Push**:
   - Avisos del gimnasio
   - Recordatorios de membresía
   - Confirmación de pagos

8. **QR Scanner (Admin)**:
   - Escanear QR del usuario
   - Check-in automático
   - Validación rápida

### Baja Prioridad

9. **Rutinas de Ejercicio**:
   - Ver rutinas asignadas
   - Historial de workouts
   - Progreso

10. **Estadísticas Personales**:
    - Gráficas de asistencia
    - Tendencias
    - Logros

## 📝 Guías de Implementación

### Crear Nueva Pantalla

1. **Crear archivo en `src/screens/`**:
   ```typescript
   // src/screens/MembershipDetailScreen.tsx
   import React from 'react';
   import { View, ScrollView, StyleSheet } from 'react-native';
   import { Text, Card } from 'react-native-paper';
   import { colorTokens } from '../config/theme';

   export default function MembershipDetailScreen() {
     return (
       <ScrollView style={styles.container}>
         {/* Contenido */}
       </ScrollView>
     );
   }

   const styles = StyleSheet.create({
     container: {
       flex: 1,
       backgroundColor: colorTokens.black,
     },
   });
   ```

2. **Agregar a navegación**:
   ```typescript
   // src/navigation/AppNavigator.tsx
   <Stack.Screen
     name="MembershipDetail"
     component={MembershipDetailScreen}
     options={{ title: 'Mi Membresía' }}
   />
   ```

### Crear Componente Reutilizable

```typescript
// src/components/MembershipCard.tsx
import React from 'react';
import { StyleSheet } from 'react-native';
import { Card, Text } from 'react-native-paper';
import { colorTokens } from '../config/theme';

interface MembershipCardProps {
  planName: string;
  daysRemaining: number;
  isActive: boolean;
}

export default function MembershipCard({
  planName,
  daysRemaining,
  isActive
}: MembershipCardProps) {
  return (
    <Card style={styles.card}>
      <Card.Content>
        <Text style={styles.title}>{planName}</Text>
        <Text style={styles.days}>{daysRemaining} días</Text>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colorTokens.surfaceLevel2,
    marginBottom: 16,
  },
  title: {
    color: colorTokens.textPrimary,
    fontSize: 18,
    fontWeight: 'bold',
  },
  days: {
    color: colorTokens.brand,
    fontSize: 24,
    fontWeight: 'bold',
  },
});
```

### Fetch de Datos

```typescript
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export default function MyScreen() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('user_memberships')
        .select('*')
        .eq('userid', user?.id)
        .single();

      if (error) throw error;
      setData(data);
    } catch (error) {
      console.error('Error:', error);
      Alert.alert('Error', 'No se pudo cargar la información');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <ActivityIndicator size="large" color={colorTokens.brand} />;
  }

  return (
    // Renderizar data
  );
}
```

## 🧪 Testing

### Desarrollo

```bash
# Iniciar Expo
npm start

# Escanear QR con:
# - Expo Go (Android)
# - Cámara iPhone (iOS)

# O presionar:
# a - Abrir en Android
# i - Abrir en iOS
# w - Abrir en web
```

### Usuarios de Prueba

Crear en el proyecto web y usar en móvil:

**Cliente**:
```
Email: cliente@test.com
Password: [tu contraseña]
Rol: cliente
```

**Admin**:
```
Email: admin@muscleupgym.com
Password: [tu contraseña]
Rol: admin
```

### Debug

```typescript
// Logs estructurados
console.log('📱 [MOBILE] Iniciando login...');
console.log('✅ [AUTH] Usuario autenticado:', user.id);
console.log('❌ [API] Error:', error.message);
```

## ⚠️ Errores Comunes

### 1. "Could not connect to development server"
**Solución**: Asegúrate que tu teléfono y PC estén en la misma red WiFi.

### 2. "Module not found"
**Solución**:
```bash
rm -rf node_modules
npm install
npm start --clear
```

### 3. "Supabase session expired"
**Solución**: El token se refresca automáticamente, pero puedes forzar logout/login.

### 4. "Query returned empty"
**Solución**: Verifica que los nombres de campos sean camelCase: `firstName` no `first_name`.

### 5. "Cannot read property of undefined"
**Solución**: Siempre validar datos antes de usarlos:
```typescript
const name = user?.firstName || 'Sin nombre';
```

## 📚 Recursos

### Documentación Oficial

- [Expo Docs](https://docs.expo.dev/)
- [React Native Paper](https://callstack.github.io/react-native-paper/)
- [React Navigation](https://reactnavigation.org/)
- [Supabase JS](https://supabase.com/docs/reference/javascript)

### Proyecto Web (Referencia)

- **CLAUDE.md**: `C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym\CLAUDE.md`
- **Schema**: `C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym\SCHEMA_COMPLETO.txt`
- **Theme**: `C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym\src\theme.ts`

### Comandos Útiles

```bash
# Desarrollo
npm start                    # Iniciar Expo
npm start --clear           # Limpiar caché

# Dependencias
npm install [package]       # Instalar paquete
npm update                  # Actualizar paquetes

# Limpieza
rm -rf node_modules .expo
npm install

# Build (futuro)
eas build --platform android
eas build --platform ios
```

## 🎨 Principios de Diseño

1. **Consistencia con Web**: Mismos colores, espaciados, tipografía
2. **Mobile First**: Diseñado para pantallas pequeñas primero
3. **Feedback Visual**: Loading states, animaciones, confirmaciones
4. **Accesibilidad**: Contraste adecuado, tamaños de fuente legibles
5. **Performance**: Lazy loading, optimización de imágenes
6. **Offline Ready** (futuro): Funcionalidad básica sin conexión

## 🔒 Seguridad

1. **Tokens**: Almacenados en Expo Secure Store (encriptados)
2. **Variables de Entorno**: `.env` no debe commitearse
3. **Validación**: Siempre validar datos del servidor
4. **Auth**: Session persiste de forma segura
5. **API Keys**: Solo ANON key en cliente, Service Role key solo en backend

## 📝 Checklist para Nuevas Features

- [ ] Crear tipos TypeScript en `src/types/`
- [ ] Usar `colorTokens` del theme centralizado
- [ ] Implementar loading states
- [ ] Manejar errores con Alerts
- [ ] Validar datos antes de mostrar
- [ ] Probar en Android e iOS
- [ ] Verificar coherencia con proyecto web
- [ ] Agregar logs para debugging
- [ ] Documentar en comentarios
- [ ] Pull to refresh donde aplique

## 🚀 Roadmap

### Fase 1 - MVP (Actual)
- ✅ Login
- ✅ Navegación por roles
- ✅ Dashboards básicos

### Fase 2 - Core Features
- [ ] Membresía detallada
- [ ] Historial asistencias
- [ ] Historial pagos
- [ ] Lista usuarios (admin)
- [ ] Registro asistencia (admin)

### Fase 3 - Enhanced
- [ ] Perfil editable
- [ ] Notificaciones push
- [ ] QR scanner
- [ ] Estadísticas

### Fase 4 - Advanced
- [ ] Rutinas de ejercicio
- [ ] Modo offline
- [ ] Biometric login
- [ ] Gamificación

---

**Última actualización**: 2025-10-27
**Versión**: 0.1.0
**Expo SDK**: 52
**React Native**: 0.76.x
