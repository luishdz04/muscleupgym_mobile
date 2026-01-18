import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  RefreshControl,
  Alert,
  FlatList,
  ScrollView
} from 'react-native';
import { Card, Text, ActivityIndicator, Chip, IconButton, Menu, Divider } from 'react-native-paper';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { colorTokens } from '../config/theme';
import { formatTimestampDateOnly, formatTimestampTimeOnly } from '../utils/dateUtils';

// Interfaces
interface AccessLog {
  id: string;
  user_id: string;
  device_id: string | null;
  access_type: string;
  access_method: string | null;
  device_verify_mode: number | null;
  success: boolean;
  denial_reason: string | null;
  membership_status: string | null;
  device_timestamp: string | null;
  created_at: string;
}

interface AccessLogsData {
  accessLogs: AccessLog[];
  stats: {
    totalAccesses: number;
    successfulAccessesThisMonth: number;
  };
}

export default function AttendanceScreen() {
  const { user } = useAuth();
  const [data, setData] = useState<AccessLogsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Paginación
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const PAGE_SIZE = 20;

  // Filtros
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'success' | 'denied'>('all');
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

  const loadAccessLogs = useCallback(async (isLoadMore = false) => {
    if (!user) return;
    if (isLoadMore && !hasMore) return;

    try {
      if (isLoadMore) {
        setLoadingMore(true);
      }

      const currentPage = isLoadMore ? page + 1 : 0;
      const offset = currentPage * PAGE_SIZE;

      console.log('🔍 [ATTENDANCE] Cargando accesos, página:', currentPage);

      // Construir query base
      let query = supabase
        .from('access_logs')
        .select('*', { count: 'exact' })
        .eq('user_id', user.id);

      // Aplicar filtros
      if (selectedType) {
        query = query.eq('access_type', selectedType);
      }

      if (selectedStatus !== 'all') {
        query = query.eq('success', selectedStatus === 'success');
      }

      const dateFilterValue = getDateFilter();
      if (dateFilterValue) {
        query = query.gte('created_at', dateFilterValue);
      }

      // Aplicar paginación
      query = query
        .order('created_at', { ascending: false })
        .range(offset, offset + PAGE_SIZE - 1);

      const { data: accessLogsData, error: logsError, count } = await query;

      if (logsError) {
        console.error('❌ [ATTENDANCE] Error:', logsError);
        throw logsError;
      }

      console.log(`✅ [ATTENDANCE] ${accessLogsData?.length || 0} accesos cargados (total: ${count})`);

      // Verificar si hay más páginas
      const totalLoaded = offset + (accessLogsData?.length || 0);
      setHasMore(totalLoaded < (count || 0));

      // Obtener estadísticas (sin paginación)
      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const { data: statsData } = await supabase
        .from('access_logs')
        .select('success, created_at')
        .eq('user_id', user.id)
        .gte('created_at', firstDayOfMonth.toISOString())
        .eq('success', true);

      const totalAccesses = count || 0;
      const successfulAccessesThisMonth = statsData?.length || 0;

      // Actualizar estado
      if (isLoadMore) {
        setData((prevData) => ({
          accessLogs: [...(prevData?.accessLogs || []), ...(accessLogsData || [])],
          stats: {
            totalAccesses,
            successfulAccessesThisMonth
          }
        }));
        setPage(currentPage);
      } else {
        setData({
          accessLogs: accessLogsData || [],
          stats: {
            totalAccesses,
            successfulAccessesThisMonth
          }
        });
        setPage(0);
      }
    } catch (err: any) {
      console.error('❌ [ATTENDANCE] Error:', err);
      Alert.alert('Error', 'No se pudo cargar el historial de asistencias');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [user, page, hasMore, selectedType, selectedStatus, dateFilter]);

  useEffect(() => {
    setLoading(true);
    setPage(0);
    setHasMore(true);
    loadAccessLogs(false);
  }, [selectedType, selectedStatus, dateFilter]);

  useEffect(() => {
    if (page === 0) {
      loadAccessLogs(false);
    }
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    setPage(0);
    setHasMore(true);
    await loadAccessLogs(false);
  };

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      loadAccessLogs(true);
    }
  };

  const clearFilters = () => {
    setSelectedType(null);
    setSelectedStatus('all');
    setDateFilter('all');
  };

  const activeFiltersCount = () => {
    let count = 0;
    if (selectedType) count++;
    if (selectedStatus !== 'all') count++;
    if (dateFilter !== 'all') count++;
    return count;
  };

  const translateAccessType = (type: string): string => {
    const translations: Record<string, string> = {
      entry: 'Entrada',
      exit: 'Salida',
      denied: 'Denegado',
    };
    return translations[type?.toLowerCase()] || type;
  };

  const translateAccessMethod = (method: string): string => {
    const translations: Record<string, string> = {
      fingerprint: 'Huella Digital',
      card: 'Tarjeta',
      manual: 'Manual',
      qr: 'Código QR',
    };
    return translations[method?.toLowerCase()] || method;
  };

  const getAccessTypeColor = (success: boolean, accessType: string): string => {
    if (!success) return colorTokens.danger;
    if (accessType === 'entry') return colorTokens.success;
    if (accessType === 'exit') return colorTokens.info;
    return colorTokens.textSecondary;
  };

  const getAccessTypeIcon = (success: boolean, accessType: string): string => {
    if (!success) return 'close-circle';
    if (accessType === 'entry') return 'login';
    if (accessType === 'exit') return 'logout';
    return 'help-circle';
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colorTokens.brand} />
        <Text style={styles.loadingText}>Cargando asistencias...</Text>
      </View>
    );
  }

  const renderHeader = () => (
    <>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Mis Asistencias</Text>
        <Text style={styles.subtitle}>
          {data?.stats.totalAccesses || 0} acceso{data?.stats.totalAccesses !== 1 ? 's' : ''} total{data?.stats.totalAccesses !== 1 ? 'es' : ''}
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

          {/* Filtro de Tipo */}
          <Menu
            visible={typeMenuVisible}
            onDismiss={() => setTypeMenuVisible(false)}
            anchor={
              <Chip
                icon="swap-horizontal"
                selected={selectedType !== null}
                onPress={() => setTypeMenuVisible(true)}
                style={[styles.filterChip, selectedType && styles.filterChipActive]}
                textStyle={[styles.filterChipText, selectedType && styles.filterChipTextActive]}
              >
                {selectedType ? translateAccessType(selectedType) : 'Tipo'}
              </Chip>
            }
          >
            <Menu.Item onPress={() => { setSelectedType(null); setTypeMenuVisible(false); }} title="Todos" />
            <Menu.Item onPress={() => { setSelectedType('entry'); setTypeMenuVisible(false); }} title="Entrada" />
            <Menu.Item onPress={() => { setSelectedType('exit'); setTypeMenuVisible(false); }} title="Salida" />
          </Menu>

          {/* Filtro de Estado */}
          <Menu
            visible={statusMenuVisible}
            onDismiss={() => setStatusMenuVisible(false)}
            anchor={
              <Chip
                icon="check-circle"
                selected={selectedStatus !== 'all'}
                onPress={() => setStatusMenuVisible(true)}
                style={[styles.filterChip, selectedStatus !== 'all' && styles.filterChipActive]}
                textStyle={[styles.filterChipText, selectedStatus !== 'all' && styles.filterChipTextActive]}
              >
                {selectedStatus === 'all' ? 'Estado' :
                 selectedStatus === 'success' ? 'Exitosos' : 'Denegados'}
              </Chip>
            }
          >
            <Menu.Item onPress={() => { setSelectedStatus('all'); setStatusMenuVisible(false); }} title="Todos" />
            <Menu.Item onPress={() => { setSelectedStatus('success'); setStatusMenuVisible(false); }} title="Exitosos" />
            <Menu.Item onPress={() => { setSelectedStatus('denied'); setStatusMenuVisible(false); }} title="Denegados" />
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

      {/* Stats Card */}
      {data && (
        <View style={styles.statsContainer}>
          <Card style={styles.statCardFull}>
            <Card.Content style={styles.statCardContent}>
              <View style={styles.statHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.statLabel}>Asistencias este mes</Text>
                  <Text style={styles.statValue}>{data.stats.successfulAccessesThisMonth}</Text>
                </View>
                <IconButton
                  icon="calendar-month"
                  iconColor={colorTokens.brand}
                  size={32}
                  style={styles.statIcon}
                />
              </View>
            </Card.Content>
          </Card>
        </View>
      )}

      {/* Título de la sección */}
      <View style={styles.sectionTitleContainer}>
        <Text style={styles.sectionTitle}>Historial de Accesos</Text>
        {data && data.accessLogs.length > 0 && (
          <Text style={styles.sectionSubtitle}>
            Mostrando {data.accessLogs.length} de {data.stats.totalAccesses}
          </Text>
        )}
      </View>
    </>
  );

  const renderAccessLog = ({ item: log }: { item: AccessLog }) => (
    <Card style={styles.accessCard}>
      <Card.Content>
        {/* Header con tipo de acceso */}
        <View style={styles.accessHeader}>
          <View style={styles.accessHeaderLeft}>
            <IconButton
              icon={getAccessTypeIcon(log.success, log.access_type)}
              iconColor={getAccessTypeColor(log.success, log.access_type)}
              size={24}
              style={{ margin: 0 }}
            />
            <View>
              <Text
                style={[
                  styles.accessType,
                  { color: getAccessTypeColor(log.success, log.access_type) },
                ]}
              >
                {translateAccessType(log.access_type)}
              </Text>
              <Text style={styles.accessDate}>
                {formatTimestampDateOnly(log.created_at)}
              </Text>
            </View>
          </View>
          <Chip
            style={{
              backgroundColor: log.success
                ? `${colorTokens.success}15`
                : `${colorTokens.danger}15`,
              borderColor: log.success
                ? `${colorTokens.success}30`
                : `${colorTokens.danger}30`,
              borderWidth: 1,
            }}
            textStyle={{
              color: log.success ? colorTokens.success : colorTokens.danger,
              fontWeight: '600',
              fontSize: 10,
            }}
          >
            {log.success ? 'Exitoso' : 'Denegado'}
          </Chip>
        </View>

        <Divider style={styles.divider} />

        {/* Información del acceso */}
        <View style={styles.accessInfo}>
          <IconButton
            icon="clock-outline"
            iconColor={colorTokens.textSecondary}
            size={16}
            style={{ margin: 0 }}
          />
          <Text style={styles.accessInfoLabel}>Hora:</Text>
          <Text style={styles.accessInfoValue}>
            {formatTimestampTimeOnly(log.created_at)}
          </Text>
        </View>

        {/* Método */}
        {log.access_method && (
          <View style={styles.accessInfo}>
            <IconButton
              icon="fingerprint"
              iconColor={colorTokens.textSecondary}
              size={16}
              style={{ margin: 0 }}
            />
            <Text style={styles.accessInfoLabel}>Método:</Text>
            <Text style={styles.accessInfoValue}>
              {translateAccessMethod(log.access_method)}
            </Text>
          </View>
        )}

        {/* Razón de denegación si existe */}
        {!log.success && log.denial_reason && (
          <View
            style={[
              styles.denialReason,
              { backgroundColor: `${colorTokens.danger}10` },
            ]}
          >
            <IconButton
              icon="alert-circle"
              iconColor={colorTokens.danger}
              size={16}
              style={{ margin: 0 }}
            />
            <Text style={styles.denialReasonText}>{log.denial_reason}</Text>
          </View>
        )}
      </Card.Content>
    </Card>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <IconButton
        icon="calendar-remove"
        iconColor={colorTokens.textSecondary}
        size={48}
      />
      <Text style={styles.emptyText}>No se encontraron registros</Text>
      <Text style={styles.emptySubtext}>
        {activeFiltersCount() > 0
          ? 'Intenta ajustar los filtros'
          : 'Tus accesos aparecerán aquí'}
      </Text>
    </View>
  );

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View style={styles.loadingMoreContainer}>
        <ActivityIndicator size="small" color={colorTokens.brand} />
        <Text style={styles.loadingMoreText}>Cargando más...</Text>
      </View>
    );
  };

  return (
    <FlatList
      style={styles.container}
      data={data?.accessLogs || []}
      renderItem={renderAccessLog}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={renderHeader}
      ListEmptyComponent={renderEmpty}
      ListFooterComponent={renderFooter}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colorTokens.brand}
          colors={[colorTokens.brand]}
        />
      }
      onEndReached={loadMore}
      onEndReachedThreshold={0.5}
      contentContainerStyle={data?.accessLogs.length === 0 ? styles.emptyList : undefined}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTokens.black,
  },
  emptyList: {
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
  accessCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 12,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  accessHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  accessHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  accessType: {
    fontSize: 15,
    fontWeight: '700',
  },
  accessDate: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    fontWeight: '500',
    marginTop: 2,
  },
  divider: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 8,
  },
  accessInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 4,
  },
  accessInfoLabel: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    fontWeight: '500',
  },
  accessInfoValue: {
    fontSize: 12,
    color: colorTokens.textPrimary,
    fontWeight: '600',
  },
  denialReason: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    marginTop: 8,
    gap: 4,
  },
  denialReasonText: {
    fontSize: 11,
    color: colorTokens.danger,
    fontWeight: '500',
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '600',
    color: colorTokens.textSecondary,
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 13,
    color: colorTokens.textMuted,
    marginTop: 8,
    textAlign: 'center',
  },
});
