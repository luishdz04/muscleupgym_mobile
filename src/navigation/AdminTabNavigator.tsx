import React, { useState } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StyleSheet, View, TouchableOpacity, Image } from 'react-native';
import Toast from 'react-native-toast-message';
import { colorTokens } from '../config/theme';
import AdminDashboard from '../screens/AdminDashboard';
import UsersScreen from '../screens/UsersScreen';
import RegisterMembershipScreen from '../screens/RegisterMembershipScreen';
import MembershipHistoryScreen from '../screens/MembershipHistoryScreen';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Avatar, Menu, Text, Dialog, Portal, Button } from 'react-native-paper';
import { useAuth } from '../contexts/AuthContext';
import { lightHaptic, successHaptic, errorHaptic } from '../utils/haptics';

// Placeholder screens (crearemos después)
function AccessHistoryScreen() {
  return null;
}

function SalesScreen() {
  return null;
}

// Screen de Membresías con diálogo de opciones
function MembershipsScreen({ navigation }: any) {
  const [dialogVisible, setDialogVisible] = useState(false);

  // Abrir diálogo al entrar
  React.useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      setDialogVisible(true);
    });
    return unsubscribe;
  }, [navigation]);

  const handleClose = () => {
    setDialogVisible(false);
    // Volver al Dashboard
    setTimeout(() => {
      navigation.navigate('Dashboard');
    }, 100);
  };

  const handleRegistrar = () => {
    lightHaptic();
    setDialogVisible(false);
    // @ts-ignore
    navigation.navigate('RegisterMembership');
  };

  const handleHistorial = () => {
    lightHaptic();
    setDialogVisible(false);
    // @ts-ignore
    navigation.navigate('MembershipHistory');
  };

  return (
    <View style={{ flex: 1, backgroundColor: colorTokens.black }}>
      <Portal>
        <Dialog
          visible={dialogVisible}
          onDismiss={handleClose}
          style={styles.membershipsDialog}
        >
          <Dialog.Title style={styles.dialogTitle}>Membresías</Dialog.Title>
          <Dialog.Content>
            <Text style={styles.dialogText}>Selecciona una opción:</Text>

            <TouchableOpacity
              onPress={handleRegistrar}
              style={styles.optionButton}
            >
              <MaterialCommunityIcons name="account-plus" size={32} color={colorTokens.brand} />
              <View style={styles.optionTextContainer}>
                <Text style={styles.optionTitle}>Registrar Membresía</Text>
                <Text style={styles.optionSubtitle}>Crear nueva membresía para un cliente</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color={colorTokens.textSecondary} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleHistorial}
              style={styles.optionButton}
            >
              <MaterialCommunityIcons name="history" size={32} color={colorTokens.info} />
              <View style={styles.optionTextContainer}>
                <Text style={styles.optionTitle}>Historial</Text>
                <Text style={styles.optionSubtitle}>Ver todas las membresías registradas</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color={colorTokens.textSecondary} />
            </TouchableOpacity>
          </Dialog.Content>
          <Dialog.Actions>
            <Button
              onPress={handleClose}
              textColor={colorTokens.textSecondary}
            >
              Cancelar
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}

// Stack Navigator para Membresías
const MembershipStack = createNativeStackNavigator();

function MembershipsStackNavigator() {
  return (
    <MembershipStack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <MembershipStack.Screen name="MembershipsHome" component={MembershipsScreen} />
      <MembershipStack.Screen name="RegisterMembership" component={RegisterMembershipScreen} />
      <MembershipStack.Screen name="MembershipHistory" component={MembershipHistoryScreen} />
    </MembershipStack.Navigator>
  );
}

const Tab = createBottomTabNavigator();

function HeaderLogo() {
  return (
    <View style={styles.logoContainer}>
      <Image
        source={require('../../assets/images/logo.png')}
        style={styles.headerLogo}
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

export default function AdminTabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: colorTokens.black,
          borderBottomWidth: 1,
          borderBottomColor: 'rgba(255, 255, 255, 0.1)',
        },
        headerTintColor: colorTokens.textPrimary,
        headerTitleStyle: {
          fontWeight: 'bold',
          fontSize: 18,
        },
        tabBarStyle: {
          backgroundColor: colorTokens.black,
          borderTopColor: colorTokens.border,
          borderTopWidth: 1,
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: colorTokens.brand,
        tabBarInactiveTintColor: colorTokens.textSecondary,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={AdminDashboard}
        options={{
          title: '',
          headerLeft: () => <HeaderLogo />,
          headerRight: () => <ProfileMenuHeader />,
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ color, size}) => (
            <MaterialCommunityIcons name="view-dashboard" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Usuarios"
        component={UsersScreen}
        options={{
          title: '',
          headerLeft: () => <HeaderLogo />,
          headerRight: () => <ProfileMenuHeader />,
          tabBarLabel: 'Usuarios',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account-group" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Membresías"
        component={MembershipsStackNavigator}
        options={{
          title: '',
          headerLeft: () => <HeaderLogo />,
          headerRight: () => <ProfileMenuHeader />,
          tabBarLabel: 'Membresías',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="card-account-details" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Accesos"
        component={AccessHistoryScreen}
        options={{
          title: '',
          headerLeft: () => <HeaderLogo />,
          headerRight: () => <ProfileMenuHeader />,
          tabBarLabel: 'Accesos',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="history" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  logoContainer: {
    marginLeft: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerLogo: {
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
  membershipsDialog: {
    backgroundColor: colorTokens.surfaceLevel2,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colorTokens.surfaceLevel1,
    padding: 16,
    borderRadius: 12,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  optionTextContainer: {
    flex: 1,
    marginLeft: 16,
  },
  optionTitle: {
    color: colorTokens.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  optionSubtitle: {
    color: colorTokens.textSecondary,
    fontSize: 13,
  },
});
