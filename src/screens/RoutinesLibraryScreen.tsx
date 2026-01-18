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
import { Card, Text, Chip, ActivityIndicator, IconButton, Divider, Button } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import { colorTokens } from '../config/theme';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import MembershipRequired from '../components/MembershipRequired';
import { getTodayInMexico } from '../utils/dateUtils';

interface WorkoutRoutine {
  id: string;
  name: string;
  description: string;
  difficulty_level: string;
  estimated_duration: number;
  muscle_group_focus: string;
  is_public: boolean;
  is_active: boolean;
  created_at: string;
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

export default function RoutinesLibraryScreen() {
  const { user } = useAuth();
  const [routines, setRoutines] = useState<WorkoutRoutine[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRoutine, setSelectedRoutine] = useState<WorkoutRoutine | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [selectedExercise, setSelectedExercise] = useState<RoutineExercise | null>(null);
  const [exerciseModalVisible, setExerciseModalVisible] = useState(false);
  const [hasActiveMembership, setHasActiveMembership] = useState<boolean | null>(null);

  const loadRoutines = useCallback(async () => {
    try {
      console.log('📚 [ROUTINES LIBRARY] Cargando rutinas públicas...');

      // Verificar membresía activa
      if (user) {
        console.log('🔍 [ROUTINES LIBRARY] Verificando membresía activa...');
        const today = getTodayInMexico();
        console.log('📅 [ROUTINES LIBRARY] Fecha de hoy (México):', today);

        const { data: membershipData, error: membershipError } = await supabase
          .from('user_memberships')
          .select('id, status, end_date, start_date')
          .eq('userid', user.id)
          .eq('status', 'active')
          .order('end_date', { ascending: false })
          .limit(1);

        // Si hay un error real (no "sin resultados")
        if (membershipError && membershipError.code !== 'PGRST116') {
          console.error('❌ [ROUTINES LIBRARY] Error verificando membresía:', membershipError);
          setHasActiveMembership(false);
          setLoading(false);
          return;
        }

        // Si no hay membresías o el array está vacío
        if (!membershipData || membershipData.length === 0) {
          console.log('⚠️ [ROUTINES LIBRARY] Sin membresía activa');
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
          ? `✅ [ROUTINES LIBRARY] Membresía activa (${membership.start_date} - ${membership.end_date})`
          : `⚠️ [ROUTINES LIBRARY] Membresía fuera de vigencia (${membership.start_date} - ${membership.end_date})`
        );

        if (!hasActive) {
          setLoading(false);
          return;
        }
      }

      const { data, error } = await supabase
        .from('workout_routines')
        .select('*')
        .eq('is_public', true)
        .eq('is_active', true)
        .order('name', { ascending: true});

      if (error) throw error;

      console.log(`✅ [ROUTINES LIBRARY] ${data?.length || 0} rutinas encontradas`);
      setRoutines(data || []);
    } catch (err: any) {
      console.error('❌ [ROUTINES LIBRARY] Error:', err);
      Alert.alert('Error', 'No se pudieron cargar las rutinas');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRoutines();
  }, [loadRoutines]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRoutines();
    setRefreshing(false);
  };

  const loadRoutineDetail = async (routine: WorkoutRoutine) => {
    setLoadingDetail(true);
    setSelectedRoutine(routine);
    setModalVisible(true);

    try {
      console.log('🔍 [ROUTINES LIBRARY] Cargando detalle de rutina:', routine.id);

      const { data, error} = await supabase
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
        .eq('routine_id', routine.id)
        .order('order_index', { ascending: true });

      if (error) throw error;

      console.log(`✅ [ROUTINES LIBRARY] ${data?.length || 0} ejercicios cargados`);
      setSelectedRoutine({ ...routine, routine_exercises: data || [] });
    } catch (err: any) {
      console.error('❌ [ROUTINES LIBRARY] Error detalle:', err);
      Alert.alert('Error', 'No se pudo cargar el detalle de la rutina');
    } finally {
      setLoadingDetail(false);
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

  const getTypeColor = (type: string) => {
    switch (type?.toLowerCase()) {
      case 'fuerza':
        return colorTokens.danger;
      case 'cardio':
        return colorTokens.info;
      case 'flexibilidad':
        return colorTokens.success;
      case 'equilibrio':
        return colorTokens.warning;
      default:
        return colorTokens.brand;
    }
  };

  const getLevelColor = (level: string) => {
    return getDifficultyColor(level);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colorTokens.brand} />
        <Text style={styles.loadingText}>Cargando rutinas...</Text>
      </View>
    );
  }

  // Verificar membresía activa
  if (hasActiveMembership === false) {
    return (
      <MembershipRequired
        title="Membresía Requerida"
        description="Para acceder a la biblioteca de rutinas necesitas tener una membresía activa. Activa tu plan y comienza a entrenar con rutinas profesionales."
        icon="book-open-variant"
      />
    );
  }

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
          <IconButton icon="book-open-variant" iconColor={colorTokens.brand} size={40} style={{ margin: 0 }} />
          <Text style={styles.title}>Biblioteca de Rutinas</Text>
          <Text style={styles.subtitle}>
            Explora rutinas de entrenamiento diseñadas por profesionales
          </Text>
        </LinearGradient>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statsRow}>
            <View style={styles.statBoxLarge}>
              <LinearGradient
                colors={[`${colorTokens.brand}30`, `${colorTokens.brand}10`]}
                style={styles.statGradient}
              >
                <IconButton icon="dumbbell" iconColor={colorTokens.brand} size={32} style={{ margin: 0 }} />
                <Text style={[styles.statValue, { color: colorTokens.brand }]}>{routines.length}</Text>
                <Text style={styles.statLabel}>Rutinas Totales</Text>
              </LinearGradient>
            </View>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <IconButton icon="fire" iconColor={colorTokens.danger} size={24} style={{ margin: 0 }} />
              <Text style={[styles.statValue, { color: colorTokens.danger }]}>
                {routines.filter(r => r.difficulty_level?.toLowerCase() === 'avanzado').length}
              </Text>
              <Text style={styles.statLabel}>Avanzadas</Text>
            </View>
            <View style={styles.statBox}>
              <IconButton icon="account-group" iconColor={colorTokens.success} size={24} style={{ margin: 0 }} />
              <Text style={[styles.statValue, { color: colorTokens.success }]}>
                {routines.filter(r => r.difficulty_level?.toLowerCase() === 'principiante').length}
              </Text>
              <Text style={styles.statLabel}>Principiantes</Text>
            </View>
          </View>
        </View>

        {/* Routines List */}
        <View style={styles.routinesList}>
          {routines.length === 0 ? (
            <Card style={styles.emptyCard}>
              <Card.Content style={styles.emptyContent}>
                <IconButton icon="book-open-variant" iconColor={colorTokens.textMuted} size={48} />
                <Text style={styles.emptyText}>No hay rutinas públicas disponibles</Text>
              </Card.Content>
            </Card>
          ) : (
            routines.map((routine) => (
              <TouchableOpacity
                key={routine.id}
                onPress={() => loadRoutineDetail(routine)}
                activeOpacity={0.7}
              >
                <Card style={styles.routineCard}>
                  <LinearGradient
                    colors={[`${getDifficultyColor(routine.difficulty_level)}20`, colorTokens.surfaceLevel2]}
                    style={styles.routineGradient}
                  >
                    <Card.Content>
                      {/* Header */}
                      <View style={styles.routineHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.routineName}>{routine.name}</Text>
                          {routine.description && (
                            <Text style={styles.routineDescription} numberOfLines={2}>
                              {routine.description}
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

                      {/* Details */}
                      <View style={styles.routineDetails}>
                        {routine.difficulty_level && (
                          <Chip
                            icon={getDifficultyIcon(routine.difficulty_level)}
                            style={[styles.chip, { backgroundColor: `${getDifficultyColor(routine.difficulty_level)}20` }]}
                            textStyle={{ color: getDifficultyColor(routine.difficulty_level), fontSize: 11, fontWeight: '600' }}
                          >
                            {routine.difficulty_level}
                          </Chip>
                        )}
                        {routine.estimated_duration && (
                          <Chip
                            icon="clock-outline"
                            style={[styles.chip, { backgroundColor: `${colorTokens.info}20` }]}
                            textStyle={{ color: colorTokens.info, fontSize: 11, fontWeight: '600' }}
                          >
                            {routine.estimated_duration} min
                          </Chip>
                        )}
                        {routine.muscle_group_focus && (
                          <Chip
                            icon="arm-flex"
                            style={[styles.chip, { backgroundColor: `${colorTokens.brand}20` }]}
                            textStyle={{ color: colorTokens.brand, fontSize: 11, fontWeight: '600' }}
                          >
                            {routine.muscle_group_focus}
                          </Chip>
                        )}
                      </View>
                    </Card.Content>
                  </LinearGradient>
                </Card>
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Routine Detail Modal */}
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
                <Text style={styles.modalTitle}>{selectedRoutine?.name}</Text>
                {selectedRoutine?.description && (
                  <Text style={styles.modalSubtitle}>{selectedRoutine.description}</Text>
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

            {/* Modal Stats */}
            <View style={styles.modalStats}>
              {selectedRoutine?.difficulty_level && (
                <View style={styles.modalStat}>
                  <IconButton
                    icon={getDifficultyIcon(selectedRoutine.difficulty_level)}
                    iconColor={getDifficultyColor(selectedRoutine.difficulty_level)}
                    size={20}
                    style={{ margin: 0 }}
                  />
                  <Text style={styles.modalStatText}>{selectedRoutine.difficulty_level}</Text>
                </View>
              )}
              {selectedRoutine?.estimated_duration && (
                <View style={styles.modalStat}>
                  <IconButton icon="clock-outline" iconColor={colorTokens.info} size={20} style={{ margin: 0 }} />
                  <Text style={styles.modalStatText}>{selectedRoutine.estimated_duration} min</Text>
                </View>
              )}
              {selectedRoutine?.muscle_group_focus && (
                <View style={styles.modalStat}>
                  <IconButton icon="arm-flex" iconColor={colorTokens.brand} size={20} style={{ margin: 0 }} />
                  <Text style={styles.modalStatText}>{selectedRoutine.muscle_group_focus}</Text>
                </View>
              )}
            </View>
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
                          <Chip
                            icon={getDifficultyIcon(exercise.exercises.level)}
                            style={styles.exerciseChip}
                            textStyle={styles.exerciseChipText}
                          >
                            {exercise.exercises.level}
                          </Chip>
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
  routineDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
  },
  emptyCard: {
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    marginBottom: 16,
  },
  emptyContent: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    fontSize: 14,
    color: colorTokens.textMuted,
    marginTop: 12,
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
  },
  modalStats: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 20,
  },
  modalStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  modalStatText: {
    fontSize: 13,
    color: colorTokens.textPrimary,
    fontWeight: '600',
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
  // New Stats Styles
  statsContainer: {
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 24,
  },
  statBoxLarge: {
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    elevation: 4,
  },
  statGradient: {
    padding: 20,
    alignItems: 'center',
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
  // Exercise Detail Modal Styles (from ExercisesScreen)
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
