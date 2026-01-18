import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, RefreshControl, Dimensions, Image } from 'react-native';
import { Card, Text, IconButton, Chip } from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import Toast from 'react-native-toast-message';
import { useAuth } from '../contexts/AuthContext';
import { colorTokens, shadows } from '../config/theme';
import { supabase } from '../lib/supabase';
import SkeletonCard from '../components/SkeletonCard';
import { lightHaptic, successHaptic, errorHaptic } from '../utils/haptics';

const { width: screenWidth } = Dimensions.get('window');

interface DashboardStats {
  // Métricas del día
  todaySales: number;
  todayTransactions: number;
  todayMemberships: number;
  todayMembershipsAmount: number;
  todayExpenses: number;
  todayBalance: number;

  // Métricas del mes
  monthSales: number;
  monthMembershipsAmount: number;
  monthBalance: number;

  // Actividad del gimnasio
  todayVisits: number;
  activeMembershipsToday: number;
  expiringIn7Days: number;
  newMembershipsToday: number;

  // Estadísticas de usuarios
  totalUsers: number;
  averageAge: number;
  profileCompletionRate: number;
  verifiedUsers: number;
}

export default function AdminDashboard() {
  const { user, signOut } = useAuth();
  const [stats, setStats] = useState<DashboardStats>({
    todaySales: 0,
    todayTransactions: 0,
    todayMemberships: 0,
    todayMembershipsAmount: 0,
    todayExpenses: 0,
    todayBalance: 0,
    monthSales: 0,
    monthMembershipsAmount: 0,
    monthBalance: 0,
    todayVisits: 0,
    activeMembershipsToday: 0,
    expiringIn7Days: 0,
    newMembershipsToday: 0,
    totalUsers: 0,
    averageAge: 0,
    profileCompletionRate: 0,
    verifiedUsers: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<string>('');

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];
      const currentMonth = today.substring(0, 7); // YYYY-MM
      const sevenDaysFromNow = new Date();
      sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
      const sevenDaysDate = sevenDaysFromNow.toISOString().split('T')[0];

      console.log('📊 [DASHBOARD] Cargando datos:', today);

      // ========== MÉTRICAS DEL DÍA ==========

      // 1. Ventas del Día (POS - tabla sales)
      const { data: salesData } = await supabase
        .from('sales')
        .select(`
          id,
          total_amount,
          sale_payment_details (
            amount
          )
        `)
        .eq('sale_type', 'sale')
        .eq('status', 'completed')
        .gte('created_at', `${today}T00:00:00`)
        .lte('created_at', `${today}T23:59:59`);

      // Calcular total de ventas sumando los pagos
      let todaySales = 0;
      if (salesData) {
        salesData.forEach(sale => {
          sale.sale_payment_details?.forEach((payment: any) => {
            todaySales += parseFloat(payment.amount?.toString() || '0');
          });
        });
      }
      const todayTransactions = salesData?.length || 0;

      // 2. Membresías del Día (nuevas membresías)
      const { data: membershipsData, count: todayMemberships } = await supabase
        .from('user_memberships')
        .select('paid_amount', { count: 'exact' })
        .gte('created_at', `${today}T00:00:00`)
        .lte('created_at', `${today}T23:59:59`);

      const todayMembershipsAmount = membershipsData?.reduce((sum, m) => sum + (m.paid_amount || 0), 0) || 0;

      // 3. Balance del Día (Ingresos - Gastos)
      // TODO: Implementar gastos cuando esté disponible en la BD
      const todayExpenses = 0;
      const todayBalance = todaySales + todayMembershipsAmount - todayExpenses;

      // ========== MÉTRICAS DEL MES ==========

      // 4. Ventas del Mes (POS - tabla sales)
      const { data: monthSalesData } = await supabase
        .from('sales')
        .select(`
          id,
          total_amount,
          sale_payment_details (
            amount
          )
        `)
        .eq('sale_type', 'sale')
        .eq('status', 'completed')
        .gte('created_at', `${currentMonth}-01T00:00:00`)
        .lte('created_at', `${today}T23:59:59`);

      // Calcular total de ventas del mes
      let monthSales = 0;
      if (monthSalesData) {
        monthSalesData.forEach(sale => {
          sale.sale_payment_details?.forEach((payment: any) => {
            monthSales += parseFloat(payment.amount?.toString() || '0');
          });
        });
      }

      // 5. Membresías del Mes
      const { data: monthMembershipsData } = await supabase
        .from('user_memberships')
        .select('paid_amount')
        .gte('created_at', `${currentMonth}-01T00:00:00`)
        .lte('created_at', `${today}T23:59:59`);

      const monthMembershipsAmount = monthMembershipsData?.reduce((sum, m) => sum + (m.paid_amount || 0), 0) || 0;

      // 6. Balance del Mes
      const monthBalance = monthSales + monthMembershipsAmount;

      // ========== ACTIVIDAD DEL GIMNASIO ==========

      // 7. Visitas de Hoy (access_logs)
      const { count: todayVisits } = await supabase
        .from('access_logs')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', `${today}T00:00:00`)
        .lte('created_at', `${today}T23:59:59`)
        .eq('success', true);

      // 8. Membresías Activas (vigentes hoy)
      const { count: activeMembershipsToday } = await supabase
        .from('user_memberships')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active')
        .lte('start_date', today)
        .gte('end_date', today);

      // 9. Por Vencer (próximos 7 días)
      const { count: expiringIn7Days } = await supabase
        .from('user_memberships')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active')
        .gte('end_date', today)
        .lte('end_date', sevenDaysDate);

      // 10. Nuevas Membresías Hoy
      const newMembershipsToday = todayMemberships || 0;

      // ========== ESTADÍSTICAS DE USUARIOS ==========

      // 11. Total de Usuarios (solo clientes)
      const { data: allUsers, count: totalUsers } = await supabase
        .from('Users')
        .select('id, birthDate, profilePictureUrl, signatureUrl, contractPdfUrl, fingerprint, emailSent, whatsappSent', { count: 'exact' })
        .eq('rol', 'cliente');

      // 12. Edad Promedio
      let averageAge = 0;
      if (allUsers && allUsers.length > 0) {
        const usersWithBirthDate = allUsers.filter(user => user.birthDate);
        if (usersWithBirthDate.length > 0) {
          const ages = usersWithBirthDate.map(user => {
            const age = new Date().getFullYear() - new Date(user.birthDate).getFullYear();
            return age;
          });
          averageAge = Math.round(ages.reduce((sum, age) => sum + age, 0) / ages.length);
        }
      }

      // 13. Perfiles Completos (%) - CRITERIO CORRECTO DEL WEB
      let profileCompletionRate = 0;
      if (allUsers && allUsers.length > 0) {
        const completeProfiles = allUsers.filter(user =>
          user.profilePictureUrl &&
          user.signatureUrl &&
          user.contractPdfUrl &&
          user.fingerprint &&
          user.emailSent &&
          user.whatsappSent
        ).length;
        profileCompletionRate = Math.round((completeProfiles / allUsers.length) * 100);
      }

      // 14. Usuarios Verificados (con huella dactilar) - Usa campo fingerprint de Users
      const verifiedUsers = allUsers?.filter(user => user.fingerprint).length || 0;

      console.log('✅ [DASHBOARD] Datos cargados:', {
        todaySales,
        todayTransactions,
        todayMemberships: newMembershipsToday,
        todayMembershipsAmount,
        todayBalance,
        monthSales,
        monthMembershipsAmount,
        monthBalance,
        todayVisits,
        activeMembershipsToday,
        expiringIn7Days,
        totalUsers,
        averageAge,
        profileCompletionRate,
        verifiedUsers,
      });

      setStats({
        todaySales,
        todayTransactions,
        todayMemberships: newMembershipsToday,
        todayMembershipsAmount,
        todayExpenses,
        todayBalance,
        monthSales,
        monthMembershipsAmount,
        monthBalance,
        todayVisits: todayVisits || 0,
        activeMembershipsToday: activeMembershipsToday || 0,
        expiringIn7Days: expiringIn7Days || 0,
        newMembershipsToday,
        totalUsers: totalUsers || 0,
        averageAge,
        profileCompletionRate,
        verifiedUsers,
      });

      // Actualizar timestamp
      const now = new Date();
      const hours = now.getHours().toString().padStart(2, '0');
      const minutes = now.getMinutes().toString().padStart(2, '0');
      setLastUpdate(`${hours}:${minutes}`);
    } catch (error: any) {
      console.error('❌ [DASHBOARD] Error:', error);
      errorHaptic();
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'No se pudieron cargar las estadísticas',
      });
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    lightHaptic();
    setRefreshing(true);
    await loadDashboardData();
    successHaptic();
    setRefreshing(false);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  if (loading) {
    return (
      <ScrollView style={styles.container}>
        <View style={{ paddingTop: 40 }}>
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
      {/* Info Banner */}
      <View style={styles.infoBanner}>
        <View style={styles.dateContainer}>
          <MaterialCommunityIcons name="calendar-today" size={16} color={colorTokens.brand} />
          <Text style={styles.dateText}>
            {new Date().toLocaleDateString('es-MX', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric'
            })}
          </Text>
        </View>
        {lastUpdate && (
          <View style={styles.updateContainer}>
            <View style={styles.liveDot} />
            <Text style={styles.updateText}>Actualizado {lastUpdate}</Text>
          </View>
        )}
      </View>

      {/* SECCIÓN 1: MÉTRICAS DEL DÍA */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Métricas del Día</Text>

        {/* Primera fila - Ventas y Membresías */}
        <View style={styles.row}>
          <View style={styles.halfCard}>
            <MetricCard
              title="Ventas del Día"
              value={formatCurrency(stats.todaySales)}
              subtitle={`${stats.todayTransactions} transacciones`}
              icon="cash"
              color={colorTokens.brand}
              isCurrency={true}
            />
          </View>
          <View style={styles.halfCard}>
            <MetricCard
              title="Membresías del Día"
              value={stats.todayMemberships.toString()}
              subtitle={formatCurrency(stats.todayMembershipsAmount)}
              icon="account-group"
              color={colorTokens.success}
            />
          </View>
        </View>

        {/* Segunda fila - Balance */}
        <View style={styles.fullCard}>
          <MetricCard
            title="Balance del Día"
            value={formatCurrency(stats.todayBalance)}
            subtitle={`Gastos: ${formatCurrency(stats.todayExpenses)}`}
            icon="receipt"
            color={stats.todayBalance >= 0 ? colorTokens.success : colorTokens.danger}
            isCurrency={true}
          />
        </View>
      </View>

      {/* SECCIÓN 2: MÉTRICAS DEL MES */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Métricas del Mes</Text>

        {/* Primera fila */}
        <View style={styles.row}>
          <View style={styles.halfCard}>
            <MetricCard
              title="Ventas del Mes"
              value={formatCurrency(stats.monthSales)}
              subtitle="POS y productos"
              icon="cart"
              color={colorTokens.info}
              isCurrency={true}
            />
          </View>
          <View style={styles.halfCard}>
            <MetricCard
              title="Membresías del Mes"
              value={formatCurrency(stats.monthMembershipsAmount)}
              subtitle="Ingresos por membresías"
              icon="card-account-details"
              color="#8B5CF6"
              isCurrency={true}
            />
          </View>
        </View>

        {/* Segunda fila */}
        <View style={styles.fullCard}>
          <MetricCard
            title="Balance del Mes"
            value={formatCurrency(stats.monthBalance)}
            subtitle={`Total: ${formatCurrency(stats.monthSales + stats.monthMembershipsAmount)}`}
            icon="trending-up"
            color={stats.monthBalance >= 0 ? colorTokens.success : colorTokens.danger}
            isCurrency={true}
          />
        </View>
      </View>

      {/* SECCIÓN 3: ACTIVIDAD DEL GIMNASIO */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Actividad del Gimnasio</Text>

        {/* Primera fila */}
        <View style={styles.row}>
          <View style={styles.halfCard}>
            <MetricCard
              title="Visitas de Hoy"
              value={stats.todayVisits.toString()}
              subtitle="Entradas al gimnasio"
              icon="run"
              color={colorTokens.info}
            />
          </View>
          <View style={styles.halfCard}>
            <MetricCard
              title="Membresías Activas"
              value={stats.activeMembershipsToday.toString()}
              subtitle="Vigentes hoy"
              icon="account-check"
              color={colorTokens.success}
            />
          </View>
        </View>

        {/* Segunda fila */}
        <View style={styles.row}>
          <View style={styles.halfCard}>
            <MetricCard
              title="Por Vencer"
              value={stats.expiringIn7Days.toString()}
              subtitle="Próximos 7 días"
              icon="alert-circle"
              color={colorTokens.warning}
            />
          </View>
          <View style={styles.halfCard}>
            <MetricCard
              title="Nuevas Membresías Hoy"
              value={stats.newMembershipsToday.toString()}
              subtitle="Registradas hoy"
              icon="account-plus"
              color={colorTokens.brand}
            />
          </View>
        </View>
      </View>

      {/* SECCIÓN 4: ESTADÍSTICAS DE USUARIOS */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Estadísticas de Usuarios</Text>

        {/* Primera fila */}
        <View style={styles.row}>
          <View style={styles.halfCard}>
            <MetricCard
              title="Total Usuarios"
              value={stats.totalUsers.toString()}
              subtitle="Solo clientes"
              icon="account-group"
              color={colorTokens.success}
            />
          </View>
          <View style={styles.halfCard}>
            <MetricCard
              title="Edad Promedio"
              value={`${stats.averageAge}`}
              subtitle="Años estimados"
              icon="cake-variant"
              color={colorTokens.info}
            />
          </View>
        </View>

        {/* Segunda fila */}
        <View style={styles.row}>
          <View style={styles.halfCard}>
            <MetricCard
              title="Perfiles Completos"
              value={`${stats.profileCompletionRate}%`}
              subtitle="Con todo listo"
              icon="check-circle"
              color={colorTokens.brand}
            />
          </View>
          <View style={styles.halfCard}>
            <MetricCard
              title="Verificados"
              value={stats.verifiedUsers.toString()}
              subtitle="Con huella dactilar"
              icon="fingerprint"
              color={colorTokens.warning}
            />
          </View>
        </View>
      </View>

      <View style={{ height: 80 }} />
    </ScrollView>
  );
}

// Componente MetricCard
interface MetricCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: string;
  color: string;
  isCurrency?: boolean; // Nuevo prop para identificar valores de moneda
}

function MetricCard({ title, value, subtitle, icon, color, isCurrency = false }: MetricCardProps) {
  return (
    <Card style={[styles.metricCard, shadows.medium]}>
      <Card.Content style={styles.metricContent}>
        <View style={[styles.metricIconContainer, { backgroundColor: `${color}15` }]}>
          <IconButton icon={icon} size={28} iconColor={color} style={{ margin: 0 }} />
        </View>
        <Text style={styles.metricTitle}>{title}</Text>
        <Text
          style={[
            styles.metricValue,
            { color },
            isCurrency && styles.metricValueCurrency
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {value}
        </Text>
        <Text style={styles.metricSubtitle}>{subtitle}</Text>
      </Card.Content>
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colorTokens.black,
  },
  infoBanner: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    padding: 16,
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  dateText: {
    fontSize: 14,
    color: colorTokens.textPrimary,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  updateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colorTokens.success,
  },
  updateText: {
    fontSize: 12,
    color: colorTokens.success,
    fontWeight: '600',
  },
  section: {
    paddingHorizontal: 16,
    paddingTop: 24,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginBottom: 16,
    letterSpacing: 0.3,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  halfCard: {
    width: (screenWidth - 44) / 2, // (screenWidth - (padding 16*2 + gap 12)) / 2
  },
  fullCard: {
    width: screenWidth - 32, // screenWidth - (padding 16*2)
    marginBottom: 12,
  },
  metricCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  metricContent: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
    minHeight: 160,
    justifyContent: 'center',
  },
  metricIconContainer: {
    borderRadius: 16,
    marginBottom: 12,
    padding: 10,
  },
  metricTitle: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    textAlign: 'center',
    marginBottom: 8,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  metricValue: {
    fontSize: 32,
    fontWeight: '800',
    marginBottom: 4,
    letterSpacing: -0.5,
  },
  metricValueCurrency: {
    fontSize: 22, // Más pequeño para valores de moneda
    letterSpacing: -0.3,
  },
  metricSubtitle: {
    fontSize: 10,
    color: colorTokens.textMuted,
    textAlign: 'center',
    lineHeight: 14,
  },
});
