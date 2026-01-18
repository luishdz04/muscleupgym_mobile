import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  Dimensions,
  Image,
  TouchableOpacity,
  Modal
} from 'react-native';
import { Card, Text, Avatar, Chip, ActivityIndicator, Divider, IconButton, ProgressBar } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { AnimatedCircularProgress } from 'react-native-circular-progress';
import Toast from 'react-native-toast-message';
import { useAuth } from '../contexts/AuthContext';
import { colorTokens, shadows } from '../config/theme';
import { supabase } from '../lib/supabase';
import PDFViewer from '../components/PDFViewer';
import SkeletonCard from '../components/SkeletonCard';
import CrowdMeter from '../components/CrowdMeter';
import { lightHaptic } from '../utils/haptics';
import {
  formatDateForDisplay,
  formatTimestampDateOnly,
  calculateAge,
  calculateDaysAsMember,
  calculateDaysRemaining
} from '../utils/dateUtils';
import { downloadFileFromStorage, findLatestContract } from '../utils/supabaseStorage';

const { width: screenWidth } = Dimensions.get('window');

// Interfaces
interface UserInfo {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  whatsapp: string;
  birthDate: string;
  gender: string;
  maritalStatus: string;
  isMinor: boolean;
  createdAt: string;
  profilePictureUrl?: string;
  signatureUrl?: string;
  contractPdfUrl?: string;
  rol: string;
  fingerprint?: boolean;
  points_balance?: number;
}

interface UserAddress {
  id: string;
  userId: string;
  street: string;
  number: string;
  neighborhood: string;
  city: string;
  state: string;
  postalCode: string;
}

interface EmergencyContact {
  id: string;
  userId: string;
  name: string;
  phone: string;
  medicalCondition: string;
  bloodType: string;
}

interface MembershipInfo {
  id: string;
  userId: string;
  referredBy: string;
  mainMotivation: string;
  receivePlans: boolean;
  trainingLevel: string;
}

interface ActiveMembership {
  id: string;
  planName: string;
  status: string;
  start_date: string;
  end_date: string | null;
  daysRemaining: number;
  isActive: boolean;
  total_frozen_days: number;
  paid_amount: number;
  total_amount: number;
  payment_type: string;
  remaining_visits?: number;
  total_visits?: number;
}

interface Announcement {
  id: string;
  title: string;
  message: string;
  type: string;
  priority: number;
  is_active: boolean;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
}

interface GymCapacity {
  currentCount: number;
  maxCapacity: number;
  percentage: number;
  status: 'optimal' | 'moderate' | 'full';
  statusColor: string;
  statusMessage: string;
  lastUpdated: string;
}

export default function ClientDashboard() {
  const { user } = useAuth();
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [address, setAddress] = useState<UserAddress | null>(null);
  const [emergency, setEmergency] = useState<EmergencyContact | null>(null);
  const [membershipInfo, setMembershipInfo] = useState<MembershipInfo | null>(null);
  const [activeMembership, setActiveMembership] = useState<ActiveMembership | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [pdfViewerVisible, setPdfViewerVisible] = useState(false);
  const [validPdfUrl, setValidPdfUrl] = useState<string | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [gymCapacity, setGymCapacity] = useState<GymCapacity | null>(null);

  const loadUserData = useCallback(async () => {
    if (!user) return;

    try {
      console.log('📱 [CLIENT] Cargando datos del usuario:', user.id);

      // Cargar datos del usuario
      const { data: userData, error: userError } = await supabase
        .from('Users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (userError) throw userError;

      console.log('✅ [CLIENT] Datos de usuario cargados');
      setUserInfo(userData);

      // Cargar dirección
      console.log('📍 [CLIENT] Buscando dirección...');
      const { data: addressData, error: addressError } = await supabase
        .from('addresses')
        .select('*')
        .eq('userId', user.id)
        .single();

      if (addressError) {
        console.log('⚠️ [CLIENT] Error dirección:', addressError.message);
      } else if (addressData) {
        console.log('✅ [CLIENT] Dirección encontrada');
        setAddress(addressData);
      } else {
        console.log('⚠️ [CLIENT] No hay dirección registrada');
      }

      // Cargar contacto de emergencia
      console.log('🚨 [CLIENT] Buscando contacto de emergencia...');
      const { data: emergencyData, error: emergencyError } = await supabase
        .from('emergency_contacts')
        .select('*')
        .eq('userId', user.id)
        .single();

      if (emergencyError) {
        console.log('⚠️ [CLIENT] Error emergencia:', emergencyError.message);
      } else if (emergencyData) {
        console.log('✅ [CLIENT] Contacto de emergencia encontrado');
        setEmergency(emergencyData);
      } else {
        console.log('⚠️ [CLIENT] No hay contacto de emergencia');
      }

      // Cargar información de membresía
      console.log('🏋️ [CLIENT] Buscando info de entrenamiento...');
      const { data: membershipInfoData, error: membershipInfoError } = await supabase
        .from('membership_info')
        .select('*')
        .eq('userId', user.id)
        .single();

      if (membershipInfoError) {
        console.log('⚠️ [CLIENT] Error info entrenamiento:', membershipInfoError.message);
      } else if (membershipInfoData) {
        console.log('✅ [CLIENT] Info de entrenamiento encontrada');
        setMembershipInfo(membershipInfoData);
      } else {
        console.log('⚠️ [CLIENT] No hay info de entrenamiento');
      }

      // Cargar membresía activa
      console.log('🔍 [CLIENT] Buscando membresía activa...');
      const { data: activeMembershipData, error: membershipError } = await supabase
        .from('user_memberships')
        .select(`*, membership_plans!plan_id (name)`)
        .eq('userid', user.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .limit(1);

      console.log('📊 [CLIENT] Resultado membresía:', {
        data: activeMembershipData,
        error: membershipError,
        length: activeMembershipData?.length
      });

      if (activeMembershipData && activeMembershipData.length > 0) {
        const membership = activeMembershipData[0];
        const daysRemaining = calculateDaysRemaining(membership.end_date);

        console.log('✅ [CLIENT] Membresía encontrada:', {
          planName: membership.membership_plans?.name,
          daysRemaining,
          isActive: daysRemaining > 0
        });

        setActiveMembership({
          id: membership.id,
          planName: membership.membership_plans?.name || 'Plan No Disponible',
          status: membership.status,
          start_date: membership.start_date,
          end_date: membership.end_date,
          daysRemaining,
          isActive: daysRemaining > 0,
          total_frozen_days: membership.total_frozen_days || 0,
          paid_amount: membership.paid_amount || 0,
          total_amount: membership.total_amount || 0,
          payment_type: membership.payment_type || '',
          remaining_visits: membership.remaining_visits,
          total_visits: membership.total_visits
        });
      } else {
        console.log('❌ [CLIENT] No se encontró membresía activa');
        setActiveMembership(null);
      }

      // Buscar y descargar el PDF del contrato
      // IMPORTANTE: Buscar PRIMERO en Storage para obtener el archivo más reciente
      console.log('📄 [CLIENT] Buscando contrato en Storage...');
      const latestPdfUri = await findLatestContract(user.id);

      if (latestPdfUri) {
        console.log('✅ [CLIENT] PDF encontrado y descargado:', latestPdfUri);
        setValidPdfUrl(latestPdfUri);
      } else {
        console.log('❌ [CLIENT] No se encontró PDF en Storage');
        setValidPdfUrl(null);
      }

      // Cargar anuncios activos
      console.log('📢 [CLIENT] Cargando anuncios...');
      const now = new Date().toISOString();
      const { data: announcementsData, error: announcementsError } = await supabase
        .from('client_announcements')
        .select('*')
        .eq('is_active', true)
        .or(`start_date.is.null,start_date.lte.${now}`)
        .or(`end_date.is.null,end_date.gte.${now}`)
        .order('priority', { ascending: false })
        .order('created_at', { ascending: false })
        .limit(5);

      if (announcementsError) {
        console.log('⚠️ [CLIENT] Error anuncios:', announcementsError.message);
      } else if (announcementsData && announcementsData.length > 0) {
        console.log(`✅ [CLIENT] ${announcementsData.length} anuncios encontrados`);
        setAnnouncements(announcementsData);
      } else {
        console.log('⚠️ [CLIENT] No hay anuncios activos');
      }

      // Cargar ocupación del gimnasio
      await loadGymCapacity();

    } catch (err: any) {
      console.error('❌ [CLIENT] Error:', err);
      Alert.alert('Error', 'No se pudo cargar la información');
    } finally {
      setLoading(false);
    }
  }, [user]);

  const loadGymCapacity = async () => {
    try {
      console.log('👥 [CLIENT] Calculando ocupación del gimnasio...');

      // Obtener configuración de capacidad máxima
      const { data: settings } = await supabase
        .from('gym_settings')
        .select('max_capacity')
        .single();

      const maxCapacity = settings?.max_capacity || 100;

      // Obtener access_logs de hoy
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const { data: todayLogs } = await supabase
        .from('access_logs')
        .select('id, user_id, access_type, created_at')
        .eq('success', true)
        .gte('created_at', today.toISOString())
        .order('created_at', { ascending: true });

      // Calcular personas dentro
      const userStatus = new Map<string, 'inside' | 'outside'>();

      todayLogs?.forEach(log => {
        if (log.access_type === 'entry') {
          userStatus.set(log.user_id, 'inside');
        } else if (log.access_type === 'exit') {
          userStatus.set(log.user_id, 'outside');
        }
      });

      const currentCount = Array.from(userStatus.values())
        .filter(status => status === 'inside').length;

      const percentage = Math.round((currentCount / maxCapacity) * 100);

      // Determinar estado
      let status: 'optimal' | 'moderate' | 'full';
      let statusColor: string;
      let statusMessage: string;

      if (percentage <= 60) {
        status = 'optimal';
        statusColor = colorTokens.success;
        statusMessage = 'Capacidad óptima - Ven cuando quieras';
      } else if (percentage <= 85) {
        status = 'moderate';
        statusColor = colorTokens.warning;
        statusMessage = 'Moderadamente lleno - Buen momento para entrenar';
      } else {
        status = 'full';
        statusColor = colorTokens.danger;
        statusMessage = 'Capacidad alta - Considera venir más tarde';
      }

      const capacity: GymCapacity = {
        currentCount,
        maxCapacity,
        percentage,
        status,
        statusColor,
        statusMessage,
        lastUpdated: new Date().toISOString()
      };

      console.log(`✅ [CLIENT] Ocupación: ${currentCount}/${maxCapacity} (${percentage}%) - ${status}`);
      setGymCapacity(capacity);

    } catch (error) {
      console.error('❌ [CLIENT] Error calculando ocupación:', error);
    }
  };

  useEffect(() => {
    loadUserData();
  }, [loadUserData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadUserData();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <ScrollView style={styles.container}>
        <View style={{ paddingTop: 40 }}>
          <SkeletonCard variant="user" />
          <SkeletonCard variant="membership" />
          <SkeletonCard variant="default" />
        </View>
      </ScrollView>
    );
  }

  if (!userInfo) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.errorText}>No se pudo cargar la información</Text>
      </View>
    );
  }

  const userAge = calculateAge(userInfo.birthDate);
  const daysAsMember = calculateDaysAsMember(userInfo.createdAt);
  const formattedBirthDate = formatDateForDisplay(userInfo.birthDate);
  const formattedRegistrationDate = formatTimestampDateOnly(userInfo.createdAt);

  // Función para abrir el PDF
  const handleOpenPdf = async () => {
    if (!validPdfUrl) {
      Alert.alert('Error', 'No hay PDF disponible');
      return;
    }

    console.log('📄 [CLIENT] Abriendo PDF:', validPdfUrl);
    setPdfViewerVisible(true);
  };

  // Calcular progreso de membresía
  let membershipProgress = 0;
  if (activeMembership?.isActive && activeMembership.start_date && activeMembership.end_date) {
    const start = new Date(activeMembership.start_date);
    const end = new Date(activeMembership.end_date);
    const today = new Date();
    const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    const daysElapsed = Math.ceil((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    membershipProgress = Math.max(0, Math.min(100, ((totalDays - daysElapsed) / totalDays) * 100));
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
      {/* Modern Header with Gradient */}
      <LinearGradient
        colors={[colorTokens.surfaceLevel2, colorTokens.black]}
        style={styles.header}
      >
        <Text style={styles.welcomeText}>Bienvenido,</Text>
        <Text style={styles.title}>{userInfo.firstName} {userInfo.lastName}</Text>
        <Text style={styles.subtitle}>
          Aquí está todo lo que necesitas saber hoy
        </Text>
      </LinearGradient>

      {/* Gym Capacity - Modern Crowd Meter */}
      {gymCapacity && (
        <CrowdMeter
          currentCount={gymCapacity.currentCount}
          maxCapacity={gymCapacity.maxCapacity}
          percentage={gymCapacity.percentage}
        />
      )}

      {/* Announcements */}
      {announcements.length > 0 && (
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>📢 Anuncios</Text>
            {announcements.map((announcement) => (
              <View
                key={announcement.id}
                style={[
                  styles.announcementBox,
                  { borderLeftColor: announcement.type === 'warning' ? colorTokens.warning :
                                      announcement.type === 'danger' ? colorTokens.danger :
                                      colorTokens.info }
                ]}
              >
                <Text style={styles.announcementTitle}>{announcement.title}</Text>
                <Text style={styles.announcementMessage}>{announcement.message}</Text>
              </View>
            ))}
          </Card.Content>
        </Card>
      )}

      {/* User Profile Card */}
      <Card style={styles.card}>
        <Card.Content style={styles.cardContent}>
          <TouchableOpacity
            onPress={() => userInfo.profilePictureUrl && setImagePreview(userInfo.profilePictureUrl)}
            disabled={!userInfo.profilePictureUrl}
          >
            {userInfo.profilePictureUrl ? (
              <Avatar.Image
                size={100}
                source={{ uri: userInfo.profilePictureUrl }}
                style={styles.avatar}
              />
            ) : (
              <Avatar.Text
                size={100}
                label={`${userInfo.firstName[0]}${userInfo.lastName[0]}`}
                style={styles.avatar}
                color={colorTokens.black}
              />
            )}
          </TouchableOpacity>

          <Text style={styles.userName}>
            {userInfo.firstName} {userInfo.lastName}
          </Text>

          <View style={styles.chipContainer}>
            {userAge > 0 && (
              <Chip
                icon="cake"
                style={[styles.chip, { backgroundColor: `${colorTokens.info}15` }]}
                textStyle={{ color: colorTokens.info, fontWeight: '600' }}
              >
                {userAge} años
              </Chip>
            )}
            {userInfo.gender && (
              <Chip
                icon="account"
                style={[styles.chip, { backgroundColor: `${colorTokens.success}15` }]}
                textStyle={{ color: colorTokens.success, fontWeight: '600' }}
              >
                {userInfo.gender}
              </Chip>
            )}
            {userInfo.isMinor && (
              <Chip
                style={[styles.chip, { backgroundColor: `${colorTokens.warning}15` }]}
                textStyle={{ color: colorTokens.warning, fontWeight: '700' }}
              >
                MENOR DE EDAD
              </Chip>
            )}
          </View>

          <Divider style={styles.divider} />

          <Text style={styles.sectionTitle}>Datos Personales</Text>

          <InfoRow icon="email" label="Email" value={userInfo.email} color={colorTokens.info} />
          <InfoRow icon="phone" label="WhatsApp" value={userInfo.whatsapp} color={colorTokens.success} />
          <InfoRow icon="calendar" label="Fecha de Nacimiento" value={formattedBirthDate} color={colorTokens.warning} />
          <InfoRow icon="account" label="Estado Civil" value={userInfo.maritalStatus} color={colorTokens.danger} />
          <InfoRow icon="badge-account" label="ID de Cliente" value={userInfo.id} color={colorTokens.brand} />
        </Card.Content>
      </Card>

      {/* Membership Card - Modern Design */}
      <Card style={styles.membershipCard}>
        <LinearGradient
          colors={
            activeMembership?.isActive
              ? [colorTokens.success, `${colorTokens.success}CC`]
              : [colorTokens.danger, `${colorTokens.danger}CC`]
          }
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.membershipGradient}
        >
          <Card.Content>
            <View style={styles.membershipHeader}>
              <View>
                <Text style={styles.membershipTitle}>Mi Membresía</Text>
                <Text style={styles.membershipSubtitle}>Estado actual</Text>
              </View>
              <View style={styles.membershipIconContainer}>
                <IconButton icon="dumbbell" iconColor={colorTokens.white} size={24} style={{ margin: 0 }} />
              </View>
            </View>

            {activeMembership ? (
              <>
                {/* Circular Progress with Days Remaining */}
                {activeMembership.isActive && (
                  <View style={styles.progressContainer}>
                    <AnimatedCircularProgress
                      size={140}
                      width={14}
                      fill={membershipProgress}
                      tintColor={colorTokens.white}
                      backgroundColor="rgba(255, 255, 255, 0.2)"
                      rotation={0}
                      lineCap="round"
                    >
                      {() => (
                        <View style={styles.progressCircleContent}>
                          <Text style={styles.progressDays}>{activeMembership.daysRemaining}</Text>
                          <Text style={styles.progressLabel}>días restantes</Text>
                        </View>
                      )}
                    </AnimatedCircularProgress>
                  </View>
                )}

                {/* Membership Details */}
                <View style={styles.membershipDetails}>
                  <View style={styles.membershipInfoRow}>
                    <View style={styles.membershipInfoItem}>
                      <Text style={styles.membershipLabel}>Plan</Text>
                      <Text style={styles.membershipValue}>{activeMembership.planName}</Text>
                    </View>
                    <View style={styles.membershipInfoItem}>
                      <Text style={styles.membershipLabel}>Estado</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <IconButton
                          icon={activeMembership.isActive ? "check-circle" : "alert-circle"}
                          iconColor={colorTokens.white}
                          size={18}
                          style={{ margin: 0 }}
                        />
                        <Text style={styles.membershipValue}>
                          {activeMembership.isActive ? 'ACTIVA' : 'VENCIDA'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {activeMembership.end_date && (
                    <View style={styles.membershipDateContainer}>
                      <IconButton icon="calendar" iconColor={colorTokens.white} size={16} style={{ margin: 0 }} />
                      <Text style={styles.membershipLabel}>
                        {activeMembership.isActive ? 'Vence el: ' : 'Venció el: '}
                      </Text>
                      <Text style={styles.membershipDateValue}>
                        {formatDateForDisplay(activeMembership.end_date)}
                      </Text>
                    </View>
                  )}
                </View>
              </>
            ) : (
              <View style={styles.noMembershipContainer}>
                <IconButton icon="alert-circle" iconColor={colorTokens.white} size={48} style={{ margin: 16 }} />
                <Text style={styles.membershipValue}>Sin Membresía Activa</Text>
                <Text style={styles.membershipLabel}>
                  Contacta al gimnasio para activar tu membresía
                </Text>
              </View>
            )}
          </Card.Content>
        </LinearGradient>
      </Card>

      {/* Stats Cards */}
      <View style={styles.statsRow}>
        <View style={styles.statCardHalf}>
          <StatCard
            icon="calendar"
            label="Miembro desde"
            value={formattedRegistrationDate}
            color={colorTokens.info}
          />
        </View>
        <View style={styles.statCardHalf}>
          <StatCard
            icon="clock-outline"
            label="Antigüedad"
            value={`${daysAsMember}`}
            subtitle="días en el gym"
            color={colorTokens.brand}
          />
        </View>
      </View>

      {/* Additional Info */}
      <Card style={styles.card}>
        <Card.Content>
          <Text style={styles.sectionTitle}>Información Adicional</Text>

          <View style={styles.additionalInfoGrid}>
            {/* Address */}
            <View style={[styles.infoBox, { borderColor: `${colorTokens.brand}20` }]}>
              <View style={styles.infoBoxHeader}>
                <IconButton icon="home" iconColor={colorTokens.brand} size={20} style={{ margin: 0 }} />
                <Text style={styles.infoBoxTitle}>Dirección</Text>
              </View>
              {address ? (
                <View style={styles.infoBoxContent}>
                  <Text style={styles.infoBoxText}>📍 {address.street} #{address.number}</Text>
                  <Text style={styles.infoBoxText}>🏘️ {address.neighborhood}</Text>
                  <Text style={styles.infoBoxText}>🌆 {address.city}, {address.state}</Text>
                  <Text style={styles.infoBoxText}>📮 CP: {address.postalCode}</Text>
                </View>
              ) : (
                <Text style={styles.infoBoxEmpty}>No hay dirección registrada</Text>
              )}
            </View>

            {/* Emergency Contact */}
            <View style={[styles.infoBox, { borderColor: `${colorTokens.danger}20` }]}>
              <View style={styles.infoBoxHeader}>
                <IconButton icon="hospital-box" iconColor={colorTokens.danger} size={20} style={{ margin: 0 }} />
                <Text style={styles.infoBoxTitle}>Emergencia</Text>
              </View>
              {emergency ? (
                <View style={styles.infoBoxContent}>
                  <Text style={styles.infoBoxText}>👤 {emergency.name}</Text>
                  <Text style={styles.infoBoxText}>📞 {emergency.phone}</Text>
                  <Text style={styles.infoBoxText}>🩸 {emergency.bloodType}</Text>
                </View>
              ) : (
                <Text style={styles.infoBoxEmpty}>No hay contacto registrado</Text>
              )}
            </View>

            {/* Training Info */}
            <View style={[styles.infoBox, { borderColor: `${colorTokens.info}20` }]}>
              <View style={styles.infoBoxHeader}>
                <IconButton icon="school" iconColor={colorTokens.info} size={20} style={{ margin: 0 }} />
                <Text style={styles.infoBoxTitle}>Entrenamiento</Text>
              </View>
              {membershipInfo ? (
                <View style={styles.infoBoxContent}>
                  <Text style={styles.infoBoxText}>🏋️‍♂️ {membershipInfo.trainingLevel}</Text>
                  <Text style={styles.infoBoxText}>🎯 {membershipInfo.mainMotivation}</Text>
                  {membershipInfo.referredBy && (
                    <Text style={styles.infoBoxText}>👥 {membershipInfo.referredBy}</Text>
                  )}
                </View>
              ) : (
                <Text style={styles.infoBoxEmpty}>No hay información registrada</Text>
              )}
            </View>
          </View>
        </Card.Content>
      </Card>

      {/* Documents - si existen */}
      {(userInfo.profilePictureUrl || userInfo.signatureUrl || validPdfUrl) && (
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Mis Documentos</Text>
            {/* DEBUG */}
            {console.log('📄 [DASHBOARD] Mostrando documentos. validPdfUrl:', validPdfUrl)}

            <View style={styles.documentsGrid}>
              {userInfo.profilePictureUrl && (
                <TouchableOpacity
                  style={[styles.documentBox, { borderColor: `${colorTokens.success}40` }]}
                  onPress={() => setImagePreview(userInfo.profilePictureUrl!)}
                >
                  <View style={styles.documentHeader}>
                    <IconButton icon="camera" iconColor={colorTokens.success} size={20} style={{ margin: 0 }} />
                    <Text style={[styles.documentTitle, { color: colorTokens.success }]}>Foto de Perfil</Text>
                  </View>
                  <Image
                    source={{ uri: userInfo.profilePictureUrl }}
                    style={styles.documentImage}
                  />
                </TouchableOpacity>
              )}

              {userInfo.signatureUrl && (
                <TouchableOpacity
                  style={[styles.documentBox, { borderColor: `${colorTokens.info}40` }]}
                  onPress={() => setImagePreview(userInfo.signatureUrl!)}
                >
                  <View style={styles.documentHeader}>
                    <IconButton icon="draw" iconColor={colorTokens.info} size={20} style={{ margin: 0 }} />
                    <Text style={[styles.documentTitle, { color: colorTokens.info }]}>Mi Firma</Text>
                  </View>
                  <Image
                    source={{ uri: userInfo.signatureUrl }}
                    style={[styles.documentImage, { backgroundColor: colorTokens.white }]}
                  />
                </TouchableOpacity>
              )}

              {validPdfUrl && (
                <TouchableOpacity
                  style={[styles.documentBox, { borderColor: `${colorTokens.danger}40` }]}
                  onPress={handleOpenPdf}
                >
                  <View style={styles.documentHeader}>
                    <IconButton icon="file-document" iconColor={colorTokens.danger} size={20} style={{ margin: 0 }} />
                    <Text style={[styles.documentTitle, { color: colorTokens.danger }]}>Contrato</Text>
                  </View>
                  <IconButton icon="file-pdf-box" iconColor={colorTokens.danger} size={48} style={{ margin: 16 }} />
                  <Text style={styles.documentText}>Toca para ver PDF</Text>
                  <View style={styles.documentActions}>
                    <IconButton icon="eye" iconColor={colorTokens.danger} size={20} style={{ margin: 0 }} />
                    <Text style={[styles.documentActionText, { color: colorTokens.danger }]}>Ver Contrato</Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>
          </Card.Content>
        </Card>
      )}

      <View style={{ height: 100 }} />

      {/* Image Preview Modal */}
      <Modal
        visible={!!imagePreview}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setImagePreview(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setImagePreview(null)}
        >
          <View style={styles.modalContent}>
            <Image
              source={{ uri: imagePreview || '' }}
              style={styles.previewImage}
              resizeMode="contain"
            />
            <IconButton
              icon="close"
              iconColor={colorTokens.white}
              size={28}
              style={styles.closeButton}
              onPress={() => setImagePreview(null)}
            />
          </View>
        </TouchableOpacity>
      </Modal>

      {/* PDF Viewer Modal */}
      <Modal
        visible={pdfViewerVisible}
        animationType="slide"
        onRequestClose={() => setPdfViewerVisible(false)}
      >
        {validPdfUrl && (
          <PDFViewer
            uri={validPdfUrl}
            onClose={() => setPdfViewerVisible(false)}
          />
        )}
      </Modal>
    </ScrollView>
  );
}

// InfoRow Component
interface InfoRowProps {
  icon: string;
  label: string;
  value: string;
  color: string;
}

function InfoRow({ icon, label, value, color }: InfoRowProps) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoRowHeader}>
        <View style={[styles.infoIcon, { backgroundColor: `${color}15`, borderColor: `${color}30` }]}>
          <IconButton icon={icon} iconColor={color} size={16} style={{ margin: 0 }} />
        </View>
        <Text style={styles.infoLabel}>{label}</Text>
      </View>
      <Text style={styles.infoValue}>{value || 'No disponible'}</Text>
    </View>
  );
}

// StatCard Component
interface StatCardProps {
  icon: string;
  label: string;
  value: string;
  color: string;
  subtitle?: string;
}

function StatCard({ icon, label, value, color, subtitle }: StatCardProps) {
  return (
    <Card style={styles.statCard}>
      <Card.Content style={styles.statCardContent}>
        <IconButton icon={icon} iconColor={color} size={36} style={{ margin: 0, marginBottom: 12 }} />
        <Text style={styles.statLabel}>{label}</Text>
        <Text style={[styles.statValue, { color: colorTokens.textPrimary }]}>{value}</Text>
        {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTokens.black,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colorTokens.black,
  },
  loadingText: {
    marginTop: 16,
    color: colorTokens.textSecondary,
    fontSize: 16,
  },
  errorText: {
    color: colorTokens.danger,
    fontSize: 16,
  },
  header: {
    padding: 24,
    paddingTop: 32,
    paddingBottom: 32,
    alignItems: 'center',
  },
  welcomeText: {
    fontSize: 18,
    color: colorTokens.white,
    fontWeight: '600',
    marginBottom: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: colorTokens.brand,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: colorTokens.textSecondary,
    textAlign: 'center',
    fontWeight: '400',
    maxWidth: 320,
  },
  card: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  cardContent: {
    padding: 24,
  },
  avatar: {
    backgroundColor: colorTokens.brand,
    marginBottom: 16,
  },
  userName: {
    fontSize: 24,
    fontWeight: '800',
    color: colorTokens.textPrimary,
    marginBottom: 16,
    textAlign: 'center',
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
    marginBottom: 16,
  },
  chip: {
    borderWidth: 1,
  },
  divider: {
    backgroundColor: `${colorTokens.brand}20`,
    marginVertical: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colorTokens.brand,
    marginBottom: 16,
  },
  infoRow: {
    marginBottom: 20,
  },
  infoRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  infoIcon: {
    borderRadius: 8,
    borderWidth: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 14,
    color: colorTokens.textPrimary,
    fontWeight: '500',
    marginLeft: 40,
  },
  membershipCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 20,
    elevation: 8,
    overflow: 'hidden',
  },
  membershipGradient: {
    borderRadius: 20,
  },
  membershipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  membershipTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: colorTokens.white,
    letterSpacing: 0.5,
  },
  membershipSubtitle: {
    fontSize: 13,
    color: colorTokens.white,
    opacity: 0.85,
    fontWeight: '500',
    marginTop: 4,
  },
  membershipIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressContainer: {
    alignItems: 'center',
    marginVertical: 24,
  },
  progressCircleContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressDays: {
    fontSize: 36,
    fontWeight: '900',
    color: colorTokens.white,
    lineHeight: 42,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colorTokens.white,
    opacity: 0.9,
    marginTop: 2,
  },
  membershipDetails: {
    marginTop: 16,
  },
  membershipInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  membershipInfoItem: {
    flex: 1,
  },
  membershipInfo: {
    marginBottom: 16,
  },
  membershipLabel: {
    fontSize: 12,
    color: colorTokens.white,
    opacity: 0.85,
    fontWeight: '600',
    marginBottom: 6,
  },
  membershipValue: {
    fontSize: 17,
    fontWeight: '800',
    color: colorTokens.white,
  },
  membershipDateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  membershipDateValue: {
    fontSize: 15,
    fontWeight: '700',
    color: colorTokens.white,
  },
  noMembershipContainer: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 12,
  },
  statCardHalf: {
    flex: 1,
  },
  statCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  statCardContent: {
    alignItems: 'center',
    padding: 20,
  },
  statLabel: {
    fontSize: 11,
    color: colorTokens.textSecondary,
    fontWeight: '600',
    marginBottom: 8,
    textAlign: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  statSubtitle: {
    fontSize: 10,
    color: colorTokens.textMuted,
    textAlign: 'center',
  },
  additionalInfoGrid: {
    gap: 16,
  },
  infoBox: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: `${colorTokens.surfaceLevel3}80`,
    borderWidth: 1,
  },
  infoBoxHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  infoBoxTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colorTokens.textPrimary,
  },
  infoBoxContent: {
    gap: 6,
  },
  infoBoxText: {
    fontSize: 12,
    color: colorTokens.textSecondary,
  },
  infoBoxEmpty: {
    fontSize: 12,
    color: colorTokens.textDisabled,
    fontStyle: 'italic',
  },
  documentsGrid: {
    gap: 16,
  },
  documentBox: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: `${colorTokens.surfaceLevel3}80`,
    borderWidth: 2,
    alignItems: 'center',
  },
  documentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  documentTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  documentImage: {
    width: '100%',
    height: 200,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  documentText: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    marginTop: 8,
  },
  documentActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
  },
  documentActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    height: '80%',
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  closeButton: {
    position: 'absolute',
    top: -50,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  // Gym Capacity Styles
  capacityCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 20,
    elevation: 6,
    overflow: 'hidden',
  },
  capacityGradient: {
    borderRadius: 20,
  },
  capacityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  capacityIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 2,
  },
  capacityTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colorTokens.textPrimary,
  },
  capacitySubtitle: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    fontWeight: '500',
    marginTop: 2,
  },
  capacityBody: {
    alignItems: 'center',
    gap: 16,
    marginTop: 8,
  },
  capacityCircleContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  capacityPercentage: {
    fontSize: 32,
    fontWeight: '900',
    lineHeight: 38,
  },
  capacityCount: {
    fontSize: 13,
    fontWeight: '600',
    color: colorTokens.textSecondary,
    marginTop: 2,
  },
  capacityMessage: {
    fontSize: 14,
    fontWeight: '600',
    color: colorTokens.textPrimary,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 4,
  },
  // Announcements Styles
  announcementBox: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: `${colorTokens.surfaceLevel3}80`,
    borderLeftWidth: 4,
    marginBottom: 12,
  },
  announcementTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginBottom: 6,
  },
  announcementMessage: {
    fontSize: 13,
    color: colorTokens.textSecondary,
    lineHeight: 18,
  },
});
