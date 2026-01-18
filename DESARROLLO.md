# 📱 Guía de Desarrollo - MuscleUp Gym Mobile

Guía rápida para desarrolladores que trabajan en la app móvil.

## 🚀 Inicio Rápido

### 1. Instalación

```bash
cd "C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym-mobile"
npm install
```

### 2. Variables de Entorno

El archivo `.env` ya está configurado con las credenciales de Supabase del proyecto web.

```env
EXPO_PUBLIC_SUPABASE_URL=https://tyuuyqypgwvdtpfvumxx.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=[ya configurado]
```

### 3. Iniciar Desarrollo

```bash
npm start
```

Luego:
- **Android**: Escanea el QR con Expo Go
- **iOS**: Escanea con la cámara del iPhone
- **Web**: Presiona `w` en la terminal

## 📦 Dependencias Principales

```json
{
  "@supabase/supabase-js": "Auth y base de datos",
  "@react-navigation/native": "Navegación",
  "@react-navigation/native-stack": "Stack navigation",
  "@react-navigation/bottom-tabs": "Tab navigation",
  "react-native-paper": "Material Design",
  "expo-secure-store": "Almacenamiento seguro",
  "@tanstack/react-query": "Estado y caché (futuro)"
}
```

## 🗂️ Estructura de Archivos

```
src/
├── config/
│   └── theme.ts              # ⭐ SIEMPRE importar colorTokens de aquí
├── contexts/
│   └── AuthContext.tsx       # Context de autenticación
├── lib/
│   └── supabase.ts           # Cliente Supabase
├── navigation/
│   └── AppNavigator.tsx      # Navegación principal
├── screens/
│   ├── LoginScreen.tsx
│   ├── ClientDashboard.tsx
│   └── AdminDashboard.tsx
├── components/               # Componentes reutilizables
└── types/
    └── index.ts              # TypeScript types
```

## 🎨 Sistema de Colores

**IMPORTANTE**: NUNCA hardcodear colores. SIEMPRE usar `colorTokens`.

```typescript
import { colorTokens } from '../config/theme';

// ✅ CORRECTO
<View style={{ backgroundColor: colorTokens.black }}>
  <Text style={{ color: colorTokens.brand }}>Hola</Text>
</View>

// ❌ INCORRECTO
<View style={{ backgroundColor: '#000000' }}>
  <Text style={{ color: '#FFCC00' }}>Hola</Text>
</View>
```

### Paleta Completa

```typescript
colorTokens = {
  brand: '#FFCC00',          // Amarillo MuscleUp
  black: '#000000',          // Fondo principal
  surfaceLevel2: '#121212',  // Cards
  textPrimary: '#ffffff',    // Texto principal
  textSecondary: '#b0b0b0',  // Texto secundario
  success: '#22C55E',        // Verde
  info: '#38BDF8',           // Azul
  warning: '#FFCC00',        // Amarillo
  danger: '#EF4444',         // Rojo
}
```

## 🔐 Autenticación

### Usar AuthContext

```typescript
import { useAuth } from '../contexts/AuthContext';

function MyComponent() {
  const { user, loading, signIn, signOut } = useAuth();

  if (loading) return <ActivityIndicator />;
  if (!user) return <Text>No autenticado</Text>;

  return <Text>Hola {user.firstName}</Text>;
}
```

### Login Flow

```typescript
const handleLogin = async () => {
  try {
    await signIn(email, password);
    // Navegación automática según rol
  } catch (error) {
    Alert.alert('Error', error.message);
  }
};
```

## 🗄️ Base de Datos

### Conectar con Supabase

```typescript
import { supabase } from '../lib/supabase';

// Query simple
const { data, error } = await supabase
  .from('Users')
  .select('*')
  .eq('id', userId)
  .single();

// Query con relaciones
const { data, error } = await supabase
  .from('user_memberships')
  .select(`
    *,
    membership_plans!plan_id (name, price)
  `)
  .eq('userid', userId)
  .eq('status', 'active');
```

### Nombres de Campos

**CRÍTICO**: La base de datos usa camelCase:
- ✅ `firstName`, `lastName`, `createdAt`
- ❌ `first_name`, `last_name`, `created_at`

## 🧩 Crear Nueva Pantalla

### 1. Crear archivo de pantalla

```typescript
// src/screens/MyNewScreen.tsx
import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Alert } from 'react-native';
import { Text, Card, ActivityIndicator } from 'react-native-paper';
import { colorTokens } from '../config/theme';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export default function MyNewScreen() {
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
        .from('table_name')
        .select('*')
        .eq('userid', user?.id);

      if (error) throw error;
      setData(data);
    } catch (error) {
      Alert.alert('Error', 'No se pudo cargar');
      console.error('❌ [API]', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colorTokens.brand} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Text style={styles.title}>Título</Text>
        </Card.Content>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTokens.black,
  },
  loading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colorTokens.black,
  },
  card: {
    margin: 16,
    backgroundColor: colorTokens.surfaceLevel2,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colorTokens.textPrimary,
  },
});
```

### 2. Agregar a navegación

```typescript
// src/navigation/AppNavigator.tsx
import MyNewScreen from '../screens/MyNewScreen';

// Dentro del Stack.Navigator
<Stack.Screen
  name="MyNewScreen"
  component={MyNewScreen}
  options={{ title: 'Mi Pantalla' }}
/>
```

### 3. Navegar desde otra pantalla

```typescript
import { useNavigation } from '@react-navigation/native';

function OtherScreen() {
  const navigation = useNavigation();

  return (
    <Button onPress={() => navigation.navigate('MyNewScreen')}>
      Ir a Mi Pantalla
    </Button>
  );
}
```

## 🧩 Crear Componente Reutilizable

```typescript
// src/components/CustomCard.tsx
import React from 'react';
import { StyleSheet } from 'react-native';
import { Card, Text } from 'react-native-paper';
import { colorTokens } from '../config/theme';

interface CustomCardProps {
  title: string;
  value: string;
  icon?: React.ReactNode;
}

export default function CustomCard({ title, value, icon }: CustomCardProps) {
  return (
    <Card style={styles.card}>
      <Card.Content style={styles.content}>
        {icon}
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.value}>{value}</Text>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colorTokens.surfaceLevel2,
    margin: 8,
  },
  content: {
    alignItems: 'center',
    padding: 16,
  },
  title: {
    color: colorTokens.textSecondary,
    fontSize: 14,
    marginTop: 8,
  },
  value: {
    color: colorTokens.textPrimary,
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 4,
  },
});
```

## 📊 Patrones de Código

### Loading State

```typescript
const [loading, setLoading] = useState(false);

if (loading) {
  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={colorTokens.brand} />
      <Text style={styles.loadingText}>Cargando...</Text>
    </View>
  );
}
```

### Error Handling

```typescript
try {
  const { data, error } = await supabase.from('table').select('*');
  if (error) throw error;
  setData(data);
} catch (error: any) {
  console.error('❌ [API]', error);
  Alert.alert('Error', error.message || 'Algo salió mal');
}
```

### Pull to Refresh

```typescript
import { RefreshControl } from 'react-native';

const [refreshing, setRefreshing] = useState(false);

const onRefresh = async () => {
  setRefreshing(true);
  await loadData();
  setRefreshing(false);
};

<ScrollView
  refreshControl={
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
      tintColor={colorTokens.brand}
    />
  }
>
  {/* Contenido */}
</ScrollView>
```

### Empty State

```typescript
if (data.length === 0) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyText}>No hay datos disponibles</Text>
    </View>
  );
}
```

## 🎯 Navegación

### Stack Navigator (pantallas apiladas)

```typescript
navigation.navigate('ScreenName');
navigation.goBack();
navigation.push('ScreenName', { param: value });
```

### Pasar parámetros

```typescript
// Enviar
navigation.navigate('Detail', { userId: '123' });

// Recibir
const { userId } = route.params;
```

### Tab Navigator (futuro)

```typescript
<Tab.Navigator
  screenOptions={{
    tabBarActiveTintColor: colorTokens.brand,
    tabBarInactiveTintColor: colorTokens.textSecondary,
    tabBarStyle: { backgroundColor: colorTokens.surfaceLevel2 },
  }}
>
  <Tab.Screen name="Home" component={HomeScreen} />
  <Tab.Screen name="Profile" component={ProfileScreen} />
</Tab.Navigator>
```

## 🐛 Debugging

### Console Logs

Usar logs estructurados con emojis:

```typescript
console.log('📱 [MOBILE] Iniciando app...');
console.log('✅ [AUTH] Login exitoso:', user.id);
console.log('❌ [API] Error:', error);
console.log('🔍 [DEBUG] Datos:', data);
```

### React Native Debugger

```bash
# Abrir menú en emulador/dispositivo
# Shake device o Ctrl+M (Android) / Cmd+D (iOS)

# Seleccionar:
# - Toggle Inspector
# - Debug JS Remotely (Chrome DevTools)
```

### Expo DevTools

```bash
# En la terminal presiona:
m - Abrir menú
r - Reload app
c - Clear cache
```

## ⚠️ Problemas Comunes

### "Cannot connect to Metro"
```bash
# Limpiar caché
npm start --clear
```

### "Module not found"
```bash
rm -rf node_modules
npm install
```

### "Supabase session expired"
```typescript
// Forzar logout/login
await signOut();
```

### "Network request failed"
- Verificar WiFi
- Verificar que PC y teléfono estén en la misma red
- Revisar firewall de Windows

## 📝 Checklist para Pull Requests

- [ ] Usa `colorTokens` para todos los colores
- [ ] Loading states implementados
- [ ] Error handling con Alerts
- [ ] Tipos TypeScript definidos
- [ ] Console logs para debugging
- [ ] Probado en Android e iOS
- [ ] Sin hardcoded values
- [ ] Comentarios en código complejo

## 🚀 Próximas Features

Ver roadmap completo en `CLAUDE.md`.

**High Priority**:
1. Membresía detallada (cliente)
2. Historial asistencias (cliente)
3. Historial pagos (cliente)
4. Lista usuarios (admin)
5. Registro asistencia (admin)

## 📚 Referencias

- [CLAUDE.md](./CLAUDE.md) - Documentación completa
- [README.md](./README.md) - Getting started
- Proyecto Web: `C:\Users\Muscle Up GYM\OneDrive\Desktop\muscleup-gym`

---

**Happy coding! 💪📱**
