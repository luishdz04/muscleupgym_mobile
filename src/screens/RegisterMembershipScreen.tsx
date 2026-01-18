// src/screens/RegisterMembershipScreen.tsx - Registrar Membresía Mobile v2.0 COMPLETO
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  Text,
  TextInput as PaperInput,
  Button,
  Card,
  Chip,
  RadioButton,
  Divider,
  ActivityIndicator,
  Switch,
  IconButton,
  Avatar,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import Toast from 'react-native-toast-message';
import { colorTokens } from '../config/theme';
import { supabase } from '../lib/supabase';
import { lightHaptic, successHaptic, errorHaptic } from '../utils/haptics';

// ==================== INTERFACES ====================

interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  profilePictureUrl?: string;
}

interface MembershipPlan {
  id: string;
  name: string;
  description: string;
  is_active: boolean;
  inscription_price: number;
  // Precios por período
  weekly_price: number;
  monthly_price: number;
  quarterly_price: number;
  semester_price: number;
  annual_price: number;
  // Duraciones por período
  weekly_duration: number;
  monthly_duration: number;
  quarterly_duration: number;
  semester_duration: number;
  annual_duration: number;
}

interface ActiveMembership {
  id: string;
  end_date: string;
  status: string;
  plan_id: string;
}

interface PaymentDetail {
  method: string;
  amount: number;
  commission_rate: number;
  commission_amount: number;
  sequence: number;
}

interface PaymentMethod {
  value: string;
  label: string;
  icon: string;
  hasCommission: boolean;
}

// ==================== CONSTANTES ====================

const PAYMENT_METHODS: PaymentMethod[] = [
  { value: 'efectivo', label: 'Efectivo', icon: 'cash', hasCommission: false },
  { value: 'debito', label: 'Débito', icon: 'credit-card', hasCommission: true },
  { value: 'credito', label: 'Crédito', icon: 'credit-card-outline', hasCommission: true },
  { value: 'transferencia', label: 'Transferencia', icon: 'bank-transfer', hasCommission: false },
  { value: 'monedero', label: 'Monedero', icon: 'wallet', hasCommission: false },
];

const COMMISSION_RATE = 0.035; // 3.5% para débito/crédito

// ==================== COMPONENTE PRINCIPAL ====================

export default function RegisterMembershipScreen({ navigation }: any) {
  // ========== Estados ==========
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(1); // 1: Usuario, 2: Plan, 3: Pago

  // Datos
  const [users, setUsers] = useState<User[]>([]);
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  // Selección
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<MembershipPlan | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<'weekly' | 'monthly' | 'quarterly' | 'semester' | 'annual'>('monthly');
  const [startDate, setStartDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  // Información de renovación
  const [isRenewal, setIsRenewal] = useState(false);
  const [skipInscription, setSkipInscription] = useState(false);
  const [latestEndDate, setLatestEndDate] = useState<string | null>(null);
  const [membershipHistory, setMembershipHistory] = useState<any[]>([]);

  // Monedero
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [loadingWallet, setLoadingWallet] = useState(false);

  // Pago
  const [isMixedPayment, setIsMixedPayment] = useState(false);
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetail[]>([]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('efectivo');

  // ========== Cargar datos iniciales ==========
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // Cargar usuarios clientes
      const { data: usersData, error: usersError } = await supabase
        .from('Users')
        .select('id, firstName, lastName, email, profilePictureUrl')
        .eq('rol', 'cliente')
        .order('firstName', { ascending: true });

      if (usersError) throw usersError;
      setUsers(usersData || []);

      // Cargar planes activos
      const { data: plansData, error: plansError } = await supabase
        .from('membership_plans')
        .select('*')
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (plansError) throw plansError;
      setPlans(plansData || []);

    } catch (error: any) {
      console.error('❌ [LOAD] Error:', error);
      errorHaptic();
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'No se pudieron cargar los datos',
      });
    } finally {
      setLoading(false);
    }
  };

  // ========== Cargar historial de membresías ==========
  const loadUserHistory = useCallback(async (userId: string) => {
    try {
      console.log('📋 [HISTORY] Cargando historial de:', userId);

      // Cargar historial de membresías
      const { data: memberships, error } = await supabase
        .from('user_memberships')
        .select('id, created_at, status, plan_id, start_date, end_date')
        .eq('userid', userId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      const membershipList = memberships || [];
      setMembershipHistory(membershipList);

      // Filtrar membresías activas (que no han vencido)
      const today = new Date().toISOString().split('T')[0];
      const activeMemberships = membershipList.filter((m: any) => {
        if (m.status !== 'active' || !m.end_date) return false;
        return m.end_date >= today;
      });

      const hasActiveMemberships = activeMemberships.length > 0;
      const hasPreviousMemberships = membershipList.length > 0;

      // Obtener fecha de fin más reciente
      let latestEnd = null;
      if (hasActiveMemberships) {
        latestEnd = activeMemberships[0].end_date;
      }

      // Configurar renovación automática
      setIsRenewal(hasPreviousMemberships);
      setSkipInscription(hasActiveMemberships || hasPreviousMemberships);
      setLatestEndDate(latestEnd);

      // Notificar al usuario
      if (hasActiveMemberships) {
        Toast.show({
          type: 'info',
          text1: '🔄 Cliente con membresía activa',
          text2: `Vence: ${latestEnd}`,
          visibilityTime: 4000,
        });
      } else if (hasPreviousMemberships) {
        Toast.show({
          type: 'info',
          text1: '📋 Cliente existente',
          text2: `${membershipList.length} membresía(s) previa(s)`,
          visibilityTime: 3000,
        });
      }

      console.log('✅ [HISTORY] Historial cargado:', {
        total: membershipList.length,
        activas: activeMemberships.length,
        isRenewal: hasPreviousMemberships,
        skipInscription: hasActiveMemberships || hasPreviousMemberships,
        latestEndDate: latestEnd
      });

    } catch (error: any) {
      console.error('❌ [HISTORY] Error:', error);
      // No mostrar error al usuario, continuar sin historial
    }
  }, []);

  // ========== Cargar saldo de monedero ==========
  const loadWalletBalance = useCallback(async (userId: string) => {
    setLoadingWallet(true);
    try {
      console.log('💰 [WALLET] Cargando saldo de:', userId);

      const { data, error } = await supabase
        .from('customer_wallets')
        .select('balance')
        .eq('customer_id', userId)
        .eq('is_active', true)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      const balance = data?.balance || 0;
      setWalletBalance(balance);

      console.log('✅ [WALLET] Saldo cargado:', balance);

      if (balance > 0) {
        Toast.show({
          type: 'success',
          text1: '💰 Monedero disponible',
          text2: `Saldo: ${formatPrice(balance)}`,
          visibilityTime: 3000,
        });
      }

    } catch (error: any) {
      console.error('❌ [WALLET] Error:', error);
      setWalletBalance(0);
    } finally {
      setLoadingWallet(false);
    }
  }, []);

  // ========== Helpers de cálculo ==========

  const getPlanPrice = useCallback((plan: MembershipPlan, period: string): number => {
    switch (period) {
      case 'weekly': return plan.weekly_price || 0;
      case 'monthly': return plan.monthly_price || 0;
      case 'quarterly': return plan.quarterly_price || 0;
      case 'semester': return plan.semester_price || 0;
      case 'annual': return plan.annual_price || 0;
      default: return 0;
    }
  }, []);

  const getPlanDuration = useCallback((plan: MembershipPlan, period: string): number => {
    switch (period) {
      case 'weekly': return plan.weekly_duration || 7;
      case 'monthly': return plan.monthly_duration || 30;
      case 'quarterly': return plan.quarterly_duration || 90;
      case 'semester': return plan.semester_duration || 180;
      case 'annual': return plan.annual_duration || 365;
      default: return 30;
    }
  }, []);

  const getPeriodLabel = useCallback((period: string): string => {
    switch (period) {
      case 'weekly': return 'Semanal';
      case 'monthly': return 'Mensual';
      case 'quarterly': return 'Trimestral';
      case 'semester': return 'Semestral';
      case 'annual': return 'Anual';
      default: return period;
    }
  }, []);

  const calculateCommission = useCallback((method: string, amount: number) => {
    if (method === 'debito' || method === 'credito') {
      return {
        rate: COMMISSION_RATE,
        amount: Math.round(amount * COMMISSION_RATE * 100) / 100
      };
    }
    return { rate: 0, amount: 0 };
  }, []);

  // ========== Helper para formatear fechas (como en web) ==========
  const formatDateForDisplay = useCallback((date: Date): string => {
    return date.toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC'
    });
  }, []);

  // ========== Cálculo de fecha de inicio ==========
  const calculateStartDate = useCallback(() => {
    if (isRenewal && latestEndDate) {
      // Lógica según web project (dateUtils.ts):
      // - Si la membresía aún está vigente (hoy < endDate): nueva inicia EN la fecha de fin
      // - Si la membresía ya expiró (hoy >= endDate): nueva inicia hoy
      const today = new Date().toISOString().split('T')[0];
      if (today < latestEndDate) {
        // Membresía aún vigente - inicia EN la fecha de fin
        // Usar Date.UTC para evitar problemas de timezone
        const [year, month, day] = latestEndDate.split('-').map(Number);
        return new Date(Date.UTC(year, month - 1, day));
      } else {
        // Membresía expirada - inicia hoy
        const [year, month, day] = today.split('-').map(Number);
        return new Date(Date.UTC(year, month - 1, day));
      }
    }
    // Primera membresía: fecha seleccionada
    return startDate;
  }, [isRenewal, latestEndDate, startDate]);

  // ========== Cálculo de fecha de fin ==========
  const calculateEndDate = useCallback(() => {
    if (!selectedPlan) return null;
    const start = calculateStartDate();
    const startDateStr = start.toISOString().split('T')[0];

    // Helper: Suma días usando UTC (como en web)
    const addDaysToDate = (dateStr: string, days: number): Date => {
      const [year, month, day] = dateStr.split('-').map(Number);
      const date = new Date(Date.UTC(year, month - 1, day));
      date.setUTCDate(date.getUTCDate() + days);
      return date;
    };

    // Helper: Suma meses usando UTC, maneja fin de mes correctamente
    const addMonthsToDate = (dateStr: string, months: number): Date => {
      const [year, month, day] = dateStr.split('-').map(Number);
      const date = new Date(Date.UTC(year, month - 1, day));
      const originalDay = day;
      date.setUTCMonth(date.getUTCMonth() + months);
      // Si el día cambió (ej: 31 ene + 1 mes = 3 mar), ajustar al último día del mes
      if (date.getUTCDate() !== originalDay) {
        date.setUTCDate(0); // Último día del mes anterior
      }
      return date;
    };

    // Helper: Suma años usando UTC
    const addYearsToDate = (dateStr: string, years: number): Date => {
      const [year, month, day] = dateStr.split('-').map(Number);
      const date = new Date(Date.UTC(year, month - 1, day));
      date.setUTCFullYear(date.getUTCFullYear() + years);
      return date;
    };

    switch (selectedPeriod) {
      case 'monthly':
        return addMonthsToDate(startDateStr, 1);
      case 'quarterly':
        return addMonthsToDate(startDateStr, 3);
      case 'semester':
        return addMonthsToDate(startDateStr, 6);
      case 'annual':
        return addYearsToDate(startDateStr, 1);
      case 'weekly':
      default:
        // Para weekly y periodos basados en días
        const duration = getPlanDuration(selectedPlan, selectedPeriod);
        return addDaysToDate(startDateStr, duration);
    }
  }, [selectedPlan, selectedPeriod, calculateStartDate, getPlanDuration]);

  // ========== Cálculo de montos ==========
  const planPrice = useMemo(() => {
    if (!selectedPlan) return 0;
    return getPlanPrice(selectedPlan, selectedPeriod);
  }, [selectedPlan, selectedPeriod, getPlanPrice]);

  const inscriptionAmount = useMemo(() => {
    if (!selectedPlan || skipInscription) return 0;
    return selectedPlan.inscription_price || 0;
  }, [selectedPlan, skipInscription]);

  const subtotal = useMemo(() => {
    return planPrice + inscriptionAmount;
  }, [planPrice, inscriptionAmount]);

  const totalCommission = useMemo(() => {
    return paymentDetails.reduce((sum, detail) => sum + (detail.commission_amount || 0), 0);
  }, [paymentDetails]);

  const totalAmount = useMemo(() => {
    return subtotal + totalCommission;
  }, [subtotal, totalCommission]);

  // ========== Recalcular detalles de pago mixto ==========
  const recalculateMixedPayments = useCallback((details: PaymentDetail[]) => {
    if (details.length === 0) return [];

    let remainingNet = subtotal;
    const recalculated = details.map((detail, index) => {
      const updated = { ...detail, sequence: index + 1 };

      if (index === 0) {
        // Primer método: usa el monto ingresado por el usuario
        const commission = calculateCommission(updated.method, updated.amount || 0);
        updated.commission_rate = commission.rate;
        updated.commission_amount = commission.amount;
      } else {
        // Métodos subsecuentes: calcula automáticamente
        const commissionRate = updated.method === 'debito' || updated.method === 'credito'
          ? COMMISSION_RATE
          : 0;

        let grossAmount = remainingNet;
        if (commissionRate > 0 && remainingNet > 0.01) {
          grossAmount = remainingNet / (1 - commissionRate);
        }

        grossAmount = Math.round(grossAmount * 100) / 100;
        updated.amount = grossAmount;

        const commission = calculateCommission(updated.method, updated.amount);
        updated.commission_rate = commission.rate;
        updated.commission_amount = commission.amount;
      }

      // Actualizar remanente
      const netContribution = Math.max(0, (updated.amount || 0) - (updated.commission_amount || 0));
      remainingNet = Math.max(0, remainingNet - netContribution);

      return updated;
    });

    return recalculated;
  }, [subtotal, calculateCommission]);

  // ========== Manejar selección de usuario ==========
  const handleSelectUser = useCallback(async (user: User) => {
    lightHaptic();
    setSelectedUser(user);

    // Cargar historial y monedero
    await Promise.all([
      loadUserHistory(user.id),
      loadWalletBalance(user.id)
    ]);
  }, [loadUserHistory, loadWalletBalance]);

  // ========== Manejar selección de plan ==========
  const handleSelectPlan = useCallback((plan: MembershipPlan) => {
    lightHaptic();
    setSelectedPlan(plan);

    // Inicializar pago único con el precio del plan
    const price = getPlanPrice(plan, selectedPeriod);
    const commission = calculateCommission('efectivo', price);

    setPaymentDetails([{
      method: 'efectivo',
      amount: price,
      commission_rate: commission.rate,
      commission_amount: commission.amount,
      sequence: 1
    }]);
  }, [selectedPeriod, getPlanPrice, calculateCommission]);

  // ========== Manejar cambio de período ==========
  const handleChangePeriod = useCallback((period: any) => {
    lightHaptic();
    setSelectedPeriod(period);

    // Actualizar monto del primer pago
    if (selectedPlan && paymentDetails.length > 0) {
      const price = getPlanPrice(selectedPlan, period);
      const updatedDetails = [...paymentDetails];
      updatedDetails[0].amount = price;

      if (isMixedPayment) {
        setPaymentDetails(recalculateMixedPayments(updatedDetails));
      } else {
        const commission = calculateCommission(updatedDetails[0].method, price);
        updatedDetails[0].commission_rate = commission.rate;
        updatedDetails[0].commission_amount = commission.amount;
        setPaymentDetails(updatedDetails);
      }
    }
  }, [selectedPlan, paymentDetails, isMixedPayment, getPlanPrice, calculateCommission, recalculateMixedPayments]);

  // ========== Manejar cambio de método de pago único ==========
  const handleChangePaymentMethod = useCallback((method: string) => {
    lightHaptic();
    setSelectedPaymentMethod(method);

    if (!isMixedPayment && paymentDetails.length > 0) {
      const updatedDetails = [...paymentDetails];
      updatedDetails[0].method = method;

      const commission = calculateCommission(method, updatedDetails[0].amount);
      updatedDetails[0].commission_rate = commission.rate;
      updatedDetails[0].commission_amount = commission.amount;

      setPaymentDetails(updatedDetails);
    }
  }, [isMixedPayment, paymentDetails, calculateCommission]);

  // ========== Agregar método en pago mixto ==========
  const handleAddPaymentMethod = useCallback(() => {
    lightHaptic();

    const newDetail: PaymentDetail = {
      method: 'efectivo',
      amount: 0,
      commission_rate: 0,
      commission_amount: 0,
      sequence: paymentDetails.length + 1
    };

    const updatedDetails = [...paymentDetails, newDetail];
    setPaymentDetails(recalculateMixedPayments(updatedDetails));
  }, [paymentDetails, recalculateMixedPayments]);

  // ========== Remover método en pago mixto ==========
  const handleRemovePaymentMethod = useCallback((index: number) => {
    lightHaptic();

    if (paymentDetails.length <= 1) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Debe haber al menos un método de pago',
      });
      return;
    }

    const updatedDetails = paymentDetails.filter((_, i) => i !== index);
    setPaymentDetails(recalculateMixedPayments(updatedDetails));
  }, [paymentDetails, recalculateMixedPayments]);

  // ========== Cambiar método en pago mixto ==========
  const handleChangeMethodInMixed = useCallback((index: number, method: string) => {
    lightHaptic();

    const updatedDetails = [...paymentDetails];
    updatedDetails[index].method = method;

    setPaymentDetails(recalculateMixedPayments(updatedDetails));
  }, [paymentDetails, recalculateMixedPayments]);

  // ========== Cambiar monto del primer método ==========
  const handleChangeFirstAmount = useCallback((amount: string) => {
    const numAmount = parseFloat(amount || '0');

    const updatedDetails = [...paymentDetails];
    updatedDetails[0].amount = numAmount;

    setPaymentDetails(recalculateMixedPayments(updatedDetails));
  }, [paymentDetails, recalculateMixedPayments]);

  // ========== Toggle pago mixto ==========
  const handleToggleMixedPayment = useCallback(() => {
    lightHaptic();
    setIsMixedPayment(!isMixedPayment);

    // Reiniciar a pago único
    if (isMixedPayment && selectedPlan) {
      const price = getPlanPrice(selectedPlan, selectedPeriod);
      const commission = calculateCommission(selectedPaymentMethod, price);

      setPaymentDetails([{
        method: selectedPaymentMethod,
        amount: price,
        commission_rate: commission.rate,
        commission_amount: commission.amount,
        sequence: 1
      }]);
    }
  }, [isMixedPayment, selectedPlan, selectedPeriod, selectedPaymentMethod, getPlanPrice, calculateCommission]);

  // ========== Validar antes de guardar ==========
  const validateForm = useCallback((): boolean => {
    // 1. Validar usuario
    if (!selectedUser) {
      errorHaptic();
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Selecciona un cliente',
      });
      return false;
    }

    // 2. Validar plan
    if (!selectedPlan) {
      errorHaptic();
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Selecciona un plan',
      });
      return false;
    }

    // 3. Validar métodos de pago
    if (paymentDetails.length === 0) {
      errorHaptic();
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Agrega al menos un método de pago',
      });
      return false;
    }

    // 4. Validar montos
    for (let i = 0; i < paymentDetails.length; i++) {
      const detail = paymentDetails[i];

      if (!detail.method) {
        errorHaptic();
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: `Método de pago #${i + 1} no seleccionado`,
        });
        return false;
      }

      if (detail.amount <= 0) {
        errorHaptic();
        Toast.show({
          type: 'error',
          text1: 'Error',
          text2: `Método de pago #${i + 1} debe tener monto mayor a cero`,
        });
        return false;
      }

      // 5. Validar saldo de monedero
      if (detail.method === 'monedero' && detail.amount > walletBalance) {
        errorHaptic();
        Toast.show({
          type: 'error',
          text1: 'Saldo insuficiente',
          text2: `Disponible: ${formatPrice(walletBalance)}, Intenta usar: ${formatPrice(detail.amount)}`,
        });
        return false;
      }
    }

    return true;
  }, [selectedUser, selectedPlan, paymentDetails, walletBalance]);

  // ========== GUARDAR MEMBRESÍA ==========
  const handleSaveMembership = async () => {
    if (!validateForm()) return;

    setSaving(true);
    lightHaptic();

    try {
      const endDate = calculateEndDate();
      const finalStartDate = calculateStartDate();

      if (!endDate) throw new Error('Error calculando fecha de fin');

      const planDuration = getPlanDuration(selectedPlan!, selectedPeriod);

      console.log('💾 [SAVE] Iniciando guardado de membresía...');
      console.log('📊 [SAVE] Datos:', {
        userId: selectedUser!.id,
        planId: selectedPlan!.id,
        period: selectedPeriod,
        startDate: finalStartDate.toISOString().split('T')[0],
        endDate: endDate.toISOString().split('T')[0],
        isRenewal,
        skipInscription,
        subtotal,
        totalCommission,
        totalAmount,
        paymentDetails
      });

      // 1. CREAR MEMBRESÍA
      const { data: newMembership, error: membershipError } = await supabase
        .from('user_memberships')
        .insert({
          userid: selectedUser!.id,
          plan_id: selectedPlan!.id,
          status: 'active',
          start_date: finalStartDate.toISOString().split('T')[0],
          end_date: endDate.toISOString().split('T')[0],
          payment_type: selectedPeriod,
          total_visits: planDuration,
          remaining_visits: planDuration,
          total_amount: totalAmount,
          paid_amount: totalAmount,
          pending_amount: 0,
          inscription_amount: inscriptionAmount,
          skip_inscription: skipInscription,
          is_renewal: isRenewal,
        })
        .select('id')
        .single();

      if (membershipError) throw membershipError;

      console.log('✅ [SAVE] Membresía creada:', newMembership.id);

      // 2. PROCESAR PAGOS CON MONEDERO (si aplica)
      const walletPayments = paymentDetails.filter(pd => pd.method === 'monedero' && pd.amount > 0);

      if (walletPayments.length > 0) {
        console.log('💰 [WALLET] Procesando pagos con monedero...');

        for (const walletPayment of walletPayments) {
          try {
            // Llamar a función RPC para usar monedero
            const { error: walletError } = await supabase.rpc('use_wallet_payment', {
              p_customer_id: selectedUser!.id,
              p_amount: walletPayment.amount,
              p_reference_type: 'membership',
              p_reference_id: newMembership.id,
              p_description: `Pago de membresía ${newMembership.id}`,
            });

            if (walletError) throw walletError;

            console.log(`✅ [WALLET] Monedero usado: $${walletPayment.amount}`);
          } catch (error: any) {
            console.error('❌ [WALLET] Error:', error);

            // Rollback: eliminar membresía
            await supabase.from('user_memberships').delete().eq('id', newMembership.id);

            throw new Error(`Error usando monedero: ${error.message}`);
          }
        }
      }

      // 3. REGISTRAR DETALLES DE PAGO
      const paymentDetailsToInsert = paymentDetails.map((detail, index) => ({
        membership_id: newMembership.id,
        payment_method: detail.method,
        amount: Math.round(detail.amount * 100) / 100,
        commission_rate: detail.commission_rate,
        commission_amount: Math.round(detail.commission_amount * 100) / 100,
        sequence_order: index + 1,
      }));

      const { error: detailsError } = await supabase
        .from('membership_payment_details')
        .insert(paymentDetailsToInsert);

      if (detailsError) {
        console.warn('⚠️ [PAYMENT] Error guardando detalles:', detailsError);
      } else {
        console.log('✅ [PAYMENT] Detalles de pago guardados');
      }

      // 4. EXPIRAR MEMBRESÍAS ANTERIORES (si es renovación)
      if (isRenewal) {
        console.log('🔄 [RENEWAL] Expirando membresías anteriores...');

        const today = new Date().toISOString().split('T')[0];
        const { error: expirationError } = await supabase
          .from('user_memberships')
          .update({
            status: 'expired',
            notes: `Expirada por renovación el ${today}`
          })
          .eq('userid', selectedUser!.id)
          .eq('status', 'active')
          .neq('id', newMembership.id);

        if (expirationError) {
          console.warn('⚠️ [RENEWAL] Error expirando membresías:', expirationError);
        } else {
          console.log('✅ [RENEWAL] Membresías anteriores expiradas');
        }
      }

      // ========== ÉXITO ==========
      successHaptic();
      Toast.show({
        type: 'success',
        text1: '✅ Membresía registrada',
        text2: `${selectedUser!.firstName} ${selectedUser!.lastName}`,
        visibilityTime: 4000,
      });

      console.log('🎉 [SAVE] Membresía guardada exitosamente');

      // Limpiar y volver
      setSelectedUser(null);
      setSelectedPlan(null);
      setPaymentDetails([]);
      setStep(1);
      setIsRenewal(false);
      setSkipInscription(false);
      setLatestEndDate(null);
      setMembershipHistory([]);
      setWalletBalance(0);

      navigation.goBack();

    } catch (error: any) {
      console.error('❌ [SAVE] Error:', error);
      errorHaptic();
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message || 'No se pudo registrar la membresía',
      });
    } finally {
      setSaving(false);
    }
  };

  // ========== Helpers de formato ==========
  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: 0,
    }).format(price);
  };

  const filteredUsers = users.filter(user =>
    `${user.firstName} ${user.lastName} ${user.email}`
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  );

  // ========== RENDERIZADO ==========

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colorTokens.brand} />
        <Text style={styles.loadingText}>Cargando datos...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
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
        <Text style={styles.headerTitle}>Registrar Membresía</Text>
      </View>

      {/* Stepper */}
      <View style={styles.stepperContainer}>
        {[1, 2, 3].map((s) => (
          <View key={s} style={styles.stepperItem}>
            <View style={[
              styles.stepperCircle,
              step >= s && styles.stepperCircleActive
            ]}>
              <Text style={[
                styles.stepperNumber,
                step >= s && styles.stepperNumberActive
              ]}>{s}</Text>
            </View>
            {s < 3 && <View style={[
              styles.stepperLine,
              step > s && styles.stepperLineActive
            ]} />}
          </View>
        ))}
      </View>

      <ScrollView style={styles.scrollView}>
        {/* PASO 1: Seleccionar Usuario */}
        {step === 1 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>1. Seleccionar Cliente</Text>

            <PaperInput
              label="Buscar cliente"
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

            {selectedUser && (
              <Card style={styles.selectedCard}>
                <Card.Content style={styles.selectedCardContent}>
                  <MaterialCommunityIcons name="account-check" size={24} color={colorTokens.success} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.selectedText}>
                      {selectedUser.firstName} {selectedUser.lastName}
                    </Text>
                    {isRenewal && (
                      <Chip
                        icon="refresh"
                        style={{ backgroundColor: `${colorTokens.info}20`, marginTop: 4, alignSelf: 'flex-start' }}
                        textStyle={{ color: colorTokens.info, fontSize: 11 }}
                      >
                        Renovación
                      </Chip>
                    )}
                    {walletBalance > 0 && (
                      <Chip
                        icon="wallet"
                        style={{ backgroundColor: `${colorTokens.success}20`, marginTop: 4, alignSelf: 'flex-start' }}
                        textStyle={{ color: colorTokens.success, fontSize: 11 }}
                      >
                        Monedero: {formatPrice(walletBalance)}
                      </Chip>
                    )}
                  </View>
                  <TouchableOpacity onPress={() => {
                    setSelectedUser(null);
                    setIsRenewal(false);
                    setSkipInscription(false);
                    setLatestEndDate(null);
                    setMembershipHistory([]);
                    setWalletBalance(0);
                  }}>
                    <MaterialCommunityIcons name="close" size={20} color={colorTokens.danger} />
                  </TouchableOpacity>
                </Card.Content>
              </Card>
            )}

            {!selectedUser && filteredUsers.map((user) => {
              const initials = `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase();
              return (
                <TouchableOpacity
                  key={user.id}
                  onPress={() => handleSelectUser(user)}
                >
                  <Card style={styles.userCard}>
                    <Card.Content style={styles.userCardContent}>
                      {user.profilePictureUrl ? (
                        <Avatar.Image
                          size={40}
                          source={{ uri: user.profilePictureUrl }}
                          style={{ backgroundColor: colorTokens.brand }}
                        />
                      ) : (
                        <Avatar.Text
                          size={40}
                          label={initials}
                          style={{ backgroundColor: colorTokens.brand }}
                          color={colorTokens.black}
                          labelStyle={{ fontSize: 16, fontWeight: 'bold' }}
                        />
                      )}
                      <View style={styles.userInfo}>
                        <Text style={styles.userName}>{user.firstName} {user.lastName}</Text>
                        <Text style={styles.userEmail}>{user.email}</Text>
                      </View>
                    </Card.Content>
                  </Card>
                </TouchableOpacity>
              );
            })}

            <Button
              mode="contained"
              disabled={!selectedUser}
              onPress={() => setStep(2)}
              style={styles.nextButton}
              buttonColor={colorTokens.brand}
            >
              Siguiente
            </Button>
          </View>
        )}

        {/* PASO 2: Seleccionar Plan */}
        {step === 2 && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>2. Seleccionar Plan y Período</Text>

            {/* Switch de exentar inscripción */}
            <View style={styles.switchContainer}>
              <Text style={styles.switchLabel}>Exentar inscripción</Text>
              <Switch
                value={skipInscription}
                onValueChange={(val) => {
                  lightHaptic();
                  setSkipInscription(val);
                }}
                color={colorTokens.brand}
              />
            </View>

            {/* Selector de Plan */}
            {plans.map((plan) => (
              <TouchableOpacity
                key={plan.id}
                onPress={() => handleSelectPlan(plan)}
              >
                <Card style={[
                  styles.planCard,
                  selectedPlan?.id === plan.id && styles.planCardSelected
                ]}>
                  <Card.Content>
                    <View style={styles.planHeader}>
                      <Text style={styles.planName}>{plan.name}</Text>
                      {selectedPlan?.id === plan.id && (
                        <MaterialCommunityIcons name="check-circle" size={24} color={colorTokens.success} />
                      )}
                    </View>
                    <Text style={styles.planDescription}>{plan.description || 'Sin descripción'}</Text>
                  </Card.Content>
                </Card>
              </TouchableOpacity>
            ))}

            {/* Selector de Período */}
            {selectedPlan && (
              <View style={styles.periodSelectorContainer}>
                <Text style={styles.sectionTitle}>Seleccionar Período</Text>
                <View style={styles.periodGrid}>
                  {[
                    { key: 'weekly', label: 'Semanal' },
                    { key: 'monthly', label: 'Mensual' },
                    { key: 'quarterly', label: 'Trimestral' },
                    { key: 'semester', label: 'Semestral' },
                    { key: 'annual', label: 'Anual' },
                  ].map((period) => {
                    const price = getPlanPrice(selectedPlan, period.key);
                    const duration = getPlanDuration(selectedPlan, period.key);
                    const isAvailable = price > 0;
                    const isSelected = selectedPeriod === period.key;

                    if (!isAvailable) return null;

                    return (
                      <TouchableOpacity
                        key={period.key}
                        onPress={() => handleChangePeriod(period.key)}
                        style={[
                          styles.periodChip,
                          isSelected && styles.periodChipSelected,
                        ]}
                      >
                        <Text style={[
                          styles.periodLabel,
                          isSelected && styles.periodLabelSelected
                        ]}>
                          {period.label}
                        </Text>
                        <Text style={[
                          styles.periodPrice,
                          isSelected && styles.periodPriceSelected
                        ]}>
                          {formatPrice(price)}
                        </Text>
                        <Text style={[
                          styles.periodDuration,
                          isSelected && styles.periodDurationSelected
                        ]}>
                          {duration} días
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Info de fechas */}
                <View style={styles.dateInfoContainer}>
                  <View style={styles.dateInfoRow}>
                    <MaterialCommunityIcons name="calendar-start" size={20} color={colorTokens.brand} />
                    <Text style={styles.dateInfoLabel}>Inicio:</Text>
                    <Text style={styles.dateInfoValue}>
                      {formatDateForDisplay(calculateStartDate())}
                    </Text>
                  </View>
                  <View style={styles.dateInfoRow}>
                    <MaterialCommunityIcons name="calendar-end" size={20} color={colorTokens.brand} />
                    <Text style={styles.dateInfoLabel}>Fin:</Text>
                    <Text style={styles.dateInfoValue}>
                      {calculateEndDate() && formatDateForDisplay(calculateEndDate()!)}
                    </Text>
                  </View>
                  <View style={styles.dateInfoRow}>
                    <MaterialCommunityIcons name="clock-outline" size={20} color={colorTokens.textSecondary} />
                    <Text style={styles.dateInfoLabel}>Duración:</Text>
                    <Text style={styles.dateInfoValue}>
                      {getPlanDuration(selectedPlan, selectedPeriod)} días
                    </Text>
                  </View>
                </View>
              </View>
            )}

            <View style={styles.buttonRow}>
              <Button
                mode="outlined"
                onPress={() => setStep(1)}
                style={styles.backButtonStep}
                textColor={colorTokens.textSecondary}
              >
                Atrás
              </Button>
              <Button
                mode="contained"
                disabled={!selectedPlan}
                onPress={() => setStep(3)}
                style={styles.nextButton}
                buttonColor={colorTokens.brand}
              >
                Siguiente
              </Button>
            </View>
          </View>
        )}

        {/* PASO 3: Pago */}
        {step === 3 && selectedPlan && (
          <View style={styles.stepContainer}>
            <Text style={styles.stepTitle}>3. Información de Pago</Text>

            {/* Resumen de montos */}
            <Card style={styles.summaryCard}>
              <Card.Content>
                <Text style={styles.summaryTitle}>Resumen</Text>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Plan ({getPeriodLabel(selectedPeriod)}):</Text>
                  <Text style={styles.summaryValue}>{formatPrice(planPrice)}</Text>
                </View>
                {!skipInscription && inscriptionAmount > 0 && (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Inscripción:</Text>
                    <Text style={styles.summaryValue}>{formatPrice(inscriptionAmount)}</Text>
                  </View>
                )}
                <Divider style={styles.divider} />
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Subtotal:</Text>
                  <Text style={[styles.summaryValue, { fontWeight: '700' }]}>{formatPrice(subtotal)}</Text>
                </View>
                {totalCommission > 0 && (
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>Comisión:</Text>
                    <Text style={[styles.summaryValue, { color: colorTokens.warning }]}>
                      {formatPrice(totalCommission)}
                    </Text>
                  </View>
                )}
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { fontSize: 16, fontWeight: '700' }]}>Total:</Text>
                  <Text style={[styles.summaryValue, { fontSize: 18, fontWeight: '800', color: colorTokens.brand }]}>
                    {formatPrice(totalAmount)}
                  </Text>
                </View>
              </Card.Content>
            </Card>

            {/* Switch de Pago Mixto */}
            <View style={styles.switchContainer}>
              <View>
                <Text style={styles.switchLabel}>Pago Mixto</Text>
                <Text style={styles.switchDescription}>Combinar múltiples métodos de pago</Text>
              </View>
              <Switch
                value={isMixedPayment}
                onValueChange={handleToggleMixedPayment}
                color={colorTokens.brand}
              />
            </View>

            {/* PAGO ÚNICO */}
            {!isMixedPayment && (
              <View style={styles.paymentMethodsContainer}>
                <Text style={styles.sectionTitle}>Método de Pago</Text>
                {PAYMENT_METHODS.map((method) => (
                  <TouchableOpacity
                    key={method.value}
                    onPress={() => handleChangePaymentMethod(method.value)}
                    style={[
                      styles.paymentMethodCard,
                      selectedPaymentMethod === method.value && styles.paymentMethodCardSelected
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={method.icon as any}
                      size={28}
                      color={selectedPaymentMethod === method.value ? colorTokens.brand : colorTokens.textSecondary}
                    />
                    <Text style={[
                      styles.paymentMethodLabel,
                      selectedPaymentMethod === method.value && styles.paymentMethodLabelSelected
                    ]}>
                      {method.label}
                    </Text>
                    {method.hasCommission && (
                      <Chip
                        style={{ backgroundColor: `${colorTokens.warning}20` }}
                        textStyle={{ color: colorTokens.warning, fontSize: 10 }}
                      >
                        3.5%
                      </Chip>
                    )}
                    {method.value === 'monedero' && walletBalance > 0 && (
                      <Chip
                        style={{ backgroundColor: `${colorTokens.success}20` }}
                        textStyle={{ color: colorTokens.success, fontSize: 10 }}
                      >
                        ${walletBalance}
                      </Chip>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* PAGO MIXTO */}
            {isMixedPayment && (
              <View style={styles.mixedPaymentContainer}>
                <Text style={styles.sectionTitle}>Métodos de Pago</Text>

                {paymentDetails.map((detail, index) => (
                  <Card key={index} style={styles.paymentDetailCard}>
                    <Card.Content>
                      <View style={styles.paymentDetailHeader}>
                        <Text style={styles.paymentDetailTitle}>Método #{index + 1}</Text>
                        {paymentDetails.length > 1 && (
                          <IconButton
                            icon="close"
                            size={20}
                            iconColor={colorTokens.danger}
                            onPress={() => handleRemovePaymentMethod(index)}
                          />
                        )}
                      </View>

                      {/* Selector de método */}
                      <View style={styles.methodSelectorGrid}>
                        {PAYMENT_METHODS.map((method) => (
                          <TouchableOpacity
                            key={method.value}
                            onPress={() => handleChangeMethodInMixed(index, method.value)}
                            style={[
                              styles.methodChip,
                              detail.method === method.value && styles.methodChipSelected
                            ]}
                          >
                            <MaterialCommunityIcons
                              name={method.icon as any}
                              size={20}
                              color={detail.method === method.value ? colorTokens.brand : colorTokens.textSecondary}
                            />
                            <Text style={[
                              styles.methodChipLabel,
                              detail.method === method.value && styles.methodChipLabelSelected
                            ]}>
                              {method.label}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      {/* Input de monto (solo para el primero) */}
                      {index === 0 && (
                        <PaperInput
                          label="Monto"
                          value={detail.amount.toString()}
                          onChangeText={handleChangeFirstAmount}
                          keyboardType="numeric"
                          mode="outlined"
                          style={styles.input}
                          outlineColor={colorTokens.border}
                          activeOutlineColor={colorTokens.brand}
                          textColor={colorTokens.textPrimary}
                          theme={{ colors: { onSurfaceVariant: colorTokens.textSecondary } }}
                          left={<PaperInput.Icon icon="currency-usd" />}
                        />
                      )}

                      {/* Info calculada automáticamente */}
                      {index > 0 && (
                        <View style={styles.autoCalculatedInfo}>
                          <MaterialCommunityIcons name="calculator" size={16} color={colorTokens.info} />
                          <Text style={styles.autoCalculatedText}>
                            Monto calculado: {formatPrice(detail.amount)}
                          </Text>
                        </View>
                      )}

                      {/* Comisión */}
                      {detail.commission_amount > 0 && (
                        <View style={styles.commissionInfo}>
                          <MaterialCommunityIcons name="information" size={16} color={colorTokens.warning} />
                          <Text style={styles.commissionText}>
                            Comisión: {formatPrice(detail.commission_amount)} ({(detail.commission_rate * 100).toFixed(1)}%)
                          </Text>
                        </View>
                      )}

                      {/* Info de monedero */}
                      {detail.method === 'monedero' && (
                        <View style={[
                          styles.walletInfo,
                          { backgroundColor: walletBalance >= detail.amount ? `${colorTokens.success}15` : `${colorTokens.danger}15` }
                        ]}>
                          <MaterialCommunityIcons
                            name="wallet"
                            size={16}
                            color={walletBalance >= detail.amount ? colorTokens.success : colorTokens.danger}
                          />
                          <Text style={[
                            styles.walletInfoText,
                            { color: walletBalance >= detail.amount ? colorTokens.success : colorTokens.danger }
                          ]}>
                            Saldo disponible: {formatPrice(walletBalance)}
                          </Text>
                        </View>
                      )}
                    </Card.Content>
                  </Card>
                ))}

                {/* Botón agregar método */}
                <Button
                  mode="outlined"
                  onPress={handleAddPaymentMethod}
                  style={styles.addMethodButton}
                  icon="plus"
                  textColor={colorTokens.brand}
                >
                  Agregar método de pago
                </Button>
              </View>
            )}

            <View style={styles.buttonRow}>
              <Button
                mode="outlined"
                onPress={() => setStep(2)}
                style={styles.backButtonStep}
                textColor={colorTokens.textSecondary}
              >
                Atrás
              </Button>
              <Button
                mode="contained"
                onPress={handleSaveMembership}
                loading={saving}
                disabled={saving}
                style={styles.saveButton}
                buttonColor={colorTokens.success}
                icon="check"
              >
                Guardar
              </Button>
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ==================== ESTILOS ====================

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
    fontSize: 14,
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
  stepperContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  stepperItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepperCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colorTokens.surfaceLevel1,
    borderWidth: 2,
    borderColor: colorTokens.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepperCircleActive: {
    backgroundColor: colorTokens.brand,
    borderColor: colorTokens.brand,
  },
  stepperNumber: {
    color: colorTokens.textSecondary,
    fontSize: 16,
    fontWeight: '700',
  },
  stepperNumberActive: {
    color: colorTokens.black,
  },
  stepperLine: {
    width: 60,
    height: 2,
    backgroundColor: colorTokens.border,
    marginHorizontal: 8,
  },
  stepperLineActive: {
    backgroundColor: colorTokens.brand,
  },
  scrollView: {
    flex: 1,
  },
  stepContainer: {
    padding: 16,
  },
  stepTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colorTokens.brand,
    marginBottom: 16,
  },
  searchInput: {
    marginBottom: 16,
    backgroundColor: colorTokens.surfaceLevel1,
  },
  selectedCard: {
    backgroundColor: `${colorTokens.success}20`,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: colorTokens.success,
  },
  selectedCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  selectedText: {
    color: colorTokens.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  userCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    marginBottom: 12,
  },
  userCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    color: colorTokens.textPrimary,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  userEmail: {
    color: colorTokens.textSecondary,
    fontSize: 14,
  },
  planCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  planCardSelected: {
    borderColor: colorTokens.brand,
    backgroundColor: `${colorTokens.brand}10`,
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  planName: {
    fontSize: 18,
    fontWeight: '700',
    color: colorTokens.textPrimary,
  },
  planDescription: {
    color: colorTokens.textSecondary,
    fontSize: 14,
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colorTokens.surfaceLevel1,
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  switchLabel: {
    color: colorTokens.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  switchDescription: {
    color: colorTokens.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  periodSelectorContainer: {
    marginTop: 24,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginBottom: 12,
  },
  periodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  periodChip: {
    backgroundColor: colorTokens.surfaceLevel1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colorTokens.border,
    minWidth: '47%',
    alignItems: 'center',
  },
  periodChipSelected: {
    backgroundColor: `${colorTokens.brand}15`,
    borderColor: colorTokens.brand,
  },
  periodLabel: {
    color: colorTokens.textPrimary,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  periodLabelSelected: {
    color: colorTokens.brand,
  },
  periodPrice: {
    color: colorTokens.textSecondary,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 2,
  },
  periodPriceSelected: {
    color: colorTokens.brand,
  },
  periodDuration: {
    color: colorTokens.textSecondary,
    fontSize: 12,
  },
  periodDurationSelected: {
    color: colorTokens.textPrimary,
  },
  dateInfoContainer: {
    backgroundColor: colorTokens.surfaceLevel1,
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    borderWidth: 1,
    borderColor: colorTokens.border,
  },
  dateInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  dateInfoLabel: {
    color: colorTokens.textSecondary,
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
  dateInfoValue: {
    color: colorTokens.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  summaryCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colorTokens.brand,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colorTokens.brand,
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  summaryLabel: {
    color: colorTokens.textSecondary,
    fontSize: 14,
  },
  summaryValue: {
    color: colorTokens.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  divider: {
    marginVertical: 8,
    backgroundColor: colorTokens.border,
  },
  paymentMethodsContainer: {
    marginTop: 16,
  },
  paymentMethodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colorTokens.surfaceLevel1,
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 12,
  },
  paymentMethodCardSelected: {
    borderColor: colorTokens.brand,
    backgroundColor: `${colorTokens.brand}10`,
  },
  paymentMethodLabel: {
    flex: 1,
    color: colorTokens.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  paymentMethodLabelSelected: {
    color: colorTokens.brand,
  },
  mixedPaymentContainer: {
    marginTop: 16,
  },
  paymentDetailCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    marginBottom: 12,
  },
  paymentDetailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  paymentDetailTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colorTokens.brand,
  },
  methodSelectorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  methodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colorTokens.surfaceLevel1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colorTokens.border,
    gap: 6,
  },
  methodChipSelected: {
    borderColor: colorTokens.brand,
    backgroundColor: `${colorTokens.brand}15`,
  },
  methodChipLabel: {
    color: colorTokens.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  methodChipLabelSelected: {
    color: colorTokens.brand,
  },
  input: {
    marginBottom: 12,
    backgroundColor: colorTokens.surfaceLevel1,
  },
  autoCalculatedInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${colorTokens.info}15`,
    padding: 8,
    borderRadius: 8,
    marginBottom: 8,
    gap: 6,
  },
  autoCalculatedText: {
    color: colorTokens.info,
    fontSize: 13,
    fontWeight: '600',
  },
  commissionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${colorTokens.warning}15`,
    padding: 8,
    borderRadius: 8,
    marginBottom: 8,
    gap: 6,
  },
  commissionText: {
    color: colorTokens.warning,
    fontSize: 12,
  },
  walletInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
    gap: 6,
  },
  walletInfoText: {
    fontSize: 12,
    fontWeight: '600',
  },
  addMethodButton: {
    marginTop: 8,
    borderColor: colorTokens.brand,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  backButtonStep: {
    flex: 1,
  },
  nextButton: {
    flex: 1,
  },
  saveButton: {
    flex: 1,
  },
});
