import React, { useState } from 'react';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import { StyleSheet, View, TouchableOpacity, ScrollView, Image } from 'react-native';
import Toast from 'react-native-toast-message';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Avatar, Menu, Text, Dialog, Portal, Button } from 'react-native-paper';
import { colorTokens } from '../config/theme';
import { useAuth } from '../contexts/AuthContext';
import { lightHaptic, successHaptic, errorHaptic } from '../utils/haptics';

// Screens
import ClientDashboard from '../screens/ClientDashboard';
import PaymentsScreen from '../screens/PaymentsScreen';
import MembershipsScreen from '../screens/MembershipsScreen';
import AttendanceScreen from '../screens/AttendanceScreen';
import PurchasesScreen from '../screens/PurchasesScreen';
import ExercisesScreen from '../screens/ExercisesScreen';
import RoutinesLibraryScreen from '../screens/RoutinesLibraryScreen';
import MyRoutinesScreen from '../screens/MyRoutinesScreen';
import PlansScreen from '../screens/PlansScreen';
import NutritionScreen from '../screens/NutritionScreen';
import SurveysScreen from '../screens/SurveysScreen';

const Tab = createMaterialTopTabNavigator();

function LogoHeader() {
  return (
    <View style={styles.logoContainer}>
      <Image
        source={require('../../assets/images/logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />
    </View>
  );
}

function ProfileMenuHeader() {
  const { user, signOut } = useAuth();
  const [menuVisible, setMenuVisible] = useState(false);
  const [dialogVisible, setDialogVisible] = useState(false);

  const getInitials = (firstName?: string, lastName?: string) => {
    const firstInitial = firstName?.charAt(0).toUpperCase() || '';
    const lastInitial = lastName?.charAt(0).toUpperCase() || '';
    return firstInitial + lastInitial || '?';
  };

  const handleLogout = () => {
    lightHaptic();
    setMenuVisible(false);
    setTimeout(() => {
      setDialogVisible(true);
    }, 100);
  };

  const confirmLogout = async () => {
    lightHaptic();
    setDialogVisible(false);
    try {
      await signOut();
      successHaptic();
      Toast.show({
        type: 'success',
        text1: 'Sesión cerrada',
        text2: 'Has cerrado sesión correctamente',
      });
    } catch (error: any) {
      errorHaptic();
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'No se pudo cerrar sesión',
      });
    }
  };

  return (
    <>
      <Menu
        key={menuVisible ? 'menu-open' : 'menu-closed'}
        visible={menuVisible}
        onDismiss={() => setMenuVisible(false)}
        anchor={
          <TouchableOpacity
            onPress={() => {
              lightHaptic();
              setMenuVisible(!menuVisible);
            }}
            style={styles.avatarButton}
          >
            {user?.profilePictureUrl ? (
              <Avatar.Image
                size={36}
                source={{ uri: user.profilePictureUrl }}
                style={styles.avatar}
              />
            ) : (
              <Avatar.Text
                size={36}
                label={getInitials(user?.firstName, user?.lastName)}
                style={styles.avatar}
                color={colorTokens.black}
                labelStyle={styles.avatarLabel}
              />
            )}
          </TouchableOpacity>
        }
        contentStyle={styles.menuContent}
      >
        <View style={styles.menuHeader}>
          <Text style={styles.menuName}>{user?.firstName} {user?.lastName}</Text>
          <Text style={styles.menuEmail}>{user?.email}</Text>
        </View>
        <Menu.Item
          onPress={handleLogout}
          title="Cerrar Sesión"
          leadingIcon="logout"
          titleStyle={styles.logoutText}
        />
      </Menu>

      <Portal>
        <Dialog
          visible={dialogVisible}
          onDismiss={() => {
            lightHaptic();
            setDialogVisible(false);
          }}
          style={styles.dialog}
        >
          <Dialog.Title style={styles.dialogTitle}>Cerrar Sesión</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogText}>¿Estás seguro que deseas cerrar sesión?</Text>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              onPress={() => {
                lightHaptic();
                setDialogVisible(false);
              }}
              textColor={colorTokens.textSecondary}
            >
              Cancelar
            </Button>
            <Button
              onPress={confirmLogout}
              textColor={colorTokens.danger}
            >
              Cerrar Sesión
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  );
}

function CustomHeader() {
  return (
    <View style={styles.customHeader}>
      <LogoHeader />
      <ProfileMenuHeader />
    </View>
  );
}

export default function ClientTabNavigator() {
  return (
    <View style={styles.container}>
      <CustomHeader />
      <Tab.Navigator
        tabBarPosition="bottom"
        screenOptions={{
          swipeEnabled: false,
          tabBarStyle: {
            backgroundColor: colorTokens.black,
            borderTopWidth: 1,
            borderTopColor: 'rgba(255, 255, 255, 0.1)',
            height: 65,
          },
          tabBarScrollEnabled: true,
          tabBarActiveTintColor: colorTokens.brand,
          tabBarInactiveTintColor: colorTokens.textSecondary,
          tabBarLabelStyle: {
            fontSize: 10,
            fontWeight: '600',
            textTransform: 'none',
            marginTop: 2,
          },
          tabBarIndicatorStyle: {
            height: 0,
          },
          tabBarItemStyle: {
            width: 85,
            flexDirection: 'column',
            paddingTop: 6,
            paddingBottom: 8,
          },
          tabBarShowIcon: true,
        }}
      >
      <Tab.Screen
        name="Dashboard"
        component={ClientDashboard}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="view-dashboard" size={22} color={color} />
          ),
          tabBarLabel: 'Inicio',
        }}
      />
      <Tab.Screen
        name="Memberships"
        component={MembershipsScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="card-account-details" size={22} color={color} />
          ),
          tabBarLabel: 'Membresías',
        }}
      />
      <Tab.Screen
        name="Plans"
        component={PlansScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="trophy-variant" size={22} color={color} />
          ),
          tabBarLabel: 'Planes',
        }}
      />
      {/* OCULTO TEMPORALMENTE - Pagos en desarrollo */}
      {/* <Tab.Screen
        name="Payments"
        component={PaymentsScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="credit-card" size={22} color={color} />
          ),
          tabBarLabel: 'Pagos',
        }}
      /> */}
      <Tab.Screen
        name="Purchases"
        component={PurchasesScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="shopping" size={22} color={color} />
          ),
          tabBarLabel: 'Compras',
        }}
      />
      <Tab.Screen
        name="Nutrition"
        component={NutritionScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="nutrition" size={22} color={color} />
          ),
          tabBarLabel: 'Nutrición',
        }}
      />
      <Tab.Screen
        name="Attendance"
        component={AttendanceScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="clock-check-outline" size={22} color={color} />
          ),
          tabBarLabel: 'Asistencias',
        }}
      />
      <Tab.Screen
        name="Exercises"
        component={ExercisesScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="dumbbell" size={22} color={color} />
          ),
          tabBarLabel: 'Ejercicios',
        }}
      />
      <Tab.Screen
        name="MyRoutines"
        component={MyRoutinesScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="account-star" size={22} color={color} />
          ),
          tabBarLabel: 'Mis Rutinas',
        }}
      />
      <Tab.Screen
        name="RoutinesLibrary"
        component={RoutinesLibraryScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="book-open-variant" size={22} color={color} />
          ),
          tabBarLabel: 'Biblioteca',
        }}
      />
      <Tab.Screen
        name="Surveys"
        component={SurveysScreen}
        options={{
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons name="clipboard-text" size={22} color={color} />
          ),
          tabBarLabel: 'Encuestas',
        }}
      />
    </Tab.Navigator>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTokens.black,
  },
  customHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colorTokens.black,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    paddingVertical: 12,
    paddingHorizontal: 0,
  },
  logoContainer: {
    marginLeft: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: {
    width: 120,
    height: 40,
  },
  avatarButton: {
    marginRight: 12,
  },
  avatar: {
    backgroundColor: colorTokens.brand,
  },
  avatarLabel: {
    fontSize: 14,
    fontWeight: '800',
  },
  menuContent: {
    backgroundColor: colorTokens.surfaceLevel2,
    marginTop: 8,
    minWidth: 220,
  },
  menuHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  menuName: {
    fontSize: 15,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginBottom: 4,
  },
  menuEmail: {
    fontSize: 12,
    color: colorTokens.textSecondary,
  },
  logoutText: {
    color: colorTokens.danger,
    fontWeight: '600',
  },
  dialog: {
    backgroundColor: colorTokens.surfaceLevel2,
  },
  dialogTitle: {
    color: colorTokens.textPrimary,
    fontSize: 20,
    fontWeight: '700',
  },
  dialogText: {
    color: colorTokens.textSecondary,
    fontSize: 15,
  },
});
