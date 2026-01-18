// src/screens/MembershipHistoryScreen.tsx - Historial de Membresías Mobile
import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  Modal,
} from 'react-native';
import {
  Text,
  TextInput as PaperInput,
  Button,
  Card,
  Chip,
  Divider,
  ActivityIndicator,
  IconButton,
  Menu,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';
import { colorTokens } from '../config/theme';
import { supabase } from '../lib/supabase';
import { lightHaptic, successHaptic, errorHaptic } from '../utils/haptics';
import SkeletonCard from '../components/SkeletonCard';
import { formatDateForDisplay, calculateDaysRemaining, formatPrice } from '../utils/dateUtils';

interface Membership {
  id: string;
  userid: string;
  plan_id: string;
  status: 'active' | 'expired' | 'frozen' | 'cancelled';
  start_date: string;
  end_date: string;
  total_visits: number;
  remaining_visits: number;
  payment_type: string;
  paid_amount: number;
  total_amount: number;
  commission_amount: number;
  created_at: string;
  // Joins
  user?: {
    firstName: string;
    lastName: string;
    email: string;
  };
  plan?: {
    name: string;
    description: string;
  };
}

export default function MembershipHistoryScreen({ navigation }: any) {
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedMembership, setSelectedMembership] = useState<Membership | null>(null);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState<string | null>(null);

  useEffect(() => {
    loadMemberships();
  }, []);

  const loadMemberships = async () => {
    try {
      // Query con joins
      let query = supabase
        .from('user_memberships')
        .select(`
          *,
          Users!userid (
            firstName,
            lastName,
            email
          ),
          membership_plans!plan_id (
            name,
            description
          )
        `)
        .order('created_at', { ascending: false });

      // Aplicar filtro de estado
      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Transformar datos
      const transformed = (data || []).map((m: any) => ({
        ...m,
        user: m.Users,
        plan: m.membership_plans,
      }));

      setMemberships(transformed);

    } catch (error: any) {
      console.error('❌ [LOAD] Error:', error);
      errorHaptic();
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'No se pudieron cargar las membresías',
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadMemberships();
  }, []);

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'active':
        return { label: 'Activa', color: colorTokens.success, icon: 'check-circle' };
      case 'expired':
        return { label: 'Vencida', color: colorTokens.danger, icon: 'alert-circle' };
      case 'frozen':
        return { label: 'Congelada', color: colorTokens.info, icon: 'snowflake' };
      case 'cancelled':
        return { label: 'Cancelada', color: colorTokens.neutral700, icon: 'close-circle' };
      default:
        return { label: status, color: colorTokens.textSecondary, icon: 'help-circle' };
    }
  };


  const handleViewDetails = (membership: Membership) => {
    lightHaptic();
    setSelectedMembership(membership);
    setDetailsModalVisible(true);
  };

  const handleChangeStatus = async (membershipId: string, newStatus: string) => {
    lightHaptic();
    try {
      const { error } = await supabase
        .from('user_memberships')
        .update({ status: newStatus })
        .eq('id', membershipId);

      if (error) throw error;

      successHaptic();
      Toast.show({
        type: 'success',
        text1: '✅ Estado actualizado',
        text2: `Membresía ${getStatusConfig(newStatus).label.toLowerCase()}`,
      });

      loadMemberships();
      setMenuVisible(null);

    } catch (error: any) {
      errorHaptic();
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'No se pudo actualizar',
      });
    }
  };

  // Filtrar membresías
  const filteredMemberships = memberships.filter((m) => {
    const searchLower = searchQuery.toLowerCase();
    const matchesSearch =
      m.user?.firstName.toLowerCase().includes(searchLower) ||
      m.user?.lastName.toLowerCase().includes(searchLower) ||
      m.user?.email.toLowerCase().includes(searchLower) ||
      m.plan?.name.toLowerCase().includes(searchLower);

    return matchesSearch;
  });

  // Estadísticas
  const stats = {
    total: memberships.length,
    active: memberships.filter((m) => m.status === 'active').length,
    expired: memberships.filter((m) => m.status === 'expired').length,
    frozen: memberships.filter((m) => m.status === 'frozen').length,
  };

  if (loading) {
    return (
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <MaterialCommunityIcons name="arrow-left" size={24} color={colorTokens.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Historial de Membresías</Text>
        </View>
        <View style={{ paddingTop: 16 }}>
          <SkeletonCard variant="default" />
          <SkeletonCard variant="default" />
          <SkeletonCard variant="default" />
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => {
            lightHaptic();
            navigation.goBack();
          }}
          style={styles.backButton}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color={colorTokens.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Historial de Membresías</Text>
      </View>

      {/* Stats */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.statsContainer}
        contentContainerStyle={styles.statsContent}
      >
        <Card style={styles.statCard}>
          <Card.Content style={styles.statCardContent}>
            <MaterialCommunityIcons name="clipboard-text" size={24} color={colorTokens.brand} />
            <Text style={styles.statValue}>{stats.total}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </Card.Content>
        </Card>

        <Card style={styles.statCard}>
          <Card.Content style={styles.statCardContent}>
            <MaterialCommunityIcons name="check-circle" size={24} color={colorTokens.success} />
            <Text style={[styles.statValue, { color: colorTokens.success }]}>{stats.active}</Text>
            <Text style={styles.statLabel}>Activas</Text>
          </Card.Content>
        </Card>

        <Card style={styles.statCard}>
          <Card.Content style={styles.statCardContent}>
            <MaterialCommunityIcons name="snowflake" size={24} color={colorTokens.info} />
            <Text style={[styles.statValue, { color: colorTokens.info }]}>{stats.frozen}</Text>
            <Text style={styles.statLabel}>Congeladas</Text>
          </Card.Content>
        </Card>

        <Card style={styles.statCard}>
          <Card.Content style={styles.statCardContent}>
            <MaterialCommunityIcons name="alert-circle" size={24} color={colorTokens.danger} />
            <Text style={[styles.statValue, { color: colorTokens.danger }]}>{stats.expired}</Text>
            <Text style={styles.statLabel}>Vencidas</Text>
          </Card.Content>
        </Card>
      </ScrollView>

      {/* Filtros */}
      <View style={styles.filtersContainer}>
        <PaperInput
          label="Buscar"
          value={searchQuery}
          onChangeText={setSearchQuery}
          mode="outlined"
          style={styles.searchInput}
          left={<PaperInput.Icon icon="magnify" />}
          outlineColor={colorTokens.border}
          activeOutlineColor={colorTokens.brand}
          textColor={colorTokens.textPrimary}
          theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.statusFilters}
        >
          {[
            { value: 'all', label: 'Todas', color: colorTokens.brand },
            { value: 'active', label: 'Activas', color: colorTokens.success },
            { value: 'frozen', label: 'Congeladas', color: colorTokens.info },
            { value: 'expired', label: 'Vencidas', color: colorTokens.danger },
          ].map((filter) => (
            <TouchableOpacity
              key={filter.value}
              onPress={() => {
                lightHaptic();
                setStatusFilter(filter.value);
                loadMemberships();
              }}
            >
              <Chip
                selected={statusFilter === filter.value}
                style={[
                  styles.filterChip,
                  statusFilter === filter.value && {
                    backgroundColor: `${filter.color}30`,
                    borderColor: filter.color,
                    borderWidth: 2,
                  },
                ]}
                textStyle={{
                  color: statusFilter === filter.value ? filter.color : colorTokens.textSecondary,
                  fontWeight: statusFilter === filter.value ? '700' : '400',
                }}
              >
                {filter.label}
              </Chip>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Lista de Membresías */}
      <ScrollView
        style={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colorTokens.brand} />
        }
      >
        {filteredMemberships.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="clipboard-text-outline" size={64} color={colorTokens.textSecondary} />
            <Text style={styles.emptyText}>No se encontraron membresías</Text>
          </View>
        ) : (
          filteredMemberships.map((membership) => {
            const statusConfig = getStatusConfig(membership.status);
            const daysRemaining = calculateDaysRemaining(membership.end_date);

            return (
              <Card key={membership.id} style={styles.membershipCard}>
                <Card.Content>
                  {/* Usuario */}
                  <View style={styles.membershipHeader}>
                    <View style={styles.userSection}>
                      <MaterialCommunityIcons name="account" size={24} color={colorTokens.brand} />
                      <View style={styles.userInfo}>
                        <Text style={styles.userName}>
                          {membership.user?.firstName} {membership.user?.lastName}
                        </Text>
                        <Text style={styles.userEmail}>{membership.user?.email}</Text>
                      </View>
                    </View>
                    <Menu
                      visible={menuVisible === membership.id}
                      onDismiss={() => setMenuVisible(null)}
                      anchor={
                        <IconButton
                          icon="dots-vertical"
                          size={20}
                          onPress={() => {
                            lightHaptic();
                            setMenuVisible(membership.id);
                          }}
                        />
                      }
                    >
                      <Menu.Item
                        onPress={() => {
                          handleViewDetails(membership);
                          setMenuVisible(null);
                        }}
                        title="Ver Detalles"
                        leadingIcon="eye"
                      />
                      {membership.status === 'active' && (
                        <Menu.Item
                          onPress={() => handleChangeStatus(membership.id, 'frozen')}
                          title="Congelar"
                          leadingIcon="snowflake"
                        />
                      )}
                      {membership.status === 'frozen' && (
                        <Menu.Item
                          onPress={() => handleChangeStatus(membership.id, 'active')}
                          title="Reactivar"
                          leadingIcon="play"
                        />
                      )}
                    </Menu>
                  </View>

                  <Divider style={styles.cardDivider} />

                  {/* Plan y Estado */}
                  <View style={styles.planSection}>
                    <Text style={styles.planName}>{membership.plan?.name}</Text>
                    <Chip
                      icon={() => (
                        <MaterialCommunityIcons name={statusConfig.icon as any} size={14} color={statusConfig.color} />
                      )}
                      style={{
                        backgroundColor: `${statusConfig.color}20`,
                        borderColor: statusConfig.color,
                        borderWidth: 1,
                      }}
                      textStyle={{ color: statusConfig.color, fontWeight: '600', fontSize: 11 }}
                    >
                      {statusConfig.label}
                    </Chip>
                  </View>

                  {/* Información */}
                  <View style={styles.infoGrid}>
                    <View style={styles.infoItem}>
                      <MaterialCommunityIcons name="calendar-range" size={16} color={colorTokens.textSecondary} />
                      <Text style={styles.infoText}>
                        {formatDateForDisplay(membership.start_date)} - {formatDateForDisplay(membership.end_date)}
                      </Text>
                    </View>

                    {membership.status === 'active' && (
                      <View style={styles.infoItem}>
                        <MaterialCommunityIcons
                          name="clock-outline"
                          size={16}
                          color={daysRemaining > 7 ? colorTokens.success : colorTokens.danger}
                        />
                        <Text style={[
                          styles.infoText,
                          { color: daysRemaining > 7 ? colorTokens.success : colorTokens.danger }
                        ]}>
                          {daysRemaining > 0 ? `${daysRemaining} días restantes` : 'Vencida'}
                        </Text>
                      </View>
                    )}

                    <View style={styles.infoItem}>
                      <MaterialCommunityIcons name="cash" size={16} color={colorTokens.textSecondary} />
                      <Text style={styles.infoText}>{formatPrice(membership.paid_amount)}</Text>
                    </View>

                    <View style={styles.infoItem}>
                      <MaterialCommunityIcons name="credit-card" size={16} color={colorTokens.textSecondary} />
                      <Text style={styles.infoText}>{membership.payment_type}</Text>
                    </View>
                  </View>

                  {/* Botón Ver Detalles */}
                  <Button
                    mode="outlined"
                    onPress={() => handleViewDetails(membership)}
                    style={styles.detailsButton}
                    textColor={colorTokens.brand}
                    icon="eye"
                  >
                    Ver Detalles
                  </Button>
                </Card.Content>
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* Modal de Detalles */}
      {selectedMembership && (
        <Modal
          visible={detailsModalVisible}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setDetailsModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Detalles de Membresía</Text>
                <TouchableOpacity onPress={() => setDetailsModalVisible(false)}>
                  <MaterialCommunityIcons name="close" size={24} color={colorTokens.textPrimary} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalBody}>
                {/* Usuario */}
                <Text style={styles.sectionTitle}>Usuario</Text>
                <Text style={styles.detailText}>
                  {selectedMembership.user?.firstName} {selectedMembership.user?.lastName}
                </Text>
                <Text style={styles.detailSubtext}>{selectedMembership.user?.email}</Text>

                <Divider style={styles.modalDivider} />

                {/* Plan */}
                <Text style={styles.sectionTitle}>Plan</Text>
                <Text style={styles.detailText}>{selectedMembership.plan?.name}</Text>
                <Text style={styles.detailSubtext}>{selectedMembership.plan?.description}</Text>

                <Divider style={styles.modalDivider} />

                {/* Fechas */}
                <Text style={styles.sectionTitle}>Fechas</Text>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Inicio:</Text>
                  <Text style={styles.detailValue}>
                    {formatDateForDisplay(selectedMembership.start_date)}
                  </Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Fin:</Text>
                  <Text style={styles.detailValue}>
                    {formatDateForDisplay(selectedMembership.end_date)}
                  </Text>
                </View>

                <Divider style={styles.modalDivider} />

                {/* Pago */}
                <Text style={styles.sectionTitle}>Información de Pago</Text>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Método:</Text>
                  <Text style={styles.detailValue}>{selectedMembership.payment_type}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Monto Total:</Text>
                  <Text style={styles.detailValue}>{formatPrice(selectedMembership.total_amount)}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Monto Pagado:</Text>
                  <Text style={styles.detailValue}>{formatPrice(selectedMembership.paid_amount)}</Text>
                </View>
                {selectedMembership.commission_amount > 0 && (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Comisión:</Text>
                    <Text style={[styles.detailValue, { color: colorTokens.warning }]}>
                      {formatPrice(selectedMembership.commission_amount)}
                    </Text>
                  </View>
                )}

                <Divider style={styles.modalDivider} />

                {/* Visitas */}
                <Text style={styles.sectionTitle}>Visitas</Text>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Total:</Text>
                  <Text style={styles.detailValue}>{selectedMembership.total_visits}</Text>
                </View>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Restantes:</Text>
                  <Text style={styles.detailValue}>{selectedMembership.remaining_visits}</Text>
                </View>
              </ScrollView>

              <Button
                mode="contained"
                onPress={() => setDetailsModalVisible(false)}
                style={styles.modalCloseButton}
                buttonColor={colorTokens.brand}
              >
                Cerrar
              </Button>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTokens.black,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  backButton: {
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colorTokens.textPrimary,
  },
  statsContainer: {
    paddingVertical: 16,
  },
  statsContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  statCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    minWidth: 100,
  },
  statCardContent: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colorTokens.brand,
    marginVertical: 4,
  },
  statLabel: {
    fontSize: 12,
    color: colorTokens.textSecondary,
  },
  filtersContainer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  searchInput: {
    marginBottom: 12,
    backgroundColor: colorTokens.surfaceLevel1,
  },
  statusFilters: {
    flexDirection: 'row',
  },
  filterChip: {
    marginRight: 8,
    backgroundColor: colorTokens.surfaceLevel1,
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
  },
  emptyText: {
    fontSize: 16,
    color: colorTokens.textSecondary,
    marginTop: 16,
  },
  membershipCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    marginBottom: 12,
  },
  membershipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginBottom: 2,
  },
  userEmail: {
    fontSize: 11,
    color: colorTokens.textSecondary,
  },
  cardDivider: {
    marginVertical: 8,
    backgroundColor: colorTokens.border,
  },
  planSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  planName: {
    fontSize: 15,
    fontWeight: '700',
    color: colorTokens.brand,
    flex: 1,
  },
  infoGrid: {
    gap: 6,
    marginBottom: 8,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoText: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    flex: 1,
  },
  detailsButton: {
    marginTop: 4,
    borderColor: colorTokens.brand,
  },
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
  modalBody: {
    padding: 20,
    maxHeight: '70%',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colorTokens.brand,
    marginBottom: 8,
  },
  detailText: {
    fontSize: 16,
    color: colorTokens.textPrimary,
    fontWeight: '600',
    marginBottom: 4,
  },
  detailSubtext: {
    fontSize: 14,
    color: colorTokens.textSecondary,
  },
  modalDivider: {
    marginVertical: 16,
    backgroundColor: colorTokens.border,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  detailLabel: {
    fontSize: 14,
    color: colorTokens.textSecondary,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colorTokens.textPrimary,
  },
  modalCloseButton: {
    margin: 20,
    borderRadius: 12,
  },
});
