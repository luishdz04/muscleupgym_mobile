import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  RefreshControl,
  Alert,
  FlatList,
  ScrollView,
  Modal,
  TouchableOpacity,
  Linking,
  Image
} from 'react-native';
import { Card, Text, ActivityIndicator, Chip, IconButton, Menu, Searchbar, Button, Divider } from 'react-native-paper';
import { useDebounce } from 'use-debounce';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { colorTokens } from '../config/theme';
import MembershipRequired from '../components/MembershipRequired';
import { getTodayInMexico } from '../utils/dateUtils';

// Interfaces
interface Exercise {
  id: string;
  name: string;
  type: string;
  type_label: string | null;
  primary_muscles: string[];
  secondary_muscles: string[];
  material: string | null;
  material_label: string | null;
  level: string;
  level_label: string | null;
  muscle_group_id: string | null;
  initial_position: string | null;
  execution_eccentric: string | null;
  execution_isometric: string | null;
  execution_concentric: string | null;
  common_errors: string[] | null;
  contraindications: string[] | null;
  video_url: string | null;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  muscle_groups?: {
    name: string;
  } | null;
}

interface ExercisesData {
  exercises: Exercise[];
  stats: {
    totalExercises: number;
  };
}

export default function ExercisesScreen() {
  const { user } = useAuth();
  const [allExercises, setAllExercises] = useState<Exercise[]>([]); // TODOS los ejercicios
  const [filteredExercises, setFilteredExercises] = useState<Exercise[]>([]); // Ejercicios filtrados
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [hasActiveMembership, setHasActiveMembership] = useState<boolean | null>(null);

  // Filtros
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery] = useDebounce(searchQuery, 300); // 300ms delay (más rápido)
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedLevel, setSelectedLevel] = useState<string | null>(null);
  const [selectedMaterial, setSelectedMaterial] = useState<string | null>(null);
  const [selectedMuscleGroup, setSelectedMuscleGroup] = useState<string | null>(null);

  // Menus
  const [typeMenuVisible, setTypeMenuVisible] = useState(false);
  const [levelMenuVisible, setLevelMenuVisible] = useState(false);
  const [materialMenuVisible, setMaterialMenuVisible] = useState(false);
  const [muscleGroupMenuVisible, setMuscleGroupMenuVisible] = useState(false);

  // Grupos musculares
  const [muscleGroups, setMuscleGroups] = useState<Array<{ id: string; name: string }>>([]);

  // Modal
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [modalVisible, setModalVisible] = useState(false);

  // Cargar TODOS los ejercicios UNA SOLA VEZ desde Supabase
  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);

      // Verificar membresía activa
      if (user) {
        console.log('🔍 [EXERCISES] Verificando membresía activa...');
        const today = getTodayInMexico();
        console.log('📅 [EXERCISES] Fecha de hoy (México):', today);

        const { data: membershipData, error: membershipError } = await supabase
          .from('user_memberships')
          .select('id, status, end_date, start_date')
          .eq('userid', user.id)
          .eq('status', 'active')
          .order('end_date', { ascending: false })
          .limit(1);

        // Si hay un error real (no "sin resultados")
        if (membershipError && membershipError.code !== 'PGRST116') {
          console.error('❌ [EXERCISES] Error verificando membresía:', membershipError);
          setHasActiveMembership(false);
          setLoading(false);
          return;
        }

        // Si no hay membresías o el array está vacío
        if (!membershipData || membershipData.length === 0) {
          console.log('⚠️ [EXERCISES] Sin membresía activa');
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
          ? `✅ [EXERCISES] Membresía activa (${membership.start_date} - ${membership.end_date})`
          : `⚠️ [EXERCISES] Membresía fuera de vigencia (${membership.start_date} - ${membership.end_date})`
        );

        if (!hasActive) {
          setLoading(false);
          return;
        }
      }

      // Cargar grupos musculares
      const { data: muscleGroupsData, error: muscleGroupsError } = await supabase
        .from('muscle_groups')
        .select('id, name')
        .order('name', { ascending: true });

      if (muscleGroupsError) throw muscleGroupsError;
      setMuscleGroups(muscleGroupsData || []);

      // Cargar TODOS los ejercicios (sin límite)
      console.log('💪 [EXERCISES] Cargando TODOS los ejercicios...');
      const { data: exercisesData, error: exercisesError } = await supabase
        .from('exercises')
        .select(`
          *,
          muscle_groups!exercises_muscle_group_id_fkey (
            name
          )
        `)
        .eq('is_active', true)
        .order('name', { ascending: true });

      if (exercisesError) throw exercisesError;

      console.log(`✅ [EXERCISES] ${exercisesData?.length || 0} ejercicios cargados en memoria`);
      setAllExercises(exercisesData || []);
      setFilteredExercises(exercisesData || []);
    } catch (err: any) {
      console.error('❌ [EXERCISES] Error:', err);
      Alert.alert('Error', 'No se pudo cargar la biblioteca de ejercicios');
    } finally {
      setLoading(false);
    }
  };

  // Filtrar ejercicios localmente (en memoria, sin queries a Supabase)
  useEffect(() => {
    console.log('🔍 [EXERCISES] Filtrando localmente...');

    let filtered = [...allExercises];

    // Filtrar por búsqueda
    if (debouncedSearchQuery.trim()) {
      const searchLower = debouncedSearchQuery.toLowerCase().trim();
      filtered = filtered.filter(exercise =>
        exercise.name.toLowerCase().includes(searchLower)
      );
    }

    // Filtrar por tipo
    if (selectedType) {
      filtered = filtered.filter(exercise => exercise.type === selectedType);
    }

    // Filtrar por nivel
    if (selectedLevel) {
      filtered = filtered.filter(exercise => exercise.level === selectedLevel);
    }

    // Filtrar por material
    if (selectedMaterial) {
      filtered = filtered.filter(exercise => exercise.material === selectedMaterial);
    }

    // Filtrar por grupo muscular
    if (selectedMuscleGroup) {
      filtered = filtered.filter(exercise => exercise.muscle_group_id === selectedMuscleGroup);
    }

    console.log(`✅ [EXERCISES] ${filtered.length} ejercicios después de filtrar`);
    setFilteredExercises(filtered);
  }, [allExercises, debouncedSearchQuery, selectedType, selectedLevel, selectedMaterial, selectedMuscleGroup]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAllData();
    setRefreshing(false);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedType(null);
    setSelectedLevel(null);
    setSelectedMaterial(null);
    setSelectedMuscleGroup(null);
  };

  const activeFiltersCount = () => {
    let count = 0;
    if (searchQuery.trim()) count++;
    if (selectedType) count++;
    if (selectedLevel) count++;
    if (selectedMaterial) count++;
    if (selectedMuscleGroup) count++;
    return count;
  };

  const openModal = (exercise: Exercise) => {
    setSelectedExercise(exercise);
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
    setSelectedExercise(null);
  };

  const getTypeColor = (type: string): string => {
    const colors: Record<string, string> = {
      'Compuesto': colorTokens.brand,
      'Aislamiento': colorTokens.info,
      'Cardio': colorTokens.success,
    };
    return colors[type] || colorTokens.textSecondary;
  };

  const getLevelColor = (level: string): string => {
    if (level.includes('Principiante')) return colorTokens.success;
    if (level.includes('Intermedio')) return colorTokens.warning;
    if (level.includes('Avanzado')) return colorTokens.danger;
    return colorTokens.info;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colorTokens.brand} />
        <Text style={styles.loadingText}>Cargando ejercicios...</Text>
      </View>
    );
  }

  // Verificar membresía activa
  if (hasActiveMembership === false) {
    return (
      <MembershipRequired
        title="Membresía Requerida"
        description="Para acceder a la biblioteca de ejercicios necesitas tener una membresía activa. Activa tu plan y desbloquea todo el contenido exclusivo."
        icon="dumbbell"
      />
    );
  }

  const renderHeader = () => (
    <>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Biblioteca de Ejercicios</Text>
        <Text style={styles.subtitle}>
          {allExercises.length} ejercicio{allExercises.length !== 1 ? 's' : ''} en total
        </Text>
      </View>

      {/* Búsqueda */}
      <View style={styles.searchContainer}>
        <Searchbar
          placeholder="Buscar ejercicio..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchbar}
          iconColor={colorTokens.brand}
          inputStyle={{ color: colorTokens.textPrimary }}
          placeholderTextColor={colorTokens.textSecondary}
        />
      </View>

      {/* Filtros */}
      <View style={styles.filtersContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filtersContent}>
          {/* Filtro de Tipo */}
          <Menu
            visible={typeMenuVisible}
            onDismiss={() => setTypeMenuVisible(false)}
            anchor={
              <Chip
                icon="dumbbell"
                selected={selectedType !== null}
                onPress={() => setTypeMenuVisible(true)}
                style={[styles.filterChip, selectedType && styles.filterChipActive]}
                textStyle={[styles.filterChipText, selectedType && styles.filterChipTextActive]}
              >
                {selectedType || 'Tipo'}
              </Chip>
            }
          >
            <Menu.Item onPress={() => { setSelectedType(null); setTypeMenuVisible(false); }} title="Todos" />
            <Menu.Item onPress={() => { setSelectedType('Compuesto'); setTypeMenuVisible(false); }} title="Compuesto" />
            <Menu.Item onPress={() => { setSelectedType('Aislamiento'); setTypeMenuVisible(false); }} title="Aislamiento" />
            <Menu.Item onPress={() => { setSelectedType('Cardio'); setTypeMenuVisible(false); }} title="Cardio" />
          </Menu>

          {/* Filtro de Nivel */}
          <Menu
            visible={levelMenuVisible}
            onDismiss={() => setLevelMenuVisible(false)}
            anchor={
              <Chip
                icon="speedometer"
                selected={selectedLevel !== null}
                onPress={() => setLevelMenuVisible(true)}
                style={[styles.filterChip, selectedLevel && styles.filterChipActive]}
                textStyle={[styles.filterChipText, selectedLevel && styles.filterChipTextActive]}
              >
                {selectedLevel || 'Nivel'}
              </Chip>
            }
          >
            <Menu.Item onPress={() => { setSelectedLevel(null); setLevelMenuVisible(false); }} title="Todos" />
            <Menu.Item onPress={() => { setSelectedLevel('Todos'); setLevelMenuVisible(false); }} title="Todos los niveles" />
            <Menu.Item onPress={() => { setSelectedLevel('Principiante'); setLevelMenuVisible(false); }} title="Principiante" />
            <Menu.Item onPress={() => { setSelectedLevel('Intermedio'); setLevelMenuVisible(false); }} title="Intermedio" />
            <Menu.Item onPress={() => { setSelectedLevel('Intermedio / Avanzado'); setLevelMenuVisible(false); }} title="Intermedio/Avanzado" />
          </Menu>

          {/* Filtro de Grupo Muscular */}
          <Menu
            visible={muscleGroupMenuVisible}
            onDismiss={() => setMuscleGroupMenuVisible(false)}
            anchor={
              <Chip
                icon="arm-flex"
                selected={selectedMuscleGroup !== null}
                onPress={() => setMuscleGroupMenuVisible(true)}
                style={[styles.filterChip, selectedMuscleGroup && styles.filterChipActive]}
                textStyle={[styles.filterChipText, selectedMuscleGroup && styles.filterChipTextActive]}
              >
                {selectedMuscleGroup
                  ? muscleGroups.find(g => g.id === selectedMuscleGroup)?.name || 'Grupo'
                  : 'Grupo Muscular'}
              </Chip>
            }
          >
            <Menu.Item onPress={() => { setSelectedMuscleGroup(null); setMuscleGroupMenuVisible(false); }} title="Todos" />
            {muscleGroups.map((group) => (
              <Menu.Item
                key={group.id}
                onPress={() => { setSelectedMuscleGroup(group.id); setMuscleGroupMenuVisible(false); }}
                title={group.name}
              />
            ))}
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

      {/* Stats */}
      {filteredExercises.length > 0 && (
        <View style={styles.sectionTitleContainer}>
          <Text style={styles.sectionSubtitle}>
            Mostrando {filteredExercises.length} de {allExercises.length}
          </Text>
        </View>
      )}
    </>
  );

  const renderExercise = ({ item: exercise }: { item: Exercise }) => (
    <TouchableOpacity onPress={() => openModal(exercise)} activeOpacity={0.7}>
      <Card style={styles.exerciseCard}>
        <Card.Content>
          {/* Header */}
          <View style={styles.exerciseHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.exerciseName} numberOfLines={2}>{exercise.name}</Text>
              {exercise.muscle_groups?.name && (
                <Text style={styles.muscleGroup}>
                  {exercise.muscle_groups.name}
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

          <Divider style={styles.divider} />

          {/* Chips */}
          <View style={styles.chipsContainer}>
            <Chip
              style={[styles.chip, { backgroundColor: `${getTypeColor(exercise.type)}15` }]}
              textStyle={[styles.chipText, { color: getTypeColor(exercise.type) }]}
              compact
            >
              {exercise.type}
            </Chip>
            <Chip
              style={[styles.chip, { backgroundColor: `${getLevelColor(exercise.level)}15` }]}
              textStyle={[styles.chipText, { color: getLevelColor(exercise.level) }]}
              compact
            >
              {exercise.level}
            </Chip>
          </View>

          {/* Material */}
          {exercise.material && (
            <View style={styles.materialContainer}>
              <IconButton
                icon="weight-lifter"
                iconColor={colorTokens.textSecondary}
                size={16}
                style={{ margin: 0 }}
              />
              <Text style={styles.materialText} numberOfLines={1}>
                {exercise.material}
              </Text>
            </View>
          )}

          {/* Músculos primarios */}
          {exercise.primary_muscles && exercise.primary_muscles.length > 0 && (
            <View style={styles.musclesContainer}>
              <Text style={styles.musclesLabel}>Músculos principales:</Text>
              <Text style={styles.musclesText} numberOfLines={2}>
                {exercise.primary_muscles.join(', ')}
              </Text>
            </View>
          )}
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );

  const renderEmpty = () => (
    <View style={styles.emptyContainer}>
      <IconButton
        icon="dumbbell"
        iconColor={colorTokens.textSecondary}
        size={48}
      />
      <Text style={styles.emptyText}>No se encontraron ejercicios</Text>
      <Text style={styles.emptySubtext}>
        {activeFiltersCount() > 0
          ? 'Intenta ajustar los filtros'
          : 'No hay ejercicios disponibles'}
      </Text>
    </View>
  );


  const renderModal = () => {
    if (!selectedExercise) return null;

    return (
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={false}
        onRequestClose={closeModal}
      >
        <View style={styles.modalContainer}>
          {/* Header del modal */}
          <View style={styles.modalHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.modalTitle}>{selectedExercise.name}</Text>
              {selectedExercise.muscle_groups?.name && (
                <Text style={styles.modalSubtitle}>
                  {selectedExercise.muscle_groups.name}
                </Text>
              )}
            </View>
            <IconButton
              icon="close"
              iconColor={colorTokens.textPrimary}
              size={24}
              onPress={closeModal}
              style={{ margin: 0 }}
            />
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Imagen del ejercicio */}
            {selectedExercise.image_url && (
              <Card style={styles.modalImageCard}>
                <Card.Content style={{ padding: 0 }}>
                  <Image
                    source={{ uri: selectedExercise.image_url }}
                    style={styles.modalImage}
                    resizeMode="cover"
                  />
                </Card.Content>
              </Card>
            )}

            {/* Chips */}
            <View style={styles.modalChipsContainer}>
              <Chip
                style={[styles.modalChip, { backgroundColor: `${getTypeColor(selectedExercise.type)}15` }]}
                textStyle={[styles.modalChipText, { color: getTypeColor(selectedExercise.type) }]}
              >
                {selectedExercise.type}
              </Chip>
              <Chip
                style={[styles.modalChip, { backgroundColor: `${getLevelColor(selectedExercise.level)}15` }]}
                textStyle={[styles.modalChipText, { color: getLevelColor(selectedExercise.level) }]}
              >
                {selectedExercise.level}
              </Chip>
            </View>

            {/* Material */}
            {selectedExercise.material && (
              <Card style={styles.modalCard}>
                <Card.Content>
                  <Text style={styles.modalSectionTitle}>Material necesario</Text>
                  <Text style={styles.modalText}>{selectedExercise.material}</Text>
                </Card.Content>
              </Card>
            )}

            {/* Músculos primarios */}
            {selectedExercise.primary_muscles && selectedExercise.primary_muscles.length > 0 && (
              <Card style={styles.modalCard}>
                <Card.Content>
                  <Text style={styles.modalSectionTitle}>Músculos principales</Text>
                  {selectedExercise.primary_muscles.map((muscle, index) => (
                    <Text key={index} style={styles.modalListItem}>• {muscle}</Text>
                  ))}
                </Card.Content>
              </Card>
            )}

            {/* Músculos secundarios */}
            {selectedExercise.secondary_muscles && selectedExercise.secondary_muscles.length > 0 && (
              <Card style={styles.modalCard}>
                <Card.Content>
                  <Text style={styles.modalSectionTitle}>Músculos secundarios</Text>
                  {selectedExercise.secondary_muscles.map((muscle, index) => (
                    <Text key={index} style={styles.modalListItem}>• {muscle}</Text>
                  ))}
                </Card.Content>
              </Card>
            )}

            {/* Posición inicial */}
            {selectedExercise.initial_position && (
              <Card style={styles.modalCard}>
                <Card.Content>
                  <Text style={styles.modalSectionTitle}>Posición inicial</Text>
                  <Text style={styles.modalText}>{selectedExercise.initial_position}</Text>
                </Card.Content>
              </Card>
            )}

            {/* Ejecución excéntrica */}
            {selectedExercise.execution_eccentric && (
              <Card style={styles.modalCard}>
                <Card.Content>
                  <Text style={styles.modalSectionTitle}>Fase excéntrica</Text>
                  <Text style={styles.modalText}>{selectedExercise.execution_eccentric}</Text>
                </Card.Content>
              </Card>
            )}

            {/* Ejecución isométrica */}
            {selectedExercise.execution_isometric && (
              <Card style={styles.modalCard}>
                <Card.Content>
                  <Text style={styles.modalSectionTitle}>Fase isométrica</Text>
                  <Text style={styles.modalText}>{selectedExercise.execution_isometric}</Text>
                </Card.Content>
              </Card>
            )}

            {/* Ejecución concéntrica */}
            {selectedExercise.execution_concentric && (
              <Card style={styles.modalCard}>
                <Card.Content>
                  <Text style={styles.modalSectionTitle}>Fase concéntrica</Text>
                  <Text style={styles.modalText}>{selectedExercise.execution_concentric}</Text>
                </Card.Content>
              </Card>
            )}

            {/* Errores comunes */}
            {selectedExercise.common_errors && selectedExercise.common_errors.length > 0 && (
              <Card style={styles.modalCard}>
                <Card.Content>
                  <Text style={[styles.modalSectionTitle, { color: colorTokens.warning }]}>Errores comunes</Text>
                  {selectedExercise.common_errors.map((error, index) => (
                    <Text key={index} style={styles.modalListItem}>• {error}</Text>
                  ))}
                </Card.Content>
              </Card>
            )}

            {/* Contraindicaciones */}
            {selectedExercise.contraindications && selectedExercise.contraindications.length > 0 && (
              <Card style={styles.modalCard}>
                <Card.Content>
                  <Text style={[styles.modalSectionTitle, { color: colorTokens.danger }]}>Contraindicaciones</Text>
                  {selectedExercise.contraindications.map((contraindication, index) => (
                    <Text key={index} style={styles.modalListItem}>• {contraindication}</Text>
                  ))}
                </Card.Content>
              </Card>
            )}

            {/* Video */}
            {selectedExercise.video_url && (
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
                      onPress={() => Linking.openURL(selectedExercise.video_url!)}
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
          </ScrollView>
        </View>
      </Modal>
    );
  };

  return (
    <>
      <FlatList
        style={styles.container}
        data={filteredExercises}
        renderItem={renderExercise}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colorTokens.brand}
            colors={[colorTokens.brand]}
          />
        }
        contentContainerStyle={filteredExercises.length === 0 ? styles.emptyList : undefined}
      />
      {renderModal()}
    </>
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
  searchbar: {
    backgroundColor: colorTokens.surfaceLevel2,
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
  sectionTitleContainer: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    fontWeight: '500',
  },
  exerciseCard: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 12,
    elevation: 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: '700',
    color: colorTokens.textPrimary,
    marginBottom: 4,
  },
  muscleGroup: {
    fontSize: 12,
    color: colorTokens.brand,
    fontWeight: '600',
  },
  divider: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginVertical: 8,
  },
  chipsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  chip: {
    borderWidth: 1,
  },
  chipText: {
    fontSize: 10,
    fontWeight: '600',
  },
  materialContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 4,
  },
  materialText: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    fontWeight: '500',
    flex: 1,
  },
  musclesContainer: {
    marginTop: 4,
  },
  musclesLabel: {
    fontSize: 11,
    color: colorTokens.textSecondary,
    fontWeight: '600',
    marginBottom: 2,
  },
  musclesText: {
    fontSize: 12,
    color: colorTokens.textPrimary,
    fontWeight: '500',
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
  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: colorTokens.black,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: colorTokens.surfaceLevel2,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colorTokens.textPrimary,
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 14,
    color: colorTokens.brand,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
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
