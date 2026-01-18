import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  RefreshControl,
  Alert,
  FlatList,
  ScrollView
} from 'react-native';
import { Card, Text, ActivityIndicator, Chip, IconButton, Searchbar, Menu, Button } from 'react-native-paper';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { colorTokens } from '../config/theme';
import {
  formatDateForDisplay,
  formatTimestampDateOnly,
  calculateDaysRemaining,
  daysBetween
} from '../utils/dateUtils';

// Interfaces
interface MembershipPlan {
  name: string;
}

interface UserMembership {
  id: string;
  userid: string;
  payment_type: string;
  total_amount: number;
  inscription_amount: number;
  start_date: string;
  end_date: string | null;
  status: string;
  freeze_start_date: string | null;
  freeze_end_date: string | null;
  freeze_reason: string | null;
  total_visits: number | null;
  remaining_visits: number | null;
  created_at: string;
  notes: string | null;
  total_frozen_days: number;
  plan_id: string;
  paid_amount: number;
  pending_amount: number;
  membership_plans?: MembershipPlan;
}

interface MembershipsData {
  memberships: UserMembership[];
  stats: {
    totalMemberships: number;
    activeMemberships: number;
  };
}

export default function MembershipsScreen() {
  const { user } = useAuth();
  const [data, setData] = useState<MembershipsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Paginación
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const PAGE_SIZE = 10;

  // Filtros
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [selectedPaymentType, setSelectedPaymentType] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<'all' | 'current' | 'expired' | 'frozen'>('all');

  // Menus
  const [statusMenuVisible, setStatusMenuVisible] = useState(false);
  const [paymentTypeMenuVisible, setPaymentTypeMenuVisible] = useState(false);
  const [dateMenuVisible, setDateMenuVisible] = useState(false);

  const getDateFilter = () => {
    const now = new Date().toISOString().split('T')[0];
    switch (dateFilter) {
      case 'current':
        return { filter: 'gte', value: now, column: 'end_date' };
      case 'expired':
        return { filter: 'lt', value: now, column: 'end_date' };
      case 'frozen':
        return { filter: 'not.is', value: null, column: 'freeze_start_date' };
      default:
        return null;
    }
  };

  const loadMemberships = useCallback(async (isLoadMore = false) => {
    if (!user) return;
    if (isLoadMore && !hasMore) return;

    try {
      if (isLoadMore) {
        setLoadingMore(true);
      }

      const currentPage = isLoadMore ? page + 1 : 0;
      const offset = currentPage * PAGE_SIZE;

      console.log('💳 [MEMBERSHIPS] Cargando membresías, página:', currentPage);

      // Construir query base
      let query = supabase
        .from('user_memberships')
        .select(`
          *,
          membership_plans!plan_id (name)
        `, { count: 'exact' })
        .eq('userid', user.id);

      // Aplicar filtros
      if (selectedStatus) {
        query = query.eq('status', selectedStatus);
      }

      if (selectedPaymentType) {
        query = query.eq('payment_type', selectedPaymentType);
      }

      const dateFilterValue = getDateFilter();
      if (dateFilterValue) {
        if (dateFilterValue.filter === 'not.is') {
          query = query.not(dateFilterValue.column, 'is', dateFilterValue.value);
        } else {
          query = query[dateFilterValue.filter](dateFilterValue.column, dateFilterValue.value);
        }
      }

      // Aplicar paginación
      query = query
        .order('created_at', { ascending: false })
        .range(offset, offset + PAGE_SIZE - 1);

      const { data: membershipsData, error: membershipsError, count } = await query;

      if (membershipsError) {
        console.error('❌ [MEMBERSHIPS] Error:', membershipsError);
        throw membershipsError;
      }

      console.log(`✅ [MEMBERSHIPS] ${membershipsData?.length || 0} membresías cargadas (total: ${count})`);

      // Verificar si hay más páginas
      const totalLoaded = offset + (membershipsData?.length || 0);
      setHasMore(totalLoaded < (count || 0));

      // Obtener estadísticas (sin paginación)
      const { data: allMembershipsForStats } = await supabase
        .from('user_memberships')
        .select('status')
        .eq('userid', user.id);

      const totalMemberships = count || 0;
      const activeMemberships = (allMembershipsForStats || [])
        .filter(m => m.status === 'active').length;

      // Actualizar estado
      if (isLoadMore) {
        setData((prevData) => ({
          memberships: [...(prevData?.memberships || []), ...(membershipsData || [])],
          stats: {
            totalMemberships,
            activeMemberships
          }
        }));
        setPage(currentPage);
      } else {
        setData({
          memberships: membershipsData || [],
          stats: {
            totalMemberships,
            activeMemberships
          }
        });
        setPage(0);
      }
    } catch (err: any) {
      console.error('❌ [MEMBERSHIPS] Error:', err);
      Alert.alert('Error', 'No se pudo cargar el historial de membresías');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [user, page, hasMore, searchQuery, selectedStatus, selectedPaymentType, dateFilter]);

  useEffect(() => {
    setLoading(true);
    setPage(0);
    setHasMore(true);
    loadMemberships(false);
  }, [selectedStatus, selectedPaymentType, dateFilter]);

  useEffect(() => {
    if (page === 0) {
      loadMemberships(false);
    }
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    setPage(0);
    setHasMore(true);
    await loadMemberships(false);
  };

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      loadMemberships(true);
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedStatus(null);
    setSelectedPaymentType(null);
    setDateFilter('all');
  };

  const activeFiltersCount = () => {
    let count = 0;
    if (searchQuery) count++;
    if (selectedStatus) count++;
    if (selectedPaymentType) count++;
    if (dateFilter !== 'all') count++;
    return count;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const getStatusColor = (status: string): string => {
    const colors: Record<string, string> = {
      active: colorTokens.success,
      expired: colorTokens.danger,
      frozen: colorTokens.info,
      cancelled: colorTokens.textSecondary,
    };
    return colors[status?.toLowerCase()] || colorTokens.textSecondary;
  };

  const translateStatus = (status: string): string => {
    const translations: Record<string, string> = {
      active: 'Activa',
      expired: 'Vencida',
      frozen: 'Congelada',
      cancelled: 'Cancelada',
    };
    return translations[status?.toLowerCase()] || status;
  };

  const translatePaymentType = (paymentType: string): string => {
    const translations: Record<string, string> = {
      monthly: 'Mensual',
      biweekly: 'Quincenal',
      weekly: 'Semanal',
      visit: 'Por Visita',
      bimonthly: 'Bimestral',
      quarterly: 'Trimestral',
      semester: 'Semestral',
      annual: 'Anual'
    };
    return translations[paymentType?.toLowerCase()] || paymentType;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colorTokens.brand} />
        <Text style={styles.loadingText}>Cargando membresías...</Text>
      </View>
    );
  }

  const renderHeader = () => (
    <>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Mis Membresías</Text>
        <Text style={styles.subtitle}>
          {data?.stats.totalMemberships || 0} membresía{data?.stats.totalMemberships !== 1 ? 's' : ''} total
        </Text>
      </View>

      {/* Filtros */}
      <View style={styles.filtersContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContent}>
          {/* Filtro de Tipo */}
          <Menu
            visible={dateMenuVisible}
            onDismiss={() => setDateMenuVisible(false)}
            anchor={
              <Chip
                icon="calendar"
                selected={dateFilter !== 'all'}
                onPress={() => setDateMenuVisible(true)}
                style={[styles.filterChip, dateFilter !== 'all' && styles.filterChipActive]}
                textStyle={[styles.filterChipText, dateFilter !== 'all' && styles.filterChipTextActive]}
              >
                {dateFilter === 'all' ? 'Todas' :
                 dateFilter === 'current' ? 'Vigentes' :
                 dateFilter === 'expired' ? 'Vencidas' : 'Congeladas'}
              </Chip>
            }
          >
            <Menu.Item onPress={() => { setDateFilter('all'); setDateMenuVisible(false); }} title="Todas" />
            <Menu.Item onPress={() => { setDateFilter('current'); setDateMenuVisible(false); }} title="Vigentes" />
            <Menu.Item onPress={() => { setDateFilter('expired'); setDateMenuVisible(false); }} title="Vencidas" />
            <Menu.Item onPress={() => { setDateFilter('frozen'); setDateMenuVisible(false); }} title="Congeladas" />
          </Menu>

          {/* Filtro de Estado */}
          <Menu
            visible={statusMenuVisible}
            onDismiss={() => setStatusMenuVisible(false)}
            anchor={
              <Chip
                icon="check-circle"
                selected={selectedStatus !== null}
                onPress={() => setStatusMenuVisible(true)}
                style={[styles.filterChip, selectedStatus && styles.filterChipActive]}
                textStyle={[styles.filterChipText, selectedStatus && styles.filterChipTextActive]}
              >
                {selectedStatus ? translateStatus(selectedStatus) : 'Estado'}
              </Chip>
            }
          >
            <Menu.Item onPress={() => { setSelectedStatus(null); setStatusMenuVisible(false); }} title="Todos" />
            <Menu.Item onPress={() => { setSelectedStatus('active'); setStatusMenuVisible(false); }} title="Activa" />
            <Menu.Item onPress={() => { setSelectedStatus('expired'); setStatusMenuVisible(false); }} title="Vencida" />
            <Menu.Item onPress={() => { setSelectedStatus('frozen'); setStatusMenuVisible(false); }} title="Congelada" />
            <Menu.Item onPress={() => { setSelectedStatus('cancelled'); setStatusMenuVisible(false); }} title="Cancelada" />
          </Menu>

          {/* Filtro de Periodo */}
          <Menu
            visible={paymentTypeMenuVisible}
            onDismiss={() => setPaymentTypeMenuVisible(false)}
            anchor={
              <Chip
                icon="calendar-month"
                selected={selectedPaymentType !== null}
                onPress={() => setPaymentTypeMenuVisible(true)}
                style={[styles.filterChip, selectedPaymentType && styles.filterChipActive]}
                textStyle={[styles.filterChipText, selectedPaymentType && styles.filterChipTextActive]}
              >
                {selectedPaymentType ? translatePaymentType(selectedPaymentType) : 'Periodo'}
              </Chip>
            }
          >
            <Menu.Item onPress={() => { setSelectedPaymentType(null); setPaymentTypeMenuVisible(false); }} title="Todos" />
            <Menu.Item onPress={() => { setSelectedPaymentType('weekly'); setPaymentTypeMenuVisible(false); }} title="Semanal" />
            <Menu.Item onPress={() => { setSelectedPaymentType('biweekly'); setPaymentTypeMenuVisible(false); }} title="Quincenal" />
            <Menu.Item onPress={() => { setSelectedPaymentType('monthly'); setPaymentTypeMenuVisible(false); }} title="Mensual" />
            <Menu.Item onPress={() => { setSelectedPaymentType('quarterly'); setPaymentTypeMenuVisible(false); }} title="Trimestral" />
            <Menu.Item onPress={() => { setSelectedPaymentType('annual'); setPaymentTypeMenuVisible(false); }} title="Anual" />
          </Menu>

          {/* Botón limpiar filtros */}
          {activeFiltersCount() > 0 && (
            <Chip
              icon="close"
              onPress={clearFilters}
              style={styles.clearFilterChip}
              textStyle={styles.clearFilterChipText}
            >
              Limpiar ({activeFiltersCount()})
            </Chip>
          )}
        </ScrollView>
      </View>

      {/* Stats Cards */}
      {data && (
        <View style={styles.statsContainer}>
          {/* Membresías activas */}
          <Card style={styles.statCardFull}>
            <Card.Content style={styles.statCardContent}>
              <View style={styles.statHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.statLabel}>Membresías activas</Text>
                  <Text style={styles.statValue}>{data.stats.activeMemberships}</Text>
                </View>
                <IconButton
                  icon="account-check"
                  iconColor={colorTokens.success}
                  size={32}
                  style={[styles.statIcon, { backgroundColor: `${colorTokens.success}15` }]}
                />
              </View>
            </Card.Content>
          </Card>
        </View>
      )}

      {/* Título de la sección */}
      <View style={styles.sectionTitleContainer}>
        <Text style={styles.sectionTitle}>Historial Completo</Text>
        {data && data.memberships.length > 0 && (
          <Text style={styles.sectionSubtitle}>
            Mostrando {data.memberships.length} de {data.stats.totalMemberships}
          </Text>
        )}
      </View>
    </>
  );

  const renderMembership = ({ item: membership }: { item: UserMembership }) => {
    const daysRemaining = calculateDaysRemaining(membership.end_date);
    const isActive = membership.status === 'active' && daysRemaining > 0;
    const daysTotal = membership.start_date && membership.end_date
      ? daysBetween(membership.start_date, membership.end_date)
      : 0;

    return (
      <Card style={styles.membershipCard}>
        <Card.Content>
          <View style={styles.membershipItem}>
            {/* Header con plan y estado */}
            <View style={styles.membershipHeader}>
              <View style={styles.membershipHeaderLeft}>
                <Text style={styles.membershipPlan}>
                  {membership.membership_plans?.name || 'Plan No Disponible'}
                </Text>
                <Text style={styles.membershipDate}>
                  Inicio: {formatDateForDisplay(membership.start_date)}
                </Text>
              </View>
              <View style={styles.membershipHeaderRight}>
                <Chip
                  style={{
                    backgroundColor: `${getStatusColor(membership.status)}15`,
                    borderColor: `${getStatusColor(membership.status)}30`,
                    borderWidth: 1,
                  }}
                  textStyle={{
                    color: getStatusColor(membership.status),
                    fontWeight: '700',
                    fontSize: 11,
                  }}
                  compact
                >
                  {translateStatus(membership.status)}
                </Chip>
              </View>
            </View>

            {/* Días restantes (solo si está activa) */}
            {isActive && (
              <View style={styles.daysRemainingContainer}>
                <IconButton icon="clock-outline" iconColor={colorTokens.success} size={20} style={{ margin: 0 }} />
                <Text style={styles.daysRemainingText}>
                  {daysRemaining} días restantes de {daysTotal}
                </Text>
              </View>
            )}

            {/* Periodo */}
            <View style={styles.membershipInfo}>
              <Text style={styles.membershipLabel}>Periodo:</Text>
              <Text style={styles.membershipValue}>
                {translatePaymentType(membership.payment_type)}
              </Text>
            </View>

            {/* Vigencia */}
            {membership.end_date && (
              <View style={styles.membershipInfo}>
                <Text style={styles.membershipLabel}>Vigencia:</Text>
                <Text style={styles.membershipValue}>
                  {formatDateForDisplay(membership.start_date)} - {formatDateForDisplay(membership.end_date)}
                </Text>
              </View>
            )}

            {/* Visitas (si aplica) */}
            {membership.total_visits && (
              <View style={styles.membershipInfo}>
                <Text style={styles.membershipLabel}>Visitas:</Text>
                <Text style={styles.membershipValue}>
                  {membership.remaining_visits || 0} / {membership.total_visits}
                </Text>
              </View>
            )}

            {/* Total pagado */}
            <View style={styles.membershipInfo}>
              <Text style={styles.membershipLabel}>Total pagado:</Text>
              <Text style={[styles.membershipValueBold, { color: colorTokens.success }]}>
                {formatCurrency(Number(membership.paid_amount))}
              </Text>
            </View>

            {/* Pendiente (si hay) */}
            {Number(membership.pending_amount) > 0 && (
              <View style={styles.membershipInfo}>
                <Text style={styles.membershipLabel}>Pendiente:</Text>
                <Text style={[styles.membershipValueBold, { color: colorTokens.warning }]}>
                  {formatCurrency(Number(membership.pending_amount))}
                </Text>
              </View>
            )}

            {/* Días congelados */}
            {membership.total_frozen_days > 0 && (
              <View style={styles.frozenInfoBox}>
                <IconButton icon="snowflake" iconColor={colorTokens.info} size={16} style={{ margin: 0 }} />
                <Text style={styles.frozenInfoText}>
                  Congelada {membership.total_frozen_days} día{membership.total_frozen_days !== 1 ? 's' : ''}
                </Text>
              </View>
            )}
          </View>
        </Card.Content>
      </Card>
    );
  };

  const renderFooter = () => {
    if (!loadingMore) return <View style={{ height: 32 }} />;

    return (
      <View style={styles.loadingMoreContainer}>
        <ActivityIndicator size="small" color={colorTokens.brand} />
        <Text style={styles.loadingMoreText}>Cargando más membresías...</Text>
      </View>
    );
  };

  const renderEmpty = () => (
    <Card style={styles.emptyCard}>
      <Card.Content>
        <View style={styles.emptyContainer}>
          <IconButton icon="card-account-details-outline" size={64} iconColor={colorTokens.textSecondary} />
          <Text style={styles.emptyText}>
            {activeFiltersCount() > 0
              ? 'No se encontraron membresías con estos filtros'
              : 'No se encontraron membresías registradas'}
          </Text>
          {activeFiltersCount() > 0 && (
            <Button
              mode="outlined"
              onPress={clearFilters}
              style={styles.clearFiltersButton}
              textColor={colorTokens.brand}
            >
              Limpiar filtros
            </Button>
          )}
        </View>
      </Card.Content>
    </Card>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={data?.memberships || []}
        renderItem={renderMembership}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={renderFooter}
        ListEmptyComponent={!loading ? renderEmpty : null}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colorTokens.brand}
            colors={[colorTokens.brand]}
          />
        }
        contentContainerStyle={styles.flatListContent}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTokens.black,
  },
  flatListContent: {
    flexGrow: 1,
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
  loadingMoreContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  loadingMoreText: {
    marginTop: 8,
    color: colorTokens.textSecondary,
    fontSize: 13,
  },
  header: {
    padding: 20,
    paddingTop: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colorTokens.textPrimary,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: colorTokens.textSecondary,
    fontWeight: '500',
  },
  filtersContainer: {
    marginBottom: 16,
    paddingLeft: 16,
  },
  filtersContent: {
    gap: 8,
    paddingRight: 16,
  },
  filterChip: {
    backgroundColor: colorTokens.surfaceLevel2,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
  },
  filterChipActive: {
    backgroundColor: `${colorTokens.brand}20`,
    borderColor: colorTokens.brand,
  },
  filterChipText: {
    color: colorTokens.textSecondary,
    fontWeight: '600',
    fontSize: 12,
  },
  filterChipTextActive: {
    color: colorTokens.brand,
    fontWeight: '700',
  },
  clearFilterChip: {
    backgroundColor: `${colorTokens.danger}15`,
    borderColor: colorTokens.danger,
    borderWidth: 1,
  },
  clearFilterChipText: {
    color: colorTokens.danger,
    fontWeight: '700',
    fontSize: 12,
  },
  statsContainer: {
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  statCardFull: {
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  statCardContent: {
    padding: 16,
  },
  statHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  statLabel: {
    fontSize: 11,
    color: colorTokens.textSecondary,
    marginBottom: 2,
    fontWeight: '600',
    lineHeight: 14,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: colorTokens.textPrimary,
    marginTop: 8,
  },
  statIcon: {
    margin: 0,
    backgroundColor: `${colorTokens.brand}15`,
  },
  sectionTitleContainer: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colorTokens.brand,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    fontWeight: '500',
  },
  membershipCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    elevation: 3,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  emptyCard: {
    marginHorizontal: 16,
    marginTop: 24,
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  emptyContainer: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyText: {
    color: colorTokens.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 16,
    paddingHorizontal: 32,
  },
  clearFiltersButton: {
    marginTop: 16,
    borderColor: colorTokens.brand,
  },
  membershipItem: {
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  membershipHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  membershipHeaderLeft: {
    flex: 1,
  },
  membershipHeaderRight: {
    marginLeft: 12,
  },
  membershipPlan: {
    fontSize: 16,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginBottom: 4,
  },
  membershipDate: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    fontWeight: '500',
  },
  daysRemainingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: `${colorTokens.success}15`,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: `${colorTokens.success}30`,
  },
  daysRemainingText: {
    fontSize: 13,
    fontWeight: '700',
    color: colorTokens.success,
  },
  membershipInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    minHeight: 24,
  },
  membershipLabel: {
    fontSize: 13,
    color: colorTokens.textSecondary,
    fontWeight: '600',
    width: 110,
  },
  membershipValue: {
    fontSize: 13,
    color: colorTokens.textPrimary,
    fontWeight: '500',
    flex: 1,
  },
  membershipValueBold: {
    fontSize: 14,
    color: colorTokens.textPrimary,
    fontWeight: '700',
    flex: 1,
  },
  frozenInfoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    backgroundColor: `${colorTokens.info}15`,
    borderRadius: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: `${colorTokens.info}30`,
  },
  frozenInfoText: {
    fontSize: 12,
    fontWeight: '600',
    color: colorTokens.info,
  },
});
