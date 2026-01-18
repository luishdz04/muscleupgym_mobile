/**
 * UsersScreen - Pantalla de gestión de usuarios (Admin)
 * Versión móvil simplificada del dashboard web
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Card, Text, Avatar, Chip, IconButton, Button, TextInput as PaperInput } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import DateTimePicker from '@react-native-community/datetimepicker';
import Toast from 'react-native-toast-message';
import { colorTokens, shadows } from '../config/theme';
import { supabase } from '../lib/supabase';
import SkeletonCard from '../components/SkeletonCard';
import { lightHaptic, successHaptic, errorHaptic } from '../utils/haptics';

interface Address {
  street: string;
  number: string;
  neighborhood: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
}

interface EmergencyContact {
  name: string;
  phone: string;
  medicalCondition: string;
  bloodType: string;
}

interface MembershipInfo {
  referredBy: string;
  mainMotivation: string;
  receivePlans: boolean;
  trainingLevel: string;
}

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  rol: string;
  whatsapp?: string;
  birthDate?: string;
  gender?: string;
  maritalStatus?: string;
  profilePictureUrl?: string;
  signatureUrl?: string;
  contractPdfUrl?: string;
  fingerprint?: boolean;
  emailSent?: boolean;
  whatsappSent?: boolean;
  emailConfirmed?: boolean;
  points_balance?: number;
  createdAt?: string;
  updatedAt?: string;
  // Campos adicionales de dirección (JSON en DB)
  address?: Address;
  // Campos adicionales de contacto emergencia (JSON en DB)
  emergencyContact?: EmergencyContact;
  // Campos adicionales de membresía (JSON en DB)
  membershipInfo?: MembershipInfo;
}

export default function UsersScreen() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Estados para modales
  const [viewModalVisible, setViewModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<User>>({});
  const [currentSection, setCurrentSection] = useState(0); // Para navegar entre secciones del modal

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      // Cargar usuarios (solo clientes)
      const { data: usersData, error: usersError } = await supabase
        .from('Users')
        .select('*')
        .eq('rol', 'cliente')
        .order('createdAt', { ascending: false });

      if (usersError) throw usersError;

      // Cargar direcciones
      const { data: addressesData } = await supabase
        .from('addresses')
        .select('userId, street, number, neighborhood, city, state, postalCode, country');

      // Cargar contactos de emergencia
      const { data: emergencyData } = await supabase
        .from('emergency_contacts')
        .select('userId, name, phone, medicalCondition, bloodType');

      // Cargar información de membresía
      const { data: membershipInfoData } = await supabase
        .from('membership_info')
        .select('userId, referredBy, mainMotivation, receivePlans, trainingLevel');

      // Combinar datos
      const usersWithRelations = (usersData || []).map(user => ({
        ...user,
        address: addressesData?.find(addr => addr.userId === user.id),
        emergencyContact: emergencyData?.find(ec => ec.userId === user.id),
        membershipInfo: membershipInfoData?.find(mi => mi.userId === user.id),
      }));

      setUsers(usersWithRelations);
    } catch (error: any) {
      console.error('❌ [USERS] Error:', error);
      errorHaptic();
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'No se pudieron cargar los usuarios',
      });
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    lightHaptic();
    setRefreshing(true);
    await loadUsers();
    successHaptic();
    setRefreshing(false);
  };

  // Filtrado de usuarios
  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return users;

    const query = searchQuery.toLowerCase();
    return users.filter(
      (user) =>
        user.firstName.toLowerCase().includes(query) ||
        user.lastName.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query)
    );
  }, [users, searchQuery]);

  // Estadísticas
  const stats = useMemo(() => {
    return {
      total: users.length,
      withPhotos: users.filter((u) => u.profilePictureUrl).length,
      withFingerprint: users.filter((u) => u.fingerprint).length,
      withEmail: users.filter((u) => u.emailSent).length,
    };
  }, [users]);

  const handleViewUser = (user: User) => {
    lightHaptic();
    setSelectedUser(user);
    setViewModalVisible(true);
  };

  const handleEditUser = (user: User) => {
    lightHaptic();
    setSelectedUser(user);
    setEditFormData({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      whatsapp: user.whatsapp || '',
      gender: user.gender || '',
      maritalStatus: user.maritalStatus || '',
      birthDate: user.birthDate || '',
      // Dirección
      address: user.address || {
        street: '',
        number: '',
        neighborhood: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'México'
      },
      // Contacto de emergencia
      emergencyContact: user.emergencyContact || {
        name: '',
        phone: '',
        medicalCondition: '',
        bloodType: ''
      },
      // Información de membresía
      membershipInfo: user.membershipInfo || {
        referredBy: '',
        mainMotivation: '',
        receivePlans: false,
        trainingLevel: 'principiante'
      }
    });
    setEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedUser) return;

    lightHaptic();
    try {
      // 1. Actualizar tabla Users
      const { error: userError } = await supabase
        .from('Users')
        .update({
          firstName: editFormData.firstName,
          lastName: editFormData.lastName,
          email: editFormData.email,
          whatsapp: editFormData.whatsapp,
          gender: editFormData.gender,
          maritalStatus: editFormData.maritalStatus,
          birthDate: editFormData.birthDate,
          updatedAt: new Date().toISOString(),
        })
        .eq('id', selectedUser.id);

      if (userError) throw userError;

      // 2. Guardar/actualizar dirección en tabla addresses
      if (editFormData.address) {
        const { error: addressError } = await supabase
          .from('addresses')
          .upsert({
            userId: selectedUser.id,
            street: editFormData.address.street,
            number: editFormData.address.number,
            neighborhood: editFormData.address.neighborhood,
            city: editFormData.address.city,
            state: editFormData.address.state,
            postalCode: editFormData.address.postalCode,
            country: editFormData.address.country || 'México',
          }, {
            onConflict: 'userId'
          });

        if (addressError) console.warn('⚠️ [ADDRESS] Error:', addressError);
      }

      // 3. Guardar/actualizar contacto de emergencia en tabla emergency_contacts
      if (editFormData.emergencyContact) {
        const { error: emergencyError } = await supabase
          .from('emergency_contacts')
          .upsert({
            userId: selectedUser.id,
            name: editFormData.emergencyContact.name,
            phone: editFormData.emergencyContact.phone,
            medicalCondition: editFormData.emergencyContact.medicalCondition,
            bloodType: editFormData.emergencyContact.bloodType,
          }, {
            onConflict: 'userId'
          });

        if (emergencyError) console.warn('⚠️ [EMERGENCY] Error:', emergencyError);
      }

      // 4. Guardar/actualizar información de membresía en tabla membership_info
      if (editFormData.membershipInfo) {
        const { error: membershipError } = await supabase
          .from('membership_info')
          .upsert({
            userId: selectedUser.id,
            referredBy: editFormData.membershipInfo.referredBy,
            mainMotivation: editFormData.membershipInfo.mainMotivation,
            receivePlans: editFormData.membershipInfo.receivePlans,
            trainingLevel: editFormData.membershipInfo.trainingLevel,
          }, {
            onConflict: 'userId'
          });

        if (membershipError) console.warn('⚠️ [MEMBERSHIP] Error:', membershipError);
      }

      successHaptic();
      Toast.show({
        type: 'success',
        text1: 'Usuario actualizado',
        text2: 'Los cambios se guardaron correctamente',
      });

      setEditModalVisible(false);
      setSelectedUser(null);
      setEditFormData({});
      setCurrentSection(0);
      await loadUsers();
    } catch (error: any) {
      console.error('❌ [UPDATE] Error:', error);
      errorHaptic();
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'No se pudo actualizar el usuario',
      });
    }
  };

  if (loading) {
    return (
      <ScrollView style={styles.container}>
        <View style={{ paddingTop: 16 }}>
          <SkeletonCard variant="default" />
          <SkeletonCard variant="default" />
          <SkeletonCard variant="default" />
          <SkeletonCard variant="default" />
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colorTokens.brand}
          colors={[colorTokens.brand]}
        />
      }
    >
      {/* Barra de búsqueda */}
      <View style={styles.searchContainer}>
        <MaterialCommunityIcons
          name="magnify"
          size={20}
          color={colorTokens.textSecondary}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por nombre o email..."
          placeholderTextColor={colorTokens.textSecondary}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity
            onPress={() => {
              lightHaptic();
              setSearchQuery('');
            }}
          >
            <MaterialCommunityIcons
              name="close-circle"
              size={20}
              color={colorTokens.textSecondary}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Estadísticas en chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.statsContainer}
      >
        <Chip
          icon="account-group"
          style={[styles.statChip, { backgroundColor: `${colorTokens.brand}15` }]}
          textStyle={{ color: colorTokens.brand, fontWeight: '600' }}
        >
          {stats.total} usuarios
        </Chip>
        <Chip
          icon="camera"
          style={[styles.statChip, { backgroundColor: `${colorTokens.success}15` }]}
          textStyle={{ color: colorTokens.success, fontWeight: '600' }}
        >
          {stats.withPhotos} fotos
        </Chip>
        <Chip
          icon="fingerprint"
          style={[styles.statChip, { backgroundColor: `${colorTokens.warning}15` }]}
          textStyle={{ color: colorTokens.warning, fontWeight: '600' }}
        >
          {stats.withFingerprint} huellas
        </Chip>
        <Chip
          icon="email"
          style={[styles.statChip, { backgroundColor: `${colorTokens.info}15` }]}
          textStyle={{ color: colorTokens.info, fontWeight: '600' }}
        >
          {stats.withEmail} emails
        </Chip>
      </ScrollView>

      {/* Lista de usuarios */}
      <View style={styles.listContainer}>
        {filteredUsers.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialCommunityIcons
              name="account-search"
              size={64}
              color={colorTokens.textMuted}
            />
            <Text style={styles.emptyText}>
              {searchQuery ? 'No se encontraron usuarios' : 'No hay usuarios registrados'}
            </Text>
          </View>
        ) : (
          filteredUsers.map((user) => (
            <UserCard
              key={user.id}
              user={user}
              onView={handleViewUser}
              onEdit={handleEditUser}
            />
          ))
        )}
      </View>

      {/* Modal Ver Detalles */}
      <ViewUserModal
        visible={viewModalVisible}
        user={selectedUser}
        onClose={() => {
          lightHaptic();
          setViewModalVisible(false);
          setSelectedUser(null);
        }}
      />

      {/* Modal Editar Usuario */}
      <EditUserModal
        visible={editModalVisible}
        user={selectedUser}
        formData={editFormData}
        currentSection={currentSection}
        onSectionChange={setCurrentSection}
        onChangeField={(field, value, nested) => {
          if (nested) {
            // Actualizar campo anidado
            setEditFormData((prev) => ({
              ...prev,
              [nested.parent]: {
                ...(prev[nested.parent as keyof User] as any),
                [nested.key]: value
              }
            }));
          } else {
            // Actualizar campo de primer nivel
            setEditFormData((prev) => ({ ...prev, [field]: value }));
          }
        }}
        onSave={handleSaveEdit}
        onClose={() => {
          lightHaptic();
          setEditModalVisible(false);
          setSelectedUser(null);
          setEditFormData({});
          setCurrentSection(0); // Reset a primera sección
        }}
      />
    </ScrollView>
  );
}

interface UserCardProps {
  user: User;
  onView: (user: User) => void;
  onEdit: (user: User) => void;
}

function UserCard({ user, onView, onEdit }: UserCardProps) {
  const getInitials = () => {
    const firstInitial = user.firstName?.charAt(0).toUpperCase() || '';
    const lastInitial = user.lastName?.charAt(0).toUpperCase() || '';
    return firstInitial + lastInitial || '?';
  };

  return (
    <Card style={[styles.userCard, shadows.medium]}>
      <Card.Content style={styles.cardContent}>
        {/* Avatar y nombre */}
        <View style={styles.userHeader}>
          {user.profilePictureUrl ? (
            <Avatar.Image size={56} source={{ uri: user.profilePictureUrl }} />
          ) : (
            <Avatar.Text
              size={56}
              label={getInitials()}
              style={{ backgroundColor: colorTokens.brand }}
              color={colorTokens.black}
              labelStyle={{ fontSize: 20, fontWeight: '800' }}
            />
          )}

          <View style={styles.userInfo}>
            <Text style={styles.userName}>
              {user.firstName} {user.lastName}
            </Text>
            <Text style={styles.userEmail}>{user.email}</Text>
            {user.whatsapp && (
              <View style={styles.whatsappContainer}>
                <MaterialCommunityIcons
                  name="whatsapp"
                  size={14}
                  color={colorTokens.success}
                />
                <Text style={styles.whatsappText}>{user.whatsapp}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Badges de estado */}
        <View style={styles.badgesContainer}>
          {user.fingerprint && (
            <View style={styles.badge}>
              <MaterialCommunityIcons
                name="fingerprint"
                size={14}
                color={colorTokens.success}
              />
              <Text style={[styles.badgeText, { color: colorTokens.success }]}>
                Huella
              </Text>
            </View>
          )}
          {user.emailSent && (
            <View style={styles.badge}>
              <MaterialCommunityIcons
                name="email-check"
                size={14}
                color={colorTokens.info}
              />
              <Text style={[styles.badgeText, { color: colorTokens.info }]}>Email</Text>
            </View>
          )}
          {user.whatsappSent && (
            <View style={styles.badge}>
              <MaterialCommunityIcons
                name="whatsapp"
                size={14}
                color={colorTokens.success}
              />
              <Text style={[styles.badgeText, { color: colorTokens.success }]}>
                WhatsApp
              </Text>
            </View>
          )}
        </View>

        {/* Acciones */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: `${colorTokens.info}15` }]}
            onPress={() => onView(user)}
          >
            <MaterialCommunityIcons name="eye" size={20} color={colorTokens.info} />
            <Text style={[styles.actionText, { color: colorTokens.info }]}>Ver Detalles</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: `${colorTokens.brand}15` }]}
            onPress={() => onEdit(user)}
          >
            <MaterialCommunityIcons name="pencil" size={20} color={colorTokens.brand} />
            <Text style={[styles.actionText, { color: colorTokens.brand }]}>Editar</Text>
          </TouchableOpacity>
        </View>
      </Card.Content>
    </Card>
  );
}

// Modal Ver Detalles
interface ViewUserModalProps {
  visible: boolean;
  user: User | null;
  onClose: () => void;
}

function ViewUserModal({ visible, user, onClose }: ViewUserModalProps) {
  if (!user) return null;

  const getInitials = () => {
    const firstInitial = user.firstName?.charAt(0).toUpperCase() || '';
    const lastInitial = user.lastName?.charAt(0).toUpperCase() || '';
    return firstInitial + lastInitial || '?';
  };

  // Calcular completitud del perfil
  const calculateCompleteness = () => {
    const requiredFields = [
      Boolean(user.profilePictureUrl),
      Boolean(user.signatureUrl),
      Boolean(user.contractPdfUrl),
      Boolean(user.fingerprint),
      Boolean(user.emailSent),
      Boolean(user.whatsappSent),
      Boolean(user.birthDate),
      Boolean(user.whatsapp),
    ];
    const completedFields = requiredFields.filter(field => field === true).length;
    return Math.round((completedFields / requiredFields.length) * 100);
  };

  const completeness = calculateCompleteness();

  const getCompletenessColor = () => {
    if (completeness >= 80) return colorTokens.success;
    if (completeness >= 50) return colorTokens.warning;
    return colorTokens.danger;
  };

  const calculateAge = () => {
    if (!user.birthDate) return null;
    const today = new Date();
    const birth = new Date(user.birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age;
  };

  const age = calculateAge();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Detalles del Usuario</Text>
            <TouchableOpacity onPress={onClose}>
              <MaterialCommunityIcons name="close" size={24} color={colorTokens.textPrimary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            {/* Avatar y nombre */}
            <View style={styles.modalAvatarSection}>
              {user.profilePictureUrl ? (
                <Avatar.Image size={96} source={{ uri: user.profilePictureUrl }} />
              ) : (
                <Avatar.Text
                  size={96}
                  label={getInitials()}
                  style={{ backgroundColor: colorTokens.brand }}
                  color={colorTokens.black}
                  labelStyle={{ fontSize: 36, fontWeight: '800' }}
                />
              )}
              <Text style={styles.modalUserName}>
                {user.firstName} {user.lastName}
              </Text>
              <Chip
                icon={() => <MaterialCommunityIcons name="account-badge" size={14} color={colorTokens.brand} />}
                style={{ backgroundColor: `${colorTokens.brand}20`, marginTop: 8 }}
                textStyle={{ color: colorTokens.brand, fontWeight: '600', fontSize: 12 }}
              >
                {user.rol === 'admin' ? 'Administrador' : user.rol === 'empleado' ? 'Empleado' : 'Cliente'}
              </Chip>
            </View>

            {/* Barra de completitud */}
            <View style={styles.completenessContainer}>
              <View style={styles.completenessHeader}>
                <Text style={styles.completenessLabel}>Completitud del Perfil</Text>
                <Text style={[styles.completenessPercentage, { color: getCompletenessColor() }]}>
                  {completeness}%
                </Text>
              </View>
              <View style={styles.progressBarBackground}>
                <View style={[
                  styles.progressBarFill,
                  { width: `${completeness}%`, backgroundColor: getCompletenessColor() }
                ]} />
              </View>
              <Text style={styles.completenessSubtext}>
                {Math.round((completeness / 100) * 8)} de 8 campos completados
              </Text>
            </View>

            {/* Información Personal */}
            <Text style={styles.sectionTitle}>Información Personal</Text>
            <View style={styles.detailsContainer}>
              <DetailRow icon="email" label="Email" value={user.email} />
              {user.whatsapp && (
                <DetailRow icon="whatsapp" label="WhatsApp" value={user.whatsapp} />
              )}
              {user.gender && (
                <DetailRow icon="gender-male-female" label="Género" value={user.gender} />
              )}
              {user.birthDate && (
                <DetailRow
                  icon="cake-variant"
                  label="Fecha de Nacimiento"
                  value={`${new Date(user.birthDate).toLocaleDateString('es-MX')}${age ? ` (${age} años)` : ''}`}
                />
              )}
              {user.maritalStatus && (
                <DetailRow icon="heart" label="Estado Civil" value={user.maritalStatus} />
              )}
              {user.points_balance !== undefined && (
                <DetailRow icon="star" label="Puntos" value={user.points_balance.toString()} />
              )}
            </View>

            {/* Estado de Documentos */}
            <Text style={styles.sectionTitle}>Estado de Documentos</Text>
            <View style={styles.statusesContainer}>
              <View style={styles.statusRow}>
                <StatusBadge
                  icon="image"
                  label="Foto de Perfil"
                  active={Boolean(user.profilePictureUrl)}
                />
                <StatusBadge
                  icon="draw"
                  label="Firma"
                  active={Boolean(user.signatureUrl)}
                />
              </View>
              <View style={styles.statusRow}>
                <StatusBadge
                  icon="file-document"
                  label="Contrato PDF"
                  active={Boolean(user.contractPdfUrl)}
                />
                <StatusBadge
                  icon="fingerprint"
                  label="Huella"
                  active={user.fingerprint || false}
                />
              </View>
            </View>

            {/* Estado de Comunicación */}
            <Text style={styles.sectionTitle}>Estado de Comunicación</Text>
            <View style={styles.statusesContainer}>
              <View style={styles.statusRow}>
                <StatusBadge
                  icon="email-check"
                  label="Email Enviado"
                  active={user.emailSent || false}
                />
                <StatusBadge
                  icon="whatsapp"
                  label="WhatsApp Enviado"
                  active={user.whatsappSent || false}
                />
              </View>
              <View style={styles.statusRow}>
                <StatusBadge
                  icon="check-circle"
                  label="Email Confirmado"
                  active={user.emailConfirmed || false}
                />
              </View>
            </View>

            {/* Información del Sistema */}
            <Text style={styles.sectionTitle}>Información del Sistema</Text>
            <View style={styles.detailsContainer}>
              {user.createdAt && (
                <DetailRow
                  icon="calendar-clock"
                  label="Registrado"
                  value={new Date(user.createdAt).toLocaleDateString('es-MX', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                />
              )}
              {user.updatedAt && (
                <DetailRow
                  icon="update"
                  label="Última Actualización"
                  value={new Date(user.updatedAt).toLocaleDateString('es-MX', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}
                />
              )}
              <DetailRow
                icon="identifier"
                label="ID del Usuario"
                value={user.id.substring(0, 8) + '...'}
                valueStyle={{ fontFamily: 'monospace', fontSize: 12 }}
              />
            </View>
          </ScrollView>

          <Button
            mode="contained"
            onPress={onClose}
            style={styles.modalCloseButton}
            buttonColor={colorTokens.brand}
          >
            Cerrar
          </Button>
        </View>
      </View>
    </Modal>
  );
}

// Modal Editar Usuario
interface EditUserModalProps {
  visible: boolean;
  user: User | null;
  formData: Partial<User>;
  onChangeField: (field: string, value: any, nested?: { parent: string, key: string }) => void;
  onSave: () => void;
  onClose: () => void;
  currentSection: number;
  onSectionChange: (section: number) => void;
}

function EditUserModal({ visible, user, formData, onChangeField, onSave, onClose, currentSection, onSectionChange }: EditUserModalProps) {
  if (!user) return null;

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(
    formData.birthDate ? new Date(formData.birthDate) : new Date()
  );

  const sections = [
    { title: 'Información Personal', icon: 'account' },
    { title: 'Dirección', icon: 'home-city' },
    { title: 'Contacto de Emergencia', icon: 'hospital' },
    { title: 'Información de Membresía', icon: 'card-account-details' }
  ];

  const handleDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }

    if (selectedDate) {
      setTempDate(selectedDate);
      if (Platform.OS === 'android' || event.type === 'set') {
        // Formato YYYY-MM-DD para la base de datos
        const formattedDate = selectedDate.toISOString().split('T')[0];
        onChangeField('birthDate', formattedDate);
      }
    }
  };

  const formatDateForDisplay = (dateString?: string) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('es-MX', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const renderSectionContent = () => {
    switch (currentSection) {
      case 0: // Información Personal
        return (
          <View>
            <Text style={styles.inputSectionTitle}>Información Básica</Text>
            <PaperInput
              label="Nombre *"
              value={formData.firstName || ''}
              onChangeText={(text) => onChangeField('firstName', text)}
              mode="outlined"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
            />

            <PaperInput
              label="Apellido *"
              value={formData.lastName || ''}
              onChangeText={(text) => onChangeField('lastName', text)}
              mode="outlined"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
            />

            <PaperInput
              label="Email *"
              value={formData.email || ''}
              onChangeText={(text) => onChangeField('email', text)}
              mode="outlined"
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
            />

            <PaperInput
              label="WhatsApp"
              value={formData.whatsapp || ''}
              onChangeText={(text) => onChangeField('whatsapp', text)}
              mode="outlined"
              keyboardType="phone-pad"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
              placeholder="+52 1 234 567 8900"
            />

            <Text style={[styles.inputSectionTitle, { marginTop: 16 }]}>Información Personal</Text>
            <PaperInput
              label="Género"
              value={formData.gender || ''}
              onChangeText={(text) => onChangeField('gender', text)}
              mode="outlined"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
              placeholder="Masculino, Femenino, Otro"
            />

            {/* Fecha de Nacimiento con DatePicker */}
            <TouchableOpacity
              onPress={() => {
                lightHaptic();
                setShowDatePicker(true);
              }}
              style={styles.datePickerButton}
            >
              <View style={styles.datePickerContent}>
                <MaterialCommunityIcons name="calendar" size={20} color={colorTokens.brand} />
                <View style={styles.datePickerTextContainer}>
                  <Text style={styles.datePickerLabel}>Fecha de Nacimiento</Text>
                  <Text style={styles.datePickerValue}>
                    {formData.birthDate ? formatDateForDisplay(formData.birthDate) : 'Seleccionar fecha'}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>

            {showDatePicker && (
              <DateTimePicker
                value={tempDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={handleDateChange}
                maximumDate={new Date()}
                minimumDate={new Date(1900, 0, 1)}
                locale="es-MX"
              />
            )}

            <PaperInput
              label="Estado Civil"
              value={formData.maritalStatus || ''}
              onChangeText={(text) => onChangeField('maritalStatus', text)}
              mode="outlined"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
              placeholder="Soltero, Casado, Divorciado, Viudo"
            />
          </View>
        );

      case 1: // Dirección
        return (
          <View>
            <Text style={styles.inputSectionTitle}>Dirección del Usuario</Text>
            <PaperInput
              label="Calle"
              value={formData.address?.street || ''}
              onChangeText={(text) => onChangeField('street', text, { parent: 'address', key: 'street' })}
              mode="outlined"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
            />

            <PaperInput
              label="Número"
              value={formData.address?.number || ''}
              onChangeText={(text) => onChangeField('number', text, { parent: 'address', key: 'number' })}
              mode="outlined"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
            />

            <PaperInput
              label="Colonia"
              value={formData.address?.neighborhood || ''}
              onChangeText={(text) => onChangeField('neighborhood', text, { parent: 'address', key: 'neighborhood' })}
              mode="outlined"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
            />

            <PaperInput
              label="Ciudad"
              value={formData.address?.city || ''}
              onChangeText={(text) => onChangeField('city', text, { parent: 'address', key: 'city' })}
              mode="outlined"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
            />

            <PaperInput
              label="Estado"
              value={formData.address?.state || ''}
              onChangeText={(text) => onChangeField('state', text, { parent: 'address', key: 'state' })}
              mode="outlined"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
            />

            <PaperInput
              label="Código Postal"
              value={formData.address?.postalCode || ''}
              onChangeText={(text) => onChangeField('postalCode', text, { parent: 'address', key: 'postalCode' })}
              mode="outlined"
              keyboardType="numeric"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
            />

            <PaperInput
              label="País"
              value={formData.address?.country || 'México'}
              onChangeText={(text) => onChangeField('country', text, { parent: 'address', key: 'country' })}
              mode="outlined"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
            />
          </View>
        );

      case 2: // Contacto de Emergencia
        return (
          <View>
            <Text style={styles.inputSectionTitle}>Contacto de Emergencia</Text>
            <PaperInput
              label="Nombre Completo"
              value={formData.emergencyContact?.name || ''}
              onChangeText={(text) => onChangeField('name', text, { parent: 'emergencyContact', key: 'name' })}
              mode="outlined"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
            />

            <PaperInput
              label="Teléfono"
              value={formData.emergencyContact?.phone || ''}
              onChangeText={(text) => onChangeField('phone', text, { parent: 'emergencyContact', key: 'phone' })}
              mode="outlined"
              keyboardType="phone-pad"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
              placeholder="+52 1 234 567 8900"
            />

            <PaperInput
              label="Tipo de Sangre"
              value={formData.emergencyContact?.bloodType || ''}
              onChangeText={(text) => onChangeField('bloodType', text, { parent: 'emergencyContact', key: 'bloodType' })}
              mode="outlined"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
              placeholder="A+, O-, AB+, etc."
            />

            <PaperInput
              label="Condición Médica"
              value={formData.emergencyContact?.medicalCondition || ''}
              onChangeText={(text) => onChangeField('medicalCondition', text, { parent: 'emergencyContact', key: 'medicalCondition' })}
              mode="outlined"
              multiline
              numberOfLines={3}
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
              placeholder="Alergias, medicamentos, condiciones médicas relevantes"
            />
          </View>
        );

      case 3: // Información de Membresía
        return (
          <View>
            <Text style={styles.inputSectionTitle}>Información de Registro</Text>
            <PaperInput
              label="¿Cómo te enteraste del gimnasio?"
              value={formData.membershipInfo?.referredBy || ''}
              onChangeText={(text) => onChangeField('referredBy', text, { parent: 'membershipInfo', key: 'referredBy' })}
              mode="outlined"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
              placeholder="Redes sociales, Recomendación, Google..."
            />

            <PaperInput
              label="Motivación Principal"
              value={formData.membershipInfo?.mainMotivation || ''}
              onChangeText={(text) => onChangeField('mainMotivation', text, { parent: 'membershipInfo', key: 'mainMotivation' })}
              mode="outlined"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
              placeholder="Bajar de peso, Aumentar masa muscular..."
            />

            <PaperInput
              label="Nivel de Entrenamiento"
              value={formData.membershipInfo?.trainingLevel || ''}
              onChangeText={(text) => onChangeField('trainingLevel', text, { parent: 'membershipInfo', key: 'trainingLevel' })}
              mode="outlined"
              style={styles.input}
              outlineColor={colorTokens.border}
              activeOutlineColor={colorTokens.brand}
              textColor={colorTokens.textPrimary}
              theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
              placeholder="Principiante, Intermedio, Avanzado"
            />

            <View style={{ marginBottom: 16, paddingVertical: 12, paddingHorizontal: 16, backgroundColor: colorTokens.surfaceLevel1, borderRadius: 12, borderWidth: 1, borderColor: colorTokens.border }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ color: colorTokens.textPrimary, fontSize: 14, fontWeight: '500' }}>
                  ¿Desea recibir planes de entrenamiento?
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    lightHaptic();
                    onChangeField('receivePlans', !formData.membershipInfo?.receivePlans, { parent: 'membershipInfo', key: 'receivePlans' });
                  }}
                  style={{
                    width: 50,
                    height: 28,
                    borderRadius: 14,
                    backgroundColor: formData.membershipInfo?.receivePlans ? colorTokens.success : colorTokens.neutral700,
                    padding: 2,
                    justifyContent: 'center',
                    alignItems: formData.membershipInfo?.receivePlans ? 'flex-end' : 'flex-start'
                  }}
                >
                  <View style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: colorTokens.white
                  }} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
        <View style={styles.modalContent}>
          {/* Header */}
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>Editar Usuario</Text>
              <Text style={styles.modalSubtitle}>{sections[currentSection].title}</Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <MaterialCommunityIcons name="close" size={24} color={colorTokens.textPrimary} />
            </TouchableOpacity>
          </View>

          {/* Section Indicators */}
          <View style={styles.sectionIndicators}>
            {sections.map((section, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.sectionIndicator,
                  index === currentSection && styles.sectionIndicatorActive
                ]}
                onPress={() => {
                  lightHaptic();
                  onSectionChange(index);
                }}
              >
                <MaterialCommunityIcons
                  // @ts-ignore - MaterialCommunityIcons type is too strict
                  name={section.icon}
                  size={20}
                  color={index === currentSection ? colorTokens.brand : colorTokens.textSecondary}
                />
              </TouchableOpacity>
            ))}
          </View>

          {/* Content */}
          <ScrollView style={styles.modalBody}>
            {renderSectionContent()}
          </ScrollView>

          {/* Navigation & Actions */}
          <View style={styles.modalActions}>
            {currentSection > 0 && (
              <Button
                mode="outlined"
                onPress={() => {
                  lightHaptic();
                  onSectionChange(currentSection - 1);
                }}
                style={styles.modalButton}
                textColor={colorTokens.textSecondary}
                icon="chevron-left"
              >
                Anterior
              </Button>
            )}

            {currentSection < sections.length - 1 ? (
              <Button
                mode="contained"
                onPress={() => {
                  lightHaptic();
                  onSectionChange(currentSection + 1);
                }}
                style={styles.modalButton}
                buttonColor={colorTokens.brand}
                icon="chevron-right"
                contentStyle={{ flexDirection: 'row-reverse' }}
              >
                Siguiente
              </Button>
            ) : (
              <Button
                mode="contained"
                onPress={onSave}
                style={styles.modalButton}
                buttonColor={colorTokens.success}
                icon="check"
              >
                Guardar Todo
              </Button>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Componente auxiliar para mostrar detalles
interface DetailRowProps {
  icon: string;
  label: string;
  value: string;
  valueStyle?: any;
}

function DetailRow({ icon, label, value, valueStyle }: DetailRowProps) {
  return (
    <View style={styles.detailRow}>
      <MaterialCommunityIcons name={icon as any} size={20} color={colorTokens.brand} />
      <View style={styles.detailTextContainer}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={[styles.detailValue, valueStyle]}>{value}</Text>
      </View>
    </View>
  );
}

// Componente auxiliar para badges de estado
interface StatusBadgeProps {
  icon: string;
  label: string;
  active: boolean;
}

function StatusBadge({ icon, label, active }: StatusBadgeProps) {
  return (
    <View
      style={[
        styles.statusBadge,
        { backgroundColor: active ? `${colorTokens.success}15` : `${colorTokens.danger}15` },
      ]}
    >
      <MaterialCommunityIcons
        // @ts-ignore - MaterialCommunityIcons type is too strict
        name={active ? icon : 'close-circle'}
        size={16}
        color={active ? colorTokens.success : colorTokens.danger}
      />
      <Text style={[styles.statusLabel, { color: active ? colorTokens.success : colorTokens.danger }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTokens.black,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 12,
    paddingHorizontal: 16,
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 48,
    color: colorTokens.textPrimary,
    fontSize: 15,
  },
  statsContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 8,
  },
  statChip: {
    marginRight: 8,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    marginTop: 16,
    fontSize: 16,
    color: colorTokens.textMuted,
    textAlign: 'center',
  },
  userCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardContent: {
    padding: 16,
  },
  userHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  userInfo: {
    flex: 1,
    marginLeft: 12,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 13,
    color: colorTokens.textSecondary,
    marginBottom: 4,
  },
  whatsappContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  whatsappText: {
    fontSize: 12,
    color: colorTokens.success,
    fontWeight: '500',
  },
  badgesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  // Estilos de modales
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 24,
    width: '100%',
    maxHeight: '85%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colorTokens.textPrimary,
  },
  modalSubtitle: {
    fontSize: 14,
    fontWeight: '500',
    color: colorTokens.brand,
    marginTop: 4,
  },
  sectionIndicators: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  sectionIndicator: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colorTokens.surfaceLevel1,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  sectionIndicatorActive: {
    backgroundColor: `${colorTokens.brand}20`,
    borderColor: colorTokens.brand,
  },
  inputSectionSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colorTokens.textSecondary,
    marginBottom: 12,
  },
  datePickerButton: {
    backgroundColor: colorTokens.surfaceLevel1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colorTokens.border,
    padding: 16,
    marginBottom: 16,
  },
  datePickerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  datePickerTextContainer: {
    flex: 1,
  },
  datePickerLabel: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    marginBottom: 4,
  },
  datePickerValue: {
    fontSize: 16,
    color: colorTokens.textPrimary,
    fontWeight: '500',
  },
  modalBody: {
    padding: 20,
    maxHeight: '70%',
  },
  modalAvatarSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  modalUserName: {
    fontSize: 22,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginTop: 16,
  },
  detailsContainer: {
    marginBottom: 24,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  detailTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  detailLabel: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 15,
    color: colorTokens.textPrimary,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginBottom: 12,
  },
  statusesContainer: {
    marginTop: 8,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  statusBadge: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalCloseButton: {
    margin: 20,
    borderRadius: 12,
  },
  input: {
    marginBottom: 16,
    backgroundColor: colorTokens.surfaceLevel1,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalButton: {
    flex: 1,
    borderRadius: 12,
  },
  completenessContainer: {
    backgroundColor: colorTokens.surfaceLevel1,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  completenessHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  completenessLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colorTokens.textPrimary,
  },
  completenessPercentage: {
    fontSize: 20,
    fontWeight: '700',
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: colorTokens.surfaceLevel3,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  completenessSubtext: {
    fontSize: 12,
    color: colorTokens.textSecondary,
  },
  inputSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colorTokens.brand,
    marginBottom: 12,
    marginTop: 8,
  },
});
