/**
 * ClientStackNavigator
 *
 * Stack Navigator que envuelve el Tab Navigator de cliente
 * Permite agregar pantallas modales como Checkout
 */

import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colorTokens } from '../config/theme';
import ClientTabNavigator from './ClientTabNavigator';
import CheckoutScreen from '../screens/CheckoutScreen';
import PlansScreen from '../screens/PlansScreen';

const Stack = createNativeStackNavigator();

export default function ClientStackNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colorTokens.black,
        },
        headerTintColor: colorTokens.textPrimary,
        headerTitleStyle: {
          fontWeight: '700',
        },
        headerShadowVisible: false,
      }}
    >
      {/* Tab Navigator Principal */}
      <Stack.Screen
        name="ClientTabs"
        component={ClientTabNavigator}
        options={{ headerShown: false }}
      />

      {/* Pantalla de Planes */}
      <Stack.Screen
        name="Plans"
        component={PlansScreen}
        options={{
          title: 'Planes Disponibles',
          presentation: 'card',
        }}
      />

      {/* Pantalla de Checkout */}
      <Stack.Screen
        name="Checkout"
        component={CheckoutScreen}
        options={{
          title: 'Pago Seguro',
          presentation: 'card',
        }}
      />
    </Stack.Navigator>
  );
}
