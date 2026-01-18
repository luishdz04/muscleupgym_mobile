import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Alert,
  TouchableOpacity,
  FlatList
} from 'react-native';
import { Card, Text, ActivityIndicator, Chip, Divider, IconButton, Searchbar, Menu, Button } from 'react-native-paper';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { colorTokens } from '../config/theme';
import { formatTimestampDateOnly } from '../utils/dateUtils';

// Interfaces
interface SaleItem {
  id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

interface Sale {
  id: string;
  sale_number: string;
  sale_type: string;
  total_amount: number;
  paid_amount: number;
  pending_amount: number;
  status: string;
  payment_status: string;
  created_at: string;
}

interface PurchasesData {
  purchases: Sale[];
  stats: {
    totalSpentThisYear: number;
    totalPurchases: number;
    pendingAmount: number;
  };
}

export default function PurchasesScreen() {
  const { user } = useAuth();
  const [data, setData] = useState<PurchasesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedSale, setExpandedSale] = useState<string | null>(null);

  // Paginación
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const PAGE_SIZE = 15;

  // Filtros
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<'all' | 'week' | 'month' | 'year'>('all');

  // Menus
  const [typeMenuVisible, setTypeMenuVisible] = useState(false);
  const [statusMenuVisible, setStatusMenuVisible] = useState(false);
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

  const loadPurchases = useCallback(async (isLoadMore = false) => {
    if (!user) return;
    if (isLoadMore && !hasMore) return;

    try {
      if (isLoadMore) {
        setLoadingMore(true);
      }

      const currentPage = isLoadMore ? page + 1 : 0;
      const offset = currentPage * PAGE_SIZE;

      console.log('🛒 [PURCHASES] Cargando compras, página:', currentPage);

      // Construir query base
      let query = supabase
        .from('sales')
        .select('*', { count: 'exact' })
        .eq('customer_id', user.id);

      // Aplicar filtros
      if (searchQuery) {
        query = query.ilike('sale_number', `%${searchQuery}%`);
      }

      if (selectedType) {
        query = query.eq('sale_type', selectedType);
      }

      if (selectedStatus) {
        query = query.eq('status', selectedStatus);
      }

      const dateFilterValue = getDateFilter();
      if (dateFilterValue) {
        query = query.gte('created_at', dateFilterValue);
      }

      // Aplicar paginación
      query = query
        .order('created_at', { ascending: false })
        .range(offset, offset + PAGE_SIZE - 1);

      const { data: salesData, error: salesError, count } = await query;

      if (salesError) {
        console.error('❌ [PURCHASES] Error:', salesError);
        throw salesError;
      }

      console.log(`✅ [PURCHASES] ${salesData?.length || 0} compras cargadas (total: ${count})`);

      // Verificar si hay más páginas
      const totalLoaded = offset + (salesData?.length || 0);
      setHasMore(totalLoaded < (count || 0));

      // Obtener estadísticas (sin paginación)
      const { data: allSalesForStats } = await supabase
        .from('sales')
        .select('paid_amount, pending_amount, created_at')
        .eq('customer_id', user.id);

      const currentYear = new Date().getFullYear();
      const totalSpentThisYear = (allSalesForStats || [])
        .filter((sale) => new Date(sale.created_at).getFullYear() === currentYear)
        .reduce((sum, sale) => sum + Number(sale.paid_amount || 0), 0);

      const totalPurchases = count || 0;
      const pendingAmount = (allSalesForStats || []).reduce(
        (sum, sale) => sum + Number(sale.pending_amount || 0),
        0
      );

      // Actualizar estado
      if (isLoadMore) {
        setData((prevData) => ({
          purchases: [...(prevData?.purchases || []), ...(salesData || [])],
          stats: {
            totalSpentThisYear,
            totalPurchases,
            pendingAmount
          }
        }));
        setPage(currentPage);
      } else {
        setData({
          purchases: salesData || [],
          stats: {
            totalSpentThisYear,
            totalPurchases,
            pendingAmount
          }
        });
        setPage(0);
      }
    } catch (err: any) {
      console.error('❌ [PURCHASES] Error:', err);
      Alert.alert('Error', 'No se pudo cargar el historial de compras');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [user, page, hasMore, searchQuery, selectedType, selectedStatus, dateFilter]);

  useEffect(() => {
    setLoading(true);
    setPage(0);
    setHasMore(true);
    loadPurchases(false);
  }, [searchQuery, selectedType, selectedStatus, dateFilter]);

  useEffect(() => {
    if (page === 0) {
      loadPurchases(false);
    }
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    setPage(0);
    setHasMore(true);
    await loadPurchases(false);
  };

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      loadPurchases(true);
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedType(null);
    setSelectedStatus(null);
    setDateFilter('all');
  };

  const activeFiltersCount = () => {
    let count = 0;
    if (searchQuery) count++;
    if (selectedType) count++;
    if (selectedStatus) count++;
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
      completed: colorTokens.success,
      pending: colorTokens.warning,
      cancelled: colorTokens.danger,
      refunded: colorTokens.info,
      expired: colorTokens.textSecondary,
    };
    return colors[status?.toLowerCase()] || colorTokens.textSecondary;
  };

  const translateStatus = (status: string): string => {
    const translations: Record<string, string> = {
      completed: 'Completado',
      pending: 'Pendiente',
      cancelled: 'Cancelado',
      refunded: 'Reembolsado',
      expired: 'Expirado',
    };
    return translations[status?.toLowerCase()] || status;
  };

  const translateSaleType = (saleType: string): string => {
    const translations: Record<string, string> = {
      sale: 'Venta Directa',
      layaway: 'Apartado',
    };
    return translations[saleType?.toLowerCase()] || saleType;
  };

  const getSaleTypeColor = (saleType: string): string => {
    const colors: Record<string, string> = {
      sale: colorTokens.brand,
      layaway: colorTokens.info,
    };
    return colors[saleType?.toLowerCase()] || colorTokens.textSecondary;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colorTokens.brand} />
        <Text style={styles.loadingText}>Cargando compras...</Text>
      </View>
    );
  }

  const renderHeader = () => (
    <>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Mis Compras</Text>
        <Text style={styles.subtitle}>
          {data?.stats.totalPurchases || 0} compra{data?.stats.totalPurchases !== 1 ? 's' : ''} total
        </Text>
      </View>

      {/* Barra de búsqueda */}
      <View style={styles.searchContainer}>
        <Searchbar
          placeholder="Buscar por número de venta..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchBar}
          iconColor={colorTokens.brand}
          placeholderTextColor={colorTokens.textSecondary}
          theme={{ colors: { primary: colorTokens.brand } }}
        />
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

          {/* Filtro de Tipo */}
          <Menu
            visible={typeMenuVisible}
            onDismiss={() => setTypeMenuVisible(false)}
            anchor={
              <Chip
                icon="tag"
                selected={selectedType !== null}
                onPress={() => setTypeMenuVisible(true)}
                style={[styles.filterChip, selectedType && styles.filterChipActive]}
                textStyle={[styles.filterChipText, selectedType && styles.filterChipTextActive]}
              >
                {selectedType ? translateSaleType(selectedType) : 'Tipo'}
              </Chip>
            }
          >
            <Menu.Item onPress={() => { setSelectedType(null); setTypeMenuVisible(false); }} title="Todos" />
            <Menu.Item onPress={() => { setSelectedType('sale'); setTypeMenuVisible(false); }} title="Venta Directa" />
            <Menu.Item onPress={() => { setSelectedType('layaway'); setTypeMenuVisible(false); }} title="Apartado" />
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
            <Menu.Item onPress={() => { setSelectedStatus('completed'); setStatusMenuVisible(false); }} title="Completado" />
            <Menu.Item onPress={() => { setSelectedStatus('pending'); setStatusMenuVisible(false); }} title="Pendiente" />
            <Menu.Item onPress={() => { setSelectedStatus('cancelled'); setStatusMenuVisible(false); }} title="Cancelado" />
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
          {/* Total compras */}
          <Card style={styles.statCard}>
            <Card.Content style={styles.statCardContent}>
              <View style={styles.statHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.statLabel}>Total</Text>
                  <Text style={styles.statLabel}>compras</Text>
                  <Text style={styles.statValue}>{data.stats.totalPurchases}</Text>
                </View>
                <IconButton
                  icon="shopping"
                  iconColor={colorTokens.brand}
                  size={32}
                  style={styles.statIcon}
                />
              </View>
            </Card.Content>
          </Card>

          {/* Monto pendiente */}
          <Card style={styles.statCard}>
            <Card.Content style={styles.statCardContent}>
              <View style={styles.statHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.statLabel}>Monto</Text>
                  <Text style={styles.statLabel}>pendiente</Text>
                  <Text style={[styles.statValue, { fontSize: 16 }]} numberOfLines={1} adjustsFontSizeToFit>
                    {formatCurrency(data.stats.pendingAmount)}
                  </Text>
                </View>
                <IconButton
                  icon="alert-circle"
                  iconColor={colorTokens.warning}
                  size={32}
                  style={[styles.statIcon, { backgroundColor: `${colorTokens.warning}15` }]}
                />
              </View>
            </Card.Content>
          </Card>
        </View>
      )}

      {/* Título de la sección */}
      <View style={styles.sectionTitleContainer}>
        <Text style={styles.sectionTitle}>Historial de Compras</Text>
        {data && data.purchases.length > 0 && (
          <Text style={styles.sectionSubtitle}>
            Mostrando {data.purchases.length} de {data.stats.totalPurchases}
          </Text>
        )}
      </View>
    </>
  );

  const renderSale = ({ item: sale, index }: { item: Sale; index: number }) => (
    <Card style={styles.purchaseCard}>
      <Card.Content>
        <View style={styles.saleItem}>
          {/* Header con número y fecha */}
          <View style={styles.saleHeader}>
            <View style={styles.saleHeaderLeft}>
              <Text style={styles.saleNumber}>#{sale.sale_number}</Text>
              <Text style={styles.saleDate}>
                {formatTimestampDateOnly(sale.created_at)}
              </Text>
            </View>
            <View style={styles.saleHeaderRight}>
              <Chip
                style={{
                  backgroundColor: `${getStatusColor(sale.status)}15`,
                  borderColor: `${getStatusColor(sale.status)}30`,
                  borderWidth: 1,
                }}
                textStyle={{
                  color: getStatusColor(sale.status),
                  fontWeight: '700',
                  fontSize: 11,
                }}
                compact
              >
                {translateStatus(sale.status)}
              </Chip>
            </View>
          </View>

          {/* Tipo de venta */}
          <View style={styles.saleInfo}>
            <Text style={styles.saleLabel}>Tipo:</Text>
            <View style={styles.saleValueContainer}>
              <Chip
                style={{
                  backgroundColor: `${getSaleTypeColor(sale.sale_type)}15`,
                  borderColor: `${getSaleTypeColor(sale.sale_type)}30`,
                  borderWidth: 1,
                  height: 28,
                }}
                textStyle={{
                  color: getSaleTypeColor(sale.sale_type),
                  fontWeight: '600',
                  fontSize: 11,
                }}
                compact
              >
                {translateSaleType(sale.sale_type)}
              </Chip>
            </View>
          </View>

          {/* Total */}
          <View style={styles.saleInfo}>
            <Text style={styles.saleLabel}>Total:</Text>
            <Text style={[styles.saleValueBold, { color: colorTokens.textPrimary }]}>
              {formatCurrency(Number(sale.total_amount))}
            </Text>
          </View>

          {/* Pagado */}
          <View style={styles.saleInfo}>
            <Text style={styles.saleLabel}>Pagado:</Text>
            <Text style={[styles.saleValue, { color: colorTokens.success }]}>
              {formatCurrency(Number(sale.paid_amount))}
            </Text>
          </View>

          {/* Pendiente */}
          {Number(sale.pending_amount) > 0 && (
            <View style={styles.saleInfo}>
              <Text style={styles.saleLabel}>Pendiente:</Text>
              <Text style={[styles.saleValueBold, { color: colorTokens.warning }]}>
                {formatCurrency(Number(sale.pending_amount))}
              </Text>
            </View>
          )}
        </View>
      </Card.Content>
    </Card>
  );

  const renderFooter = () => {
    if (!loadingMore) return <View style={{ height: 32 }} />;

    return (
      <View style={styles.loadingMoreContainer}>
        <ActivityIndicator size="small" color={colorTokens.brand} />
        <Text style={styles.loadingMoreText}>Cargando más compras...</Text>
      </View>
    );
  };

  const renderEmpty = () => (
    <Card style={styles.emptyCard}>
      <Card.Content>
        <View style={styles.emptyContainer}>
          <IconButton icon="shopping-outline" size={64} iconColor={colorTokens.textSecondary} />
          <Text style={styles.emptyText}>
            {searchQuery || selectedType || selectedStatus || dateFilter !== 'all'
              ? 'No se encontraron compras con estos filtros'
              : 'No se encontraron compras registradas'}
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
        data={data?.purchases || []}
        renderItem={renderSale}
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
  searchContainer: {
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  searchBar: {
    backgroundColor: colorTokens.surfaceLevel2,
    elevation: 0,
    borderRadius: 12,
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
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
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
  purchaseCard: {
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
  saleItem: {
    paddingVertical: 16,
    paddingHorizontal: 4,
  },
  saleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  saleHeaderLeft: {
    flex: 1,
  },
  saleHeaderRight: {
    marginLeft: 12,
  },
  saleNumber: {
    fontSize: 15,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginBottom: 4,
  },
  saleDate: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    fontWeight: '500',
  },
  saleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    minHeight: 32,
  },
  saleLabel: {
    fontSize: 13,
    color: colorTokens.textSecondary,
    fontWeight: '600',
    width: 75,
  },
  saleValueContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  saleValue: {
    fontSize: 14,
    color: colorTokens.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  saleValueBold: {
    fontSize: 15,
    color: colorTokens.textPrimary,
    fontWeight: '700',
    flex: 1,
  },
});
