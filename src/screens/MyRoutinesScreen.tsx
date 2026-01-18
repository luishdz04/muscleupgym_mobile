import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  TouchableOpacity,
  Modal,
  Image,
  Linking,
} from 'react-native';
import { Card, Text, Chip, ActivityIndicator, IconButton, Divider, Button, ProgressBar } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { AnimatedCircularProgress } from 'react-native-circular-progress';
import { colorTokens } from '../config/theme';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatDateForDisplay, getTodayInMexico } from '../utils/dateUtils';
import MembershipRequired from '../components/MembershipRequired';

interface UserRoutine {
  id: string;
  user_id: string;
  routine_id: string;
  assigned_by: string;
  assigned_date: string;
  start_date: string;
  end_date: string | null;
  status: string;
  notes: string;
  workout_routines: {
    id: string;
    name: string;
    description: string;
    difficulty_level: string;
    estimated_duration: number;
    muscle_group_focus: string;
  };
  assigned_by_user: {
    firstName: string;
    lastName: string;
  };
  routine_exercises?: RoutineExercise[];
}

interface RoutineExercise {
  id: string;
  order_index: number;
  sets: number;
  reps: string;
  rest_seconds: number;
  notes: string;
  exercises: {
    id: string;
    name: string;
    type: string;
    type_label: string | null;
    level: string;
    level_label: string | null;
    material: string | null;
    material_label: string | null;
    primary_muscles: string[] | null;
    secondary_muscles: string[] | null;
    initial_position: string | null;
    execution_eccentric: string | null;
    execution_isometric: string | null;
    execution_concentric: string | null;
    common_errors: string[] | null;
    contraindications: string[] | null;
    video_url: string | null;
    image_url: string | null;
  };
}

export default function MyRoutinesScreen() {
  const { user } = useAuth();
  const [routines, setRoutines] = useState<UserRoutine[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRoutine, setSelectedRoutine] = useState<UserRoutine | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<RoutineExercise | null>(null);
  const [exerciseModalVisible, setExerciseModalVisible] = useState(false);
  const [hasActiveMembership, setHasActiveMembership] = useState<boolean | null>(null);

  const loadMyRoutines = useCallback(async () => {
    if (!user) return;

    try {
      console.log('💪 [MY ROUTINES] Cargando rutinas asignadas a:', user.id);

      // Verificar membresía activa
      console.log('🔍 [MY ROUTINES] Verificando membresía activa...');
      const today = getTodayInMexico();
      console.log('📅 [MY ROUTINES] Fecha de hoy (México):', today);

      const { data: membershipData, error: membershipError } = await supabase
        .from('user_memberships')
        .select('id, status, end_date, start_date')
        .eq('userid', user.id)
        .eq('status', 'active')
        .order('end_date', { ascending: false })
        .limit(1);

      // Si hay un error real (no "sin resultados")
      if (membershipError && membershipError.code !== 'PGRST116') {
        console.error('❌ [MY ROUTINES] Error verificando membresía:', membershipError);
        setHasActiveMembership(false);
        setLoading(false);
        return;
      }

      // Si no hay membresías o el array está vacío
      if (!membershipData || membershipData.length === 0) {
        console.log('⚠️ [MY ROUTINES] Sin membresía activa');
        setHasActiveMembership(false);
        setLoading(false);
        return;
      }

      // Obtener la primera membresía (la más reciente por el order)
      const membership = membershipData[0];

      // Verificar que la membresía esté vigente (entre start_date y end_date)
      const isAfterStart = membership.start_date <= today;
      const isBeforeEnd = membership.end_date >= today;
      const hasActive = isAfterStart && isBeforeEnd;

      setHasActiveMembership(hasActive);
      console.log(hasActive
        ? `✅ [MY ROUTINES] Membresía activa (${membership.start_date} - ${membership.end_date})`
        : `⚠️ [MY ROUTINES] Membresía fuera de vigencia (${membership.start_date} - ${membership.end_date})`
      );

      if (!hasActive) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('user_routines')
        .select(`
          *,
          workout_routines (
            id,
            name,
            description,
            difficulty_level,
            estimated_duration,
            muscle_group_focus
          ),
          assigned_by_user:assigned_by (
            firstName,
            lastName
          )
        `)
        .eq('user_id', user.id)
        .order('assigned_date', { ascending: false });

      if (error) throw error;

      console.log(`✅ [MY ROUTINES] ${data?.length || 0} rutinas asignadas`);
      setRoutines(data || []);
    } catch (err: any) {
      console.error('❌ [MY ROUTINES] Error:', err);
      Alert.alert('Error', 'No se pudieron cargar tus rutinas');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadMyRoutines();
  }, [loadMyRoutines]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadMyRoutines();
    setRefreshing(false);
  };

  const loadRoutineDetail = async (routine: UserRoutine) => {
    setLoadingDetail(true);
    setSelectedRoutine(routine);
    setModalVisible(true);

    try {
      console.log('🔍 [MY ROUTINES] Cargando detalle de rutina:', routine.routine_id);

      const { data, error } = await supabase
        .from('routine_exercises')
        .select(`
          id,
          order_index,
          sets,
          reps,
          rest_seconds,
          notes,
          exercises (
            id,
            name,
            type,
            type_label,
            level,
            level_label,
            material,
            material_label,
            primary_muscles,
            secondary_muscles,
            initial_position,
            execution_eccentric,
            execution_isometric,
            execution_concentric,
            common_errors,
            contraindications,
            video_url,
            image_url
          )
        `)
        .eq('routine_id', routine.routine_id)
        .order('order_index', { ascending: true });

      if (error) throw error;

      console.log(`✅ [MY ROUTINES] ${data?.length || 0} ejercicios cargados`);
      setSelectedRoutine({ ...routine, routine_exercises: data || [] });
    } catch (err: any) {
      console.error('❌ [MY ROUTINES] Error detalle:', err);
      Alert.alert('Error', 'No se pudo cargar el detalle de la rutina');
    } finally {
      setLoadingDetail(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active':
      case 'activa':
        return colorTokens.success;
      case 'completed':
      case 'completada':
        return colorTokens.info;
      case 'paused':
      case 'pausada':
        return colorTokens.warning;
      case 'cancelled':
      case 'cancelada':
        return colorTokens.danger;
      default:
        return colorTokens.textSecondary;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'active':
        return 'Activa';
      case 'completed':
        return 'Completada';
      case 'paused':
        return 'Pausada';
      case 'cancelled':
        return 'Cancelada';
      default:
        return status;
    }
  };

  const getDifficultyColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'principiante':
      case 'beginner':
        return colorTokens.success;
      case 'intermedio':
      case 'intermediate':
        return colorTokens.warning;
      case 'avanzado':
      case 'advanced':
        return colorTokens.danger;
      default:
        return colorTokens.info;
    }
  };

  const getDifficultyIcon = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'principiante':
      case 'beginner':
        return 'star-outline';
      case 'intermedio':
      case 'intermediate':
        return 'star-half-full';
      case 'avanzado':
      case 'advanced':
        return 'star';
      default:
        return 'star-outline';
    }
  };

  const handleOpenExerciseDetail = (exercise: RoutineExercise) => {
    setSelectedExercise(exercise);
    setExerciseModalVisible(true);
  };

  const calculateProgress = (startDate: string, endDate: string | null) => {
    if (!endDate) return 0;

    // Normalizar fechas a medianoche para cálculo preciso
    const start = new Date(startDate);
    start.setHours(0, 0, 0, 0);

    const end = new Date(endDate);
    end.setHours(0, 0, 0, 0);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Calcular días totales y transcurridos
    const totalDays = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    const daysElapsed = Math.round((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

    // Si aún no ha comenzado, retornar 0
    if (daysElapsed < 0) return 0;

    // Si ya pasó la fecha de fin, retornar 100
    if (daysElapsed > totalDays) return 100;

    // Calcular porcentaje
    return Math.round((daysElapsed / totalDays) * 100);
  };

  // Helper functions for exercise detail modal
  const getTypeColor = (type: string) => {
    switch (type?.toLowerCase()) {
      case 'fuerza':
      case 'strength':
        return colorTokens.danger;
      case 'cardio':
        return colorTokens.info;
      case 'flexibilidad':
      case 'flexibility':
        return colorTokens.warning;
      case 'equilibrio':
      case 'balance':
        return colorTokens.success;
      default:
        return colorTokens.brand;
    }
  };

  const getLevelColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'principiante':
      case 'beginner':
        return colorTokens.success;
      case 'intermedio':
      case 'intermediate':
        return colorTokens.warning;
      case 'avanzado':
      case 'advanced':
        return colorTokens.danger;
      default:
        return colorTokens.info;
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colorTokens.brand} />
        <Text style={styles.loadingText}>Cargando tus rutinas...</Text>
      </View>
    );
  }

  // Verificar membresía activa
  if (hasActiveMembership === false) {
    return (
      <MembershipRequired
        title="Membresía Requerida"
        description="Para acceder a tus rutinas personalizadas necesitas tener una membresía activa. Activa tu plan y entrena con rutinas diseñadas especialmente para ti."
        icon="account-star"
      />
    );
  }

  const activeRoutines = routines.filter(r => r.status?.toLowerCase() === 'active');

  return (
    <>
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
        {/* Header */}
        <LinearGradient
          colors={[colorTokens.surfaceLevel2, colorTokens.black]}
          style={styles.header}
        >
          <IconButton icon="account-star" iconColor={colorTokens.brand} size={40} style={{ margin: 0 }} />
          <Text style={styles.title}>Mis Rutinas</Text>
          <Text style={styles.subtitle}>
            Rutinas personalizadas asignadas por el gimnasio
          </Text>
        </LinearGradient>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <IconButton icon="fire" iconColor={colorTokens.success} size={24} style={{ margin: 0 }} />
            <Text style={styles.statValue}>{activeRoutines.length}</Text>
            <Text style={styles.statLabel}>Activas</Text>
          </View>
          <View style={styles.statBox}>
            <IconButton icon="dumbbell" iconColor={colorTokens.brand} size={24} style={{ margin: 0 }} />
            <Text style={styles.statValue}>{routines.length}</Text>
            <Text style={styles.statLabel}>Total</Text>
          </View>
        </View>

        {/* Routines List */}
        <View style={styles.routinesList}>
          {routines.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Card.Content style={styles.emptyContent}>
                <IconButton icon="clipboard-text-outline" iconColor={colorTokens.textMuted} size={64} />
                <Text style={styles.emptyTitle}>Sin rutinas asignadas</Text>
                <Text style={styles.emptyText}>
                  Aún no tienes rutinas personalizadas.{'\n'}
                  Consulta con el personal del gimnasio.
                </Text>
              </Card.Content>
            </Card>
          ) : (
            routines.map((routine) => {
              const progress = calculateProgress(routine.start_date, routine.end_date);
              const statusColor = getStatusColor(routine.status);

              return (
                <TouchableOpacity
                  key={routine.id}
                  onPress={() => loadRoutineDetail(routine)}
                  activeOpacity={0.7}
                >
                  <Card style={styles.routineCard}>
                    <LinearGradient
                      colors={[`${statusColor}20`, colorTokens.surfaceLevel2]}
                      style={styles.routineGradient}
                    >
                      <Card.Content>
                        {/* Status Badge */}
                        <View style={styles.statusBadge}>
                          <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                          <Text style={[styles.statusText, { color: statusColor }]}>
                            {getStatusLabel(routine.status)}
                          </Text>
                        </View>

                        {/* Header */}
                        <View style={styles.routineHeader}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.routineName}>{routine.workout_routines.name}</Text>
                            {routine.workout_routines.description && (
                              <Text style={styles.routineDescription} numberOfLines={2}>
                                {routine.workout_routines.description}
                              </Text>
                            )}
                          </View>
                          <IconButton
                            icon="chevron-right"
                            iconColor={colorTokens.brand}
                            size={24}
                            style={{ margin: 0 }}
                          />
                        </View>

                        {/* Progress Bar */}
                        {routine.end_date && routine.status?.toLowerCase() === 'active' && (
                          <View style={styles.progressSection}>
                            <View style={styles.progressHeader}>
                              <Text style={styles.progressLabel}>Progreso</Text>
                              <Text style={styles.progressPercentage}>{Math.round(progress)}%</Text>
                            </View>
                            <ProgressBar
                              progress={progress / 100}
                              color={statusColor}
                              style={styles.progressBar}
                            />
                          </View>
                        )}

                        {/* Details */}
                        <View style={styles.routineDetails}>
                          {routine.workout_routines.difficulty_level && (
                            <Chip
                              icon={getDifficultyIcon(routine.workout_routines.difficulty_level)}
                              style={[styles.chip, { backgroundColor: `${getDifficultyColor(routine.workout_routines.difficulty_level)}20` }]}
                              textStyle={{ color: getDifficultyColor(routine.workout_routines.difficulty_level), fontSize: 11, fontWeight: '600' }}
                            >
                              {routine.workout_routines.difficulty_level}
                            </Chip>
                          )}
                          {routine.workout_routines.estimated_duration && (
                            <Chip
                              icon="clock-outline"
                              style={[styles.chip, { backgroundColor: `${colorTokens.info}20` }]}
                              textStyle={{ color: colorTokens.info, fontSize: 11, fontWeight: '600' }}
                            >
                              {routine.workout_routines.estimated_duration} min
                            </Chip>
                          )}
                        </View>

                        {/* Footer Info */}
                        <Divider style={styles.divider} />
                        <View style={styles.routineFooter}>
                          <View style={styles.footerItem}>
                            <IconButton icon="account" iconColor={colorTokens.brand} size={16} style={{ margin: 0 }} />
                            <Text style={styles.footerText}>
                              {routine.assigned_by_user?.firstName} {routine.assigned_by_user?.lastName}
                            </Text>
                          </View>
                          <View style={styles.footerItem}>
                            <IconButton icon="calendar" iconColor={colorTokens.info} size={16} style={{ margin: 0 }} />
                            <Text style={styles.footerText}>
                              {formatDateForDisplay(routine.start_date)}
                            </Text>
                          </View>
                        </View>
                      </Card.Content>
                    </LinearGradient>
                  </Card>
                </TouchableOpacity>
              );
            })
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Routine Detail Modal - Same as RoutinesLibraryScreen */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <LinearGradient
            colors={[colorTokens.surfaceLevel2, colorTokens.black]}
            style={styles.modalHeader}
          >
            <View style={styles.modalHeaderContent}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{selectedRoutine?.workout_routines.name}</Text>
                {selectedRoutine?.workout_routines.description && (
                  <Text style={styles.modalSubtitle}>{selectedRoutine.workout_routines.description}</Text>
                )}
                {selectedRoutine?.notes && (
                  <View style={styles.modalNotes}>
                    <IconButton icon="note-text" iconColor={colorTokens.warning} size={16} style={{ margin: 0 }} />
                    <Text style={styles.modalNotesText}>{selectedRoutine.notes}</Text>
                  </View>
                )}
              </View>
              <IconButton
                icon="close"
                iconColor={colorTokens.white}
                size={24}
                style={{ margin: 0 }}
                onPress={() => setModalVisible(false)}
              />
            </View>

            {/* Status */}
            {selectedRoutine && (
              <View style={[styles.modalStatusBadge, { backgroundColor: `${getStatusColor(selectedRoutine.status)}20` }]}>
                <View style={[styles.statusDot, { backgroundColor: getStatusColor(selectedRoutine.status) }]} />
                <Text style={[styles.modalStatusText, { color: getStatusColor(selectedRoutine.status) }]}>
                  {getStatusLabel(selectedRoutine.status)}
                </Text>
              </View>
            )}
          </LinearGradient>

          <ScrollView style={styles.modalContent}>
            {loadingDetail ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colorTokens.brand} />
                <Text style={styles.loadingText}>Cargando ejercicios...</Text>
              </View>
            ) : (
              <>
                <Text style={styles.exercisesTitle}>
                  📋 Ejercicios ({selectedRoutine?.routine_exercises?.length || 0})
                </Text>

                {selectedRoutine?.routine_exercises?.map((exercise, index) => (
                  <TouchableOpacity
                    key={exercise.id}
                    onPress={() => {
                      setSelectedExercise(exercise);
                      setExerciseModalVisible(true);
                    }}
                    activeOpacity={0.7}
                  >
                    <Card style={styles.exerciseCard}>
                      <Card.Content>
                        <View style={styles.exerciseHeader}>
                          <View style={styles.exerciseNumber}>
                            <Text style={styles.exerciseNumberText}>{index + 1}</Text>
                          </View>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.exerciseName}>{exercise.exercises.name}</Text>
                            <View style={styles.exerciseMeta}>
                              <Text style={styles.exerciseMetaText}>
                                {exercise.sets} series × {exercise.reps} reps
                              </Text>
                              {exercise.rest_seconds && (
                                <Text style={styles.exerciseMetaText}>
                                  • {exercise.rest_seconds}s descanso
                                </Text>
                              )}
                            </View>
                          </View>
                          <IconButton
                            icon="chevron-right"
                            iconColor={colorTokens.brand}
                            size={20}
                            style={{ margin: 0 }}
                          />
                        </View>

                        {exercise.notes && (
                          <View style={styles.exerciseNotes}>
                            <IconButton icon="information" iconColor={colorTokens.info} size={16} style={{ margin: 0 }} />
                            <Text style={styles.exerciseNotesText}>{exercise.notes}</Text>
                          </View>
                        )}

                        <View style={styles.exerciseTags}>
                          <Chip
                            icon="dumbbell"
                            style={styles.exerciseChip}
                            textStyle={styles.exerciseChipText}
                          >
                            {exercise.exercises.type}
                          </Chip>
                          {exercise.exercises.material && (
                            <Chip
                              icon="tools"
                              style={styles.exerciseChip}
                              textStyle={styles.exerciseChipText}
                            >
                              {exercise.exercises.material}
                            </Chip>
                          )}
                        </View>
                      </Card.Content>
                    </Card>
                  </TouchableOpacity>
                ))}

                {(!selectedRoutine?.routine_exercises || selectedRoutine.routine_exercises.length === 0) && (
                  <Card style={styles.emptyCard}>
                    <Card.Content style={styles.emptyContent}>
                      <IconButton icon="dumbbell" iconColor={colorTokens.textMuted} size={48} />
                      <Text style={styles.emptyText}>No hay ejercicios en esta rutina</Text>
                    </Card.Content>
                  </Card>
                )}
              </>
            )}

            <View style={{ height: 100 }} />
          </ScrollView>
        </View>
      </Modal>

      {/* Exercise Detail Modal */}
      <Modal
        visible={exerciseModalVisible}
        animationType="slide"
        onRequestClose={() => setExerciseModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <LinearGradient
            colors={[colorTokens.surfaceLevel2, colorTokens.black]}
            style={styles.modalHeader}
          >
            <View style={styles.modalHeaderContent}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>{selectedExercise?.exercises.name}</Text>
                <Text style={styles.modalSubtitle}>Detalles del ejercicio</Text>
              </View>
              <IconButton
                icon="close"
                iconColor={colorTokens.white}
                size={24}
                style={{ margin: 0 }}
                onPress={() => setExerciseModalVisible(false)}
              />
            </View>
          </LinearGradient>

          <ScrollView style={styles.modalContent}>
            {selectedExercise && (
              <>
                {/* Training Info Card */}
                <Card style={styles.modalCard}>
                  <LinearGradient
                    colors={[`${colorTokens.brand}30`, colorTokens.surfaceLevel2]}
                    style={styles.cardGradient}
                  >
                    <Card.Content>
                      <Text style={styles.modalSectionTitle}>📊 Información del Entrenamiento</Text>
                      <Text style={styles.modalText}>• Series: {selectedExercise.sets}</Text>
                      <Text style={styles.modalText}>• Repeticiones: {selectedExercise.reps}</Text>
                      {selectedExercise.rest_seconds && (
                        <Text style={styles.modalText}>• Descanso: {selectedExercise.rest_seconds} segundos</Text>
                      )}
                      {selectedExercise.notes && (
                        <>
                          <Divider style={styles.modalDivider} />
                          <Text style={[styles.modalSectionTitle, { color: colorTokens.warning, marginTop: 12 }]}>
                            Notas del entrenador
                          </Text>
                          <Text style={styles.modalText}>{selectedExercise.notes}</Text>
                        </>
                      )}
                    </Card.Content>
                  </LinearGradient>
                </Card>

                <Divider style={[styles.modalDivider, { marginVertical: 8 }]} />

                {/* Imagen del ejercicio */}
                {selectedExercise.exercises.image_url && (
                  <Card style={styles.modalImageCard}>
                    <Card.Content style={{ padding: 0 }}>
                      <Image
                        source={{ uri: selectedExercise.exercises.image_url }}
                        style={styles.modalImage}
                        resizeMode="cover"
                      />
                    </Card.Content>
                  </Card>
                )}

                {/* Chips */}
                <View style={styles.modalChipsContainer}>
                  <Chip
                    style={[styles.modalChip, { backgroundColor: `${getTypeColor(selectedExercise.exercises.type)}15` }]}
                    textStyle={[styles.modalChipText, { color: getTypeColor(selectedExercise.exercises.type) }]}
                  >
                    {selectedExercise.exercises.type}
                  </Chip>
                  <Chip
                    style={[styles.modalChip, { backgroundColor: `${getLevelColor(selectedExercise.exercises.level)}15` }]}
                    textStyle={[styles.modalChipText, { color: getLevelColor(selectedExercise.exercises.level) }]}
                  >
                    {selectedExercise.exercises.level}
                  </Chip>
                </View>

                {/* Material */}
                {selectedExercise.exercises.material && (
                  <Card style={styles.modalCard}>
                    <Card.Content>
                      <Text style={styles.modalSectionTitle}>Material necesario</Text>
                      <Text style={styles.modalText}>{selectedExercise.exercises.material}</Text>
                    </Card.Content>
                  </Card>
                )}

                {/* Músculos primarios */}
                {selectedExercise.exercises.primary_muscles && selectedExercise.exercises.primary_muscles.length > 0 && (
                  <Card style={styles.modalCard}>
                    <Card.Content>
                      <Text style={styles.modalSectionTitle}>Músculos principales</Text>
                      {selectedExercise.exercises.primary_muscles.map((muscle, index) => (
                        <Text key={index} style={styles.modalListItem}>• {muscle}</Text>
                      ))}
                    </Card.Content>
                  </Card>
                )}

                {/* Músculos secundarios */}
                {selectedExercise.exercises.secondary_muscles && selectedExercise.exercises.secondary_muscles.length > 0 && (
                  <Card style={styles.modalCard}>
                    <Card.Content>
                      <Text style={styles.modalSectionTitle}>Músculos secundarios</Text>
                      {selectedExercise.exercises.secondary_muscles.map((muscle, index) => (
                        <Text key={index} style={styles.modalListItem}>• {muscle}</Text>
                      ))}
                    </Card.Content>
                  </Card>
                )}

                {/* Posición inicial */}
                {selectedExercise.exercises.initial_position && (
                  <Card style={styles.modalCard}>
                    <Card.Content>
                      <Text style={styles.modalSectionTitle}>Posición inicial</Text>
                      <Text style={styles.modalText}>{selectedExercise.exercises.initial_position}</Text>
                    </Card.Content>
                  </Card>
                )}

                {/* Ejecución excéntrica */}
                {selectedExercise.exercises.execution_eccentric && (
                  <Card style={styles.modalCard}>
                    <Card.Content>
                      <Text style={styles.modalSectionTitle}>Fase excéntrica</Text>
                      <Text style={styles.modalText}>{selectedExercise.exercises.execution_eccentric}</Text>
                    </Card.Content>
                  </Card>
                )}

                {/* Ejecución isométrica */}
                {selectedExercise.exercises.execution_isometric && (
                  <Card style={styles.modalCard}>
                    <Card.Content>
                      <Text style={styles.modalSectionTitle}>Fase isométrica</Text>
                      <Text style={styles.modalText}>{selectedExercise.exercises.execution_isometric}</Text>
                    </Card.Content>
                  </Card>
                )}

                {/* Ejecución concéntrica */}
                {selectedExercise.exercises.execution_concentric && (
                  <Card style={styles.modalCard}>
                    <Card.Content>
                      <Text style={styles.modalSectionTitle}>Fase concéntrica</Text>
                      <Text style={styles.modalText}>{selectedExercise.exercises.execution_concentric}</Text>
                    </Card.Content>
                  </Card>
                )}

                {/* Errores comunes */}
                {selectedExercise.exercises.common_errors && selectedExercise.exercises.common_errors.length > 0 && (
                  <Card style={styles.modalCard}>
                    <Card.Content>
                      <Text style={[styles.modalSectionTitle, { color: colorTokens.warning }]}>Errores comunes</Text>
                      {selectedExercise.exercises.common_errors.map((error, index) => (
                        <Text key={index} style={styles.modalListItem}>• {error}</Text>
                      ))}
                    </Card.Content>
                  </Card>
                )}

                {/* Contraindicaciones */}
                {selectedExercise.exercises.contraindications && selectedExercise.exercises.contraindications.length > 0 && (
                  <Card style={styles.modalCard}>
                    <Card.Content>
                      <Text style={[styles.modalSectionTitle, { color: colorTokens.danger }]}>Contraindicaciones</Text>
                      {selectedExercise.exercises.contraindications.map((contraindication, index) => (
                        <Text key={index} style={styles.modalListItem}>• {contraindication}</Text>
                      ))}
                    </Card.Content>
                  </Card>
                )}

                {/* Video */}
                {selectedExercise.exercises.video_url && (
                  <Card style={styles.videoCard}>
                    <Card.Content>
                      <View style={styles.videoCardContent}>
                        <View style={styles.videoInfo}>
                          <IconButton
                            icon="play-circle"
                            iconColor={colorTokens.brand}
                            size={32}
                            style={{ margin: 0 }}
                          />
                          <View style={{ flex: 1 }}>
                            <Text style={styles.videoTitle}>Video demostrativo</Text>
                            <Text style={styles.videoSubtitle}>Toca para ver en YouTube</Text>
                          </View>
                        </View>
                        <Button
                          mode="contained"
                          icon="open-in-new"
                          onPress={() => Linking.openURL(selectedExercise.exercises.video_url!)}
                          style={styles.videoButton}
                          buttonColor={colorTokens.brand}
                          textColor={colorTokens.black}
                          compact
                        >
                          Ver
                        </Button>
                      </View>
                    </Card.Content>
                  </Card>
                )}

                <View style={{ height: 32 }} />
              </>
            )}
          </ScrollView>
        </View>
      </Modal>
    </>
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
  header: {
    padding: 24,
    paddingTop: 32,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: colorTokens.brand,
    marginTop: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: colorTokens.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 320,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 24,
    gap: 12,
  },
  statBox: {
    flex: 1,
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '900',
    color: colorTokens.textPrimary,
    marginTop: 4,
  },
  statLabel: {
    fontSize: 11,
    color: colorTokens.textSecondary,
    marginTop: 4,
    fontWeight: '600',
  },
  routinesList: {
    paddingHorizontal: 16,
  },
  routineCard: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
  },
  routineGradient: {
    borderRadius: 16,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colorTokens.surfaceLevel3,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 4,
    marginBottom: 12,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  routineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  routineName: {
    fontSize: 18,
    fontWeight: '800',
    color: colorTokens.textPrimary,
    marginBottom: 4,
  },
  routineDescription: {
    fontSize: 13,
    color: colorTokens.textSecondary,
    lineHeight: 18,
  },
  progressSection: {
    marginBottom: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colorTokens.textSecondary,
  },
  progressPercentage: {
    fontSize: 14,
    fontWeight: '800',
    color: colorTokens.brand,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: `${colorTokens.brand}20`,
  },
  routineDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    borderWidth: 1,
  },
  divider: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 12,
  },
  routineFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerText: {
    fontSize: 11,
    color: colorTokens.textSecondary,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    marginBottom: 16,
  },
  emptyContent: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: colorTokens.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: 32,
  },
  // Modal Styles
  modalContainer: {
    flex: 1,
    backgroundColor: colorTokens.black,
  },
  modalHeader: {
    paddingTop: 48,
    paddingBottom: 24,
    paddingHorizontal: 16,
  },
  modalHeaderContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: colorTokens.brand,
    marginBottom: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: colorTokens.textSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  modalNotes: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: `${colorTokens.warning}20`,
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: colorTokens.warning,
  },
  modalNotesText: {
    flex: 1,
    fontSize: 12,
    color: colorTokens.textPrimary,
    lineHeight: 16,
    marginLeft: 4,
  },
  modalStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 12,
  },
  modalStatusText: {
    fontSize: 13,
    fontWeight: '700',
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 16,
  },
  exercisesTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginTop: 8,
    marginBottom: 16,
  },
  exerciseCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  exerciseNumber: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colorTokens.brand,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  exerciseNumberText: {
    fontSize: 16,
    fontWeight: '900',
    color: colorTokens.black,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginBottom: 4,
  },
  exerciseMeta: {
    flexDirection: 'row',
    gap: 8,
  },
  exerciseMetaText: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    fontWeight: '600',
  },
  exerciseNotes: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: `${colorTokens.info}15`,
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    borderLeftWidth: 3,
    borderLeftColor: colorTokens.info,
  },
  exerciseNotesText: {
    flex: 1,
    fontSize: 12,
    color: colorTokens.textPrimary,
    lineHeight: 16,
    marginLeft: 4,
  },
  exerciseTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  exerciseChip: {
    backgroundColor: `${colorTokens.brand}15`,
    height: 28,
  },
  exerciseChipText: {
    fontSize: 10,
    color: colorTokens.brand,
    fontWeight: '600',
  },
  // Exercise Detail Modal Styles
  exerciseDetailCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    marginBottom: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  exerciseDetailGradient: {
    borderRadius: 16,
  },
  exerciseDetailTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginBottom: 20,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  detailIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: `${colorTokens.brand}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  detailLabel: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    fontWeight: '600',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    color: colorTokens.textPrimary,
    fontWeight: '700',
  },
  detailNotesBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: `${colorTokens.warning}15`,
    padding: 12,
    borderRadius: 12,
    marginTop: 8,
    borderLeftWidth: 3,
    borderLeftColor: colorTokens.warning,
  },
  detailNotesLabel: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    fontWeight: '700',
    marginBottom: 6,
  },
  detailNotesText: {
    fontSize: 14,
    color: colorTokens.textPrimary,
    lineHeight: 20,
  },
  musclesTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  muscleChip: {
    backgroundColor: `${colorTokens.danger}15`,
    height: 28,
  },
  muscleChipText: {
    fontSize: 11,
    color: colorTokens.danger,
    fontWeight: '600',
  },
  // New Exercise Detail Modal Styles (from ExercisesScreen)
  modalImageCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    marginBottom: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  modalImage: {
    width: '100%',
    height: 250,
    backgroundColor: colorTokens.surfaceLevel3,
  },
  modalChipsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  modalChip: {
    borderWidth: 1,
  },
  modalChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  modalSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colorTokens.brand,
    marginBottom: 8,
  },
  modalText: {
    fontSize: 14,
    color: colorTokens.textPrimary,
    lineHeight: 22,
  },
  modalListItem: {
    fontSize: 13,
    color: colorTokens.textPrimary,
    lineHeight: 20,
    marginBottom: 4,
  },
  modalDivider: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 12,
  },
  cardGradient: {
    borderRadius: 12,
  },
  videoCard: {
    backgroundColor: `${colorTokens.brand}15`,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colorTokens.brand,
  },
  videoCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  videoInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  videoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginBottom: 2,
  },
  videoSubtitle: {
    fontSize: 11,
    color: colorTokens.textSecondary,
    fontWeight: '500',
  },
  videoButton: {
    borderRadius: 8,
  },
});
