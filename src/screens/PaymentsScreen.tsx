import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  RefreshControl,
  Alert,
  FlatList,
  ScrollView
} from 'react-native';
import { Card, Text, ActivityIndicator, Chip, IconButton, Menu, Button } from 'react-native-paper';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { colorTokens } from '../config/theme';
import { formatTimestampDateOnly, formatDateForDisplay } from '../utils/dateUtils';

// Interfaces
interface MembershipPlan {
  name: string;
}

interface UserMembership {
  payment_type: string;
  start_date: string;
  end_date: string;
  status: string;
  plan_id: string;
  membership_plans?: MembershipPlan;
}

interface PaymentDetail {
  id: string;
  membership_id: string;
  payment_method: string;
  amount: number;
  commission_rate: number | null;
  commission_amount: number | null;
  payment_reference: string | null;
  sequence_order: number;
  created_at: string;
  user_memberships?: UserMembership;
}

interface PaymentsData {
  payments: PaymentDetail[];
  stats: {
    totalPayments: number;
    averagePayment: number;
  };
}

export default function PaymentsScreen() {
  const { user } = useAuth();
  const [data, setData] = useState<PaymentsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Paginación
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const PAGE_SIZE = 15;

  // Filtros
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<'all' | 'week' | 'month' | 'year'>('all');

  // Menus
  const [methodMenuVisible, setMethodMenuVisible] = useState(false);
  const [dateMenuVisible, setDateMenuVisible] = useState(false);

  const getDateFilter = () => {
    const now = new Date();
    switch (dateFilter) {
      case 'week':
        const weekAgo = new Date(now);
        weekAgo.setDate(weekAgo.getDate() - 7);
        return weekAgo.toISOString();
      case 'month':
        const monthAgo = new Date(now);
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        return monthAgo.toISOString();
      case 'year':
        const yearAgo = new Date(now);
        yearAgo.setFullYear(yearAgo.getFullYear() - 1);
        return yearAgo.toISOString();
      default:
        return null;
    }
  };

  const loadPayments = useCallback(async (isLoadMore = false) => {
    if (!user) return;
    if (isLoadMore && !hasMore) return;

    try {
      if (isLoadMore) {
        setLoadingMore(true);
      }

      const currentPage = isLoadMore ? page + 1 : 0;
      const offset = currentPage * PAGE_SIZE;

      console.log('💳 [PAYMENTS] Cargando pagos, página:', currentPage);

      // Primero obtener las membresías del usuario
      const { data: userMemberships, error: membershipsError } = await supabase
        .from('user_memberships')
        .select('id')
        .eq('userid', user.id);

      if (membershipsError) {
        console.error('❌ [PAYMENTS] Error al obtener membresías:', membershipsError);
        throw membershipsError;
      }

      const membershipIds = (userMemberships || []).map(m => m.id);

      if (membershipIds.length === 0) {
        console.log('⚠️ [PAYMENTS] Usuario sin membresías');
        setData({
          payments: [],
          stats: {
            totalPayments: 0,
            averagePayment: 0
          }
        });
        setHasMore(false);
        return;
      }

      // Construir query base
      let query = supabase
        .from('membership_payment_details')
        .select(`
          *,
          user_memberships!membership_payment_details_membership_id_fkey (
            payment_type,
            start_date,
            end_date,
            status,
            plan_id,
            membership_plans!plan_id (name)
          )
        `, { count: 'exact' })
        .in('membership_id', membershipIds);

      // Aplicar filtros
      if (selectedMethod) {
        query = query.eq('payment_method', selectedMethod);
      }

      const dateFilterValue = getDateFilter();
      if (dateFilterValue) {
        query = query.gte('created_at', dateFilterValue);
      }

      // Aplicar paginación
      query = query
        .order('created_at', { ascending: false })
        .range(offset, offset + PAGE_SIZE - 1);

      const { data: paymentsData, error: paymentsError, count } = await query;

      if (paymentsError) {
        console.error('❌ [PAYMENTS] Error:', paymentsError);
        throw paymentsError;
      }

      console.log(`✅ [PAYMENTS] ${paymentsData?.length || 0} pagos cargados (total: ${count})`);

      // Verificar si hay más páginas
      const totalLoaded = offset + (paymentsData?.length || 0);
      setHasMore(totalLoaded < (count || 0));

      // Obtener estadísticas (sin paginación)
      const { data: allPaymentsForStats } = await supabase
        .from('membership_payment_details')
        .select('amount')
        .in('membership_id', membershipIds);

      const totalPayments = count || 0;
      const totalPaid = (allPaymentsForStats || [])
        .reduce((sum, p) => sum + Number(p.amount || 0), 0);
      const averagePayment = totalPayments > 0 ? totalPaid / totalPayments : 0;

      // Actualizar estado
      if (isLoadMore) {
        setData((prevData) => ({
          payments: [...(prevData?.payments || []), ...(paymentsData || [])],
          stats: {
            totalPayments,
            averagePayment
          }
        }));
        setPage(currentPage);
      } else {
        setData({
          payments: paymentsData || [],
          stats: {
            totalPayments,
            averagePayment
          }
        });
        setPage(0);
      }
    } catch (err: any) {
      console.error('❌ [PAYMENTS] Error:', err);
      Alert.alert('Error', 'No se pudo cargar el historial de pagos');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [user, page, hasMore, selectedMethod, dateFilter]);

  useEffect(() => {
    setLoading(true);
    setPage(0);
    setHasMore(true);
    loadPayments(false);
  }, [selectedMethod, dateFilter]);

  useEffect(() => {
    if (page === 0) {
      loadPayments(false);
    }
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    setPage(0);
    setHasMore(true);
    await loadPayments(false);
  };

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      loadPayments(true);
    }
  };

  const clearFilters = () => {
    setSelectedMethod(null);
    setDateFilter('all');
  };

  const activeFiltersCount = () => {
    let count = 0;
    if (selectedMethod) count++;
    if (dateFilter !== 'all') count++;
    return count;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  const getPaymentMethodColor = (method: string): string => {
    const colors: Record<string, string> = {
      efectivo: colorTokens.success,
      tarjeta_credito: colorTokens.info,
      tarjeta_debito: colorTokens.info,
      transferencia: colorTokens.warning,
      otro: colorTokens.textSecondary
    };
    return colors[method?.toLowerCase()] || colorTokens.textSecondary;
  };

  const translatePaymentMethod = (method: string): string => {
    const translations: Record<string, string> = {
      efectivo: 'Efectivo',
      tarjeta_credito: 'Tarjeta Crédito',
      tarjeta_debito: 'Tarjeta Débito',
      transferencia: 'Transferencia',
      otro: 'Otro'
    };
    return translations[method?.toLowerCase()] || method;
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
        <Text style={styles.loadingText}>Cargando pagos...</Text>
      </View>
    );
  }

  const renderHeader = () => (
    <>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Mis Pagos</Text>
        <Text style={styles.subtitle}>
          {data?.stats.totalPayments || 0} pago{data?.stats.totalPayments !== 1 ? 's' : ''} realizado{data?.stats.totalPayments !== 1 ? 's' : ''}
        </Text>
      </View>

      {/* Filtros */}
      <View style={styles.filtersContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContent}>
          {/* Filtro de Fecha */}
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
                {dateFilter === 'all' ? 'Fecha' :
                 dateFilter === 'week' ? 'Última semana' :
                 dateFilter === 'month' ? 'Último mes' : 'Último año'}
              </Chip>
            }
          >
            <Menu.Item onPress={() => { setDateFilter('all'); setDateMenuVisible(false); }} title="Todas" />
            <Menu.Item onPress={() => { setDateFilter('week'); setDateMenuVisible(false); }} title="Última semana" />
            <Menu.Item onPress={() => { setDateFilter('month'); setDateMenuVisible(false); }} title="Último mes" />
            <Menu.Item onPress={() => { setDateFilter('year'); setDateMenuVisible(false); }} title="Último año" />
          </Menu>

          {/* Filtro de Método */}
          <Menu
            visible={methodMenuVisible}
            onDismiss={() => setMethodMenuVisible(false)}
            anchor={
              <Chip
                icon="cash"
                selected={selectedMethod !== null}
                onPress={() => setMethodMenuVisible(true)}
                style={[styles.filterChip, selectedMethod && styles.filterChipActive]}
                textStyle={[styles.filterChipText, selectedMethod && styles.filterChipTextActive]}
              >
                {selectedMethod ? translatePaymentMethod(selectedMethod) : 'Método'}
              </Chip>
            }
          >
            <Menu.Item onPress={() => { setSelectedMethod(null); setMethodMenuVisible(false); }} title="Todos" />
            <Menu.Item onPress={() => { setSelectedMethod('efectivo'); setMethodMenuVisible(false); }} title="Efectivo" />
            <Menu.Item onPress={() => { setSelectedMethod('tarjeta_credito'); setMethodMenuVisible(false); }} title="Tarjeta Crédito" />
            <Menu.Item onPress={() => { setSelectedMethod('tarjeta_debito'); setMethodMenuVisible(false); }} title="Tarjeta Débito" />
            <Menu.Item onPress={() => { setSelectedMethod('transferencia'); setMethodMenuVisible(false); }} title="Transferencia" />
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
          {/* Promedio por pago */}
          <Card style={styles.statCardFull}>
            <Card.Content style={styles.statCardContent}>
              <View style={styles.statHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.statLabel}>Promedio por pago</Text>
                  <Text style={styles.statValue}>
                    {formatCurrency(data.stats.averagePayment)}
                  </Text>
                </View>
                <IconButton
                  icon="chart-line"
                  iconColor={colorTokens.info}
                  size={32}
                  style={[styles.statIcon, { backgroundColor: `${colorTokens.info}15` }]}
                />
              </View>
            </Card.Content>
          </Card>
        </View>
      )}

      {/* Título de la sección */}
      <View style={styles.sectionTitleContainer}>
        <Text style={styles.sectionTitle}>Historial de Transacciones</Text>
        {data && data.payments.length > 0 && (
          <Text style={styles.sectionSubtitle}>
            Mostrando {data.payments.length} de {data.stats.totalPayments}
          </Text>
        )}
      </View>
    </>
  );

  const renderPayment = ({ item: payment }: { item: PaymentDetail }) => {
    const planName = payment.user_memberships?.membership_plans?.name || 'Plan no disponible';
    const paymentType = payment.user_memberships?.payment_type || '';

    return (
      <Card style={styles.paymentCard}>
        <Card.Content>
          <View style={styles.paymentItem}>
            {/* Header con fecha */}
            <View style={styles.paymentHeader}>
              <View style={styles.paymentHeaderLeft}>
                <View style={styles.dateContainer}>
                  <IconButton
                    icon="calendar"
                    iconColor={colorTokens.textSecondary}
                    size={18}
                    style={{ margin: 0 }}
                  />
                  <Text style={styles.paymentDate}>
                    {formatTimestampDateOnly(payment.created_at)}
                  </Text>
                </View>
              </View>
              <View style={styles.paymentHeaderRight}>
                <Chip
                  style={{
                    backgroundColor: `${getPaymentMethodColor(payment.payment_method)}15`,
                    borderColor: `${getPaymentMethodColor(payment.payment_method)}30`,
                    borderWidth: 1,
                  }}
                  textStyle={{
                    color: getPaymentMethodColor(payment.payment_method),
                    fontWeight: '700',
                    fontSize: 11,
                  }}
                  compact
                >
                  {translatePaymentMethod(payment.payment_method)}
                </Chip>
              </View>
            </View>

            {/* Monto principal */}
            <View style={styles.amountContainer}>
              <Text style={styles.amountLabel}>Monto</Text>
              <Text style={styles.amountValue}>
                {formatCurrency(Number(payment.amount))}
              </Text>
            </View>

            {/* Plan */}
            <View style={styles.paymentInfo}>
              <Text style={styles.paymentLabel}>Plan:</Text>
              <Text style={styles.paymentValue}>{planName}</Text>
            </View>

            {/* Periodo */}
            {paymentType && (
              <View style={styles.paymentInfo}>
                <Text style={styles.paymentLabel}>Periodo:</Text>
                <Text style={styles.paymentValue}>
                  {translatePaymentType(paymentType)}
                </Text>
              </View>
            )}

            {/* Referencia */}
            {payment.payment_reference && (
              <View style={styles.paymentInfo}>
                <Text style={styles.paymentLabel}>Referencia:</Text>
                <Text style={styles.paymentValueSmall}>
                  {payment.payment_reference}
                </Text>
              </View>
            )}

            {/* Número de secuencia */}
            {payment.sequence_order > 1 && (
              <View style={styles.sequenceInfo}>
                <IconButton icon="counter" iconColor={colorTokens.info} size={16} style={{ margin: 0 }} />
                <Text style={styles.sequenceText}>
                  Pago #{payment.sequence_order}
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
        <Text style={styles.loadingMoreText}>Cargando más pagos...</Text>
      </View>
    );
  };

  const renderEmpty = () => (
    <Card style={styles.emptyCard}>
      <Card.Content>
        <View style={styles.emptyContainer}>
          <IconButton icon="credit-card-off-outline" size={64} iconColor={colorTokens.textSecondary} />
          <Text style={styles.emptyText}>
            {activeFiltersCount() > 0
              ? 'No se encontraron pagos con estos filtros'
              : 'No se encontraron pagos registrados'}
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
        data={data?.payments || []}
        renderItem={renderPayment}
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
  paymentCard: {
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
  paymentItem: {
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  paymentHeaderLeft: {
    flex: 1,
  },
  paymentHeaderRight: {
    marginLeft: 12,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paymentDate: {
    fontSize: 13,
    fontWeight: '600',
    color: colorTokens.textSecondary,
  },
  amountContainer: {
    padding: 16,
    backgroundColor: `${colorTokens.brand}15`,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: `${colorTokens.brand}30`,
  },
  amountLabel: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    fontWeight: '600',
    marginBottom: 4,
  },
  amountValue: {
    fontSize: 28,
    fontWeight: '900',
    color: colorTokens.brand,
  },
  paymentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    minHeight: 24,
  },
  paymentLabel: {
    fontSize: 13,
    color: colorTokens.textSecondary,
    fontWeight: '600',
    width: 90,
  },
  paymentValue: {
    fontSize: 13,
    color: colorTokens.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  paymentValueSmall: {
    fontSize: 11,
    color: colorTokens.textMuted,
    fontWeight: '500',
    flex: 1,
  },
  sequenceInfo: {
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
  sequenceText: {
    fontSize: 12,
    fontWeight: '600',
    color: colorTokens.info,
  },
});
