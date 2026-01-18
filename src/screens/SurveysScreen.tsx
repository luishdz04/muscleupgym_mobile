/**
 * SurveysScreen
 *
 * Pantalla de encuestas para clientes
 * Permite ver y responder encuestas disponibles
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  TouchableOpacity,
  Modal,
  TextInput,
} from 'react-native';
import {
  Text,
  Card,
  Button,
  ActivityIndicator,
  Chip,
  RadioButton,
  ProgressBar,
  IconButton,
} from 'react-native-paper';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colorTokens } from '../config/theme';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatDateForDisplay } from '../utils/dateUtils';

interface Survey {
  id: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  max_responses_per_user: number;
  created_at: string;
}

interface Question {
  id: string;
  survey_id: string;
  question_text: string;
  question_type: 'multiple_choice' | 'text' | 'rating' | 'yes_no';
  options: string[] | null;
  is_required: boolean;
  question_order: number;
}

interface SurveyWithQuestions extends Survey {
  questions: Question[];
}

interface Response {
  question_id: string;
  answer_text?: string;
  answer_option?: string;
}

export default function SurveysScreen() {
  const { user } = useAuth();
  const [surveys, setSurveys] = useState<Survey[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedSurvey, setSelectedSurvey] = useState<SurveyWithQuestions | null>(null);
  const [responses, setResponses] = useState<Record<string, Response>>({});
  const [submitting, setSubmitting] = useState(false);
  const [completedSurveys, setCompletedSurveys] = useState<Set<string>>(new Set());
  const [successModalVisible, setSuccessModalVisible] = useState(false);

  useEffect(() => {
    loadSurveys();
  }, []);

  const loadSurveys = async () => {
    try {
      setLoading(true);
      console.log('📋 [SURVEYS] Cargando encuestas...');

      // Obtener encuestas activas
      const today = new Date().toISOString();
      const { data: surveysData, error: surveysError } = await supabase
        .from('surveys')
        .select('*')
        .eq('is_active', true)
        .lte('start_date', today)
        .gte('end_date', today)
        .order('created_at', { ascending: false });

      if (surveysError) throw surveysError;

      setSurveys(surveysData || []);
      console.log(`✅ [SURVEYS] ${surveysData?.length || 0} encuestas encontradas`);

      // Verificar cuáles ya ha respondido el usuario
      if (surveysData && surveysData.length > 0) {
        const completed = new Set<string>();
        for (const survey of surveysData) {
          const { data: responsesData } = await supabase
            .from('survey_responses')
            .select('id')
            .eq('survey_id', survey.id)
            .eq('user_id', user?.id)
            .limit(1);

          if (responsesData && responsesData.length > 0) {
            completed.add(survey.id);
          }
        }
        setCompletedSurveys(completed);
        console.log(`✅ [SURVEYS] ${completed.size} encuestas completadas`);
      }
    } catch (err: any) {
      console.error('❌ [SURVEYS] Error:', err);
      Alert.alert('Error', 'No se pudieron cargar las encuestas');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSurveys();
    setRefreshing(false);
  };

  const handleSelectSurvey = async (surveyId: string) => {
    try {
      console.log('🔍 [SURVEYS] Cargando encuesta:', surveyId);

      // Cargar encuesta con preguntas
      const { data: surveyData, error: surveyError } = await supabase
        .from('surveys')
        .select('*')
        .eq('id', surveyId)
        .single();

      if (surveyError) throw surveyError;

      const { data: questionsData, error: questionsError } = await supabase
        .from('survey_questions')
        .select('*')
        .eq('survey_id', surveyId)
        .order('question_order', { ascending: true });

      if (questionsError) throw questionsError;

      setSelectedSurvey({
        ...surveyData,
        questions: questionsData || [],
      });
      setResponses({});
      console.log(`✅ [SURVEYS] ${questionsData?.length || 0} preguntas cargadas`);
    } catch (err: any) {
      console.error('❌ [SURVEYS] Error:', err);
      Alert.alert('Error', 'No se pudo cargar la encuesta');
    }
  };

  const handleResponseChange = (questionId: string, answer: Partial<Response>) => {
    setResponses((prev) => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        ...answer,
        question_id: questionId,
      },
    }));
  };

  const validateResponses = (): boolean => {
    if (!selectedSurvey) return false;

    const requiredQuestions = selectedSurvey.questions.filter((q) => q.is_required);

    for (const question of requiredQuestions) {
      const response = responses[question.id];
      if (!response || (!response.answer_text && !response.answer_option)) {
        Alert.alert(
          'Campo requerido',
          `Por favor responde: "${question.question_text}"`
        );
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async () => {
    if (!selectedSurvey || !validateResponses()) return;

    try {
      setSubmitting(true);
      console.log('📤 [SURVEYS] Enviando respuestas...');

      const responsesArray = Object.values(responses).map((response) => ({
        survey_id: selectedSurvey.id,
        user_id: user?.id,
        question_id: response.question_id,
        answer_text: response.answer_text || null,
        answer_option: response.answer_option || null,
        submitted_at: new Date().toISOString(),
      }));

      const { error } = await supabase
        .from('survey_responses')
        .insert(responsesArray);

      if (error) throw error;

      console.log('✅ [SURVEYS] Respuestas enviadas exitosamente');
      setCompletedSurveys((prev) => new Set([...prev, selectedSurvey.id]));
      setSuccessModalVisible(true);
      setSelectedSurvey(null);
      setResponses({});
    } catch (err: any) {
      console.error('❌ [SURVEYS] Error:', err);
      Alert.alert('Error', 'No se pudieron enviar las respuestas');
    } finally {
      setSubmitting(false);
    }
  };

  const renderQuestion = (question: Question, index: number) => {
    const response = responses[question.id];

    return (
      <Card key={question.id} style={styles.questionCard}>
        <Card.Content>
          {/* Question Number & Text */}
          <View style={styles.questionHeader}>
            <View style={styles.questionNumber}>
              <Text style={styles.questionNumberText}>{index + 1}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.questionText}>{question.question_text}</Text>
              {question.is_required && (
                <Chip
                  mode="flat"
                  style={styles.requiredChip}
                  textStyle={styles.requiredChipText}
                >
                  Requerida
                </Chip>
              )}
            </View>
          </View>

          {/* Answer Input */}
          {question.question_type === 'text' && (
            <TextInput
              style={styles.textInput}
              multiline
              numberOfLines={4}
              placeholder="Escribe tu respuesta aquí..."
              placeholderTextColor={colorTokens.textMuted}
              value={response?.answer_text || ''}
              onChangeText={(text) =>
                handleResponseChange(question.id, { answer_text: text })
              }
            />
          )}

          {question.question_type === 'rating' && (
            <View style={styles.ratingContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() =>
                    handleResponseChange(question.id, {
                      answer_option: star.toString(),
                    })
                  }
                >
                  <MaterialCommunityIcons
                    name={
                      response?.answer_option && parseInt(response.answer_option) >= star
                        ? 'star'
                        : 'star-outline'
                    }
                    size={40}
                    color={colorTokens.brand}
                  />
                </TouchableOpacity>
              ))}
            </View>
          )}

          {question.question_type === 'yes_no' && (
            <RadioButton.Group
              onValueChange={(value) =>
                handleResponseChange(question.id, { answer_option: value })
              }
              value={response?.answer_option || ''}
            >
              <View style={styles.radioRow}>
                <TouchableOpacity
                  style={styles.radioOption}
                  onPress={() =>
                    handleResponseChange(question.id, { answer_option: 'Sí' })
                  }
                >
                  <RadioButton.Android
                    value="Sí"
                    color={colorTokens.brand}
                    uncheckedColor={colorTokens.textSecondary}
                  />
                  <Text style={styles.radioLabel}>Sí</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.radioOption}
                  onPress={() =>
                    handleResponseChange(question.id, { answer_option: 'No' })
                  }
                >
                  <RadioButton.Android
                    value="No"
                    color={colorTokens.brand}
                    uncheckedColor={colorTokens.textSecondary}
                  />
                  <Text style={styles.radioLabel}>No</Text>
                </TouchableOpacity>
              </View>
            </RadioButton.Group>
          )}

          {question.question_type === 'multiple_choice' && question.options && (
            <RadioButton.Group
              onValueChange={(value) =>
                handleResponseChange(question.id, { answer_option: value })
              }
              value={response?.answer_option || ''}
            >
              {question.options.map((option, idx) => (
                <TouchableOpacity
                  key={idx}
                  style={styles.radioOption}
                  onPress={() =>
                    handleResponseChange(question.id, { answer_option: option })
                  }
                >
                  <RadioButton.Android
                    value={option}
                    color={colorTokens.brand}
                    uncheckedColor={colorTokens.textSecondary}
                  />
                  <Text style={styles.radioLabel}>{option}</Text>
                </TouchableOpacity>
              ))}
            </RadioButton.Group>
          )}
        </Card.Content>
      </Card>
    );
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colorTokens.brand} />
        <Text style={styles.loadingText}>Cargando encuestas...</Text>
      </View>
    );
  }

  // Vista de formulario de encuesta
  if (selectedSurvey) {
    const progress =
      (Object.keys(responses).length / selectedSurvey.questions.length) * 100;

    return (
      <>
        <ScrollView style={styles.container}>
          {/* Header */}
          <View style={styles.surveyHeader}>
            <IconButton
              icon="arrow-left"
              iconColor={colorTokens.textPrimary}
              size={24}
              onPress={() => setSelectedSurvey(null)}
            />
            <Text style={styles.surveyTitle}>{selectedSurvey.title}</Text>
          </View>

          {selectedSurvey.description && (
            <Text style={styles.surveyDescription}>
              {selectedSurvey.description}
            </Text>
          )}

          {/* Progress */}
          <View style={styles.progressContainer}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressText}>
                Progreso: {Object.keys(responses).length} de{' '}
                {selectedSurvey.questions.length}
              </Text>
              <Text style={styles.progressPercentage}>
                {Math.round(progress)}%
              </Text>
            </View>
            <ProgressBar
              progress={progress / 100}
              color={colorTokens.brand}
              style={styles.progressBar}
            />
          </View>

          {/* Questions */}
          {selectedSurvey.questions.map((question, index) =>
            renderQuestion(question, index)
          )}

          {/* Submit Button */}
          <View style={styles.buttonContainer}>
            <Button
              mode="outlined"
              onPress={() => setSelectedSurvey(null)}
              style={styles.cancelButton}
              textColor={colorTokens.textSecondary}
            >
              Cancelar
            </Button>
            <Button
              mode="contained"
              onPress={handleSubmit}
              loading={submitting}
              disabled={submitting}
              style={styles.submitButton}
              buttonColor={colorTokens.brand}
              textColor={colorTokens.black}
            >
              {submitting ? 'Enviando...' : 'Enviar'}
            </Button>
          </View>

          <View style={{ height: 32 }} />
        </ScrollView>

        {/* Success Modal */}
        <Modal
          visible={successModalVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setSuccessModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <MaterialCommunityIcons
                name="check-circle"
                size={64}
                color={colorTokens.success}
              />
              <Text style={styles.modalTitle}>
                ¡Gracias por tu participación!
              </Text>
              <Text style={styles.modalText}>
                Tus respuestas han sido enviadas exitosamente.
              </Text>
              <Button
                mode="contained"
                onPress={() => setSuccessModalVisible(false)}
                style={styles.modalButton}
                buttonColor={colorTokens.brand}
                textColor={colorTokens.black}
              >
                Cerrar
              </Button>
            </View>
          </View>
        </Modal>
      </>
    );
  }

  // Vista de lista de encuestas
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
      {/* Header */}
      <LinearGradient
        colors={[colorTokens.surfaceLevel2, colorTokens.black]}
        style={styles.header}
      >
        <MaterialCommunityIcons
          name="clipboard-text"
          size={48}
          color={colorTokens.brand}
        />
        <Text style={styles.title}>Encuestas Disponibles</Text>
        <Text style={styles.subtitle}>
          Ayúdanos a mejorar compartiendo tu opinión
        </Text>
      </LinearGradient>

      {/* Surveys List */}
      {surveys.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Card.Content style={styles.emptyContent}>
            <MaterialCommunityIcons
              name="clipboard-text-outline"
              size={64}
              color={colorTokens.textMuted}
            />
            <Text style={styles.emptyTitle}>Sin encuestas</Text>
            <Text style={styles.emptyText}>
              No hay encuestas disponibles en este momento
            </Text>
          </Card.Content>
        </Card>
      ) : (
        <View style={styles.surveysList}>
          {surveys.map((survey) => {
            const isCompleted = completedSurveys.has(survey.id);

            return (
              <Card key={survey.id} style={styles.surveyCard}>
                <LinearGradient
                  colors={[
                    `${colorTokens.brand}15`,
                    colorTokens.surfaceLevel2,
                  ]}
                  style={styles.cardGradient}
                >
                  <Card.Content>
                    <View style={styles.cardHeader}>
                      <MaterialCommunityIcons
                        name="clipboard-text"
                        size={32}
                        color={colorTokens.brand}
                      />
                      {isCompleted && (
                        <Chip
                          mode="flat"
                          icon="check-circle"
                          style={styles.completedChip}
                          textStyle={styles.completedChipText}
                        >
                          Completada
                        </Chip>
                      )}
                    </View>

                    <Text style={styles.surveyCardTitle}>{survey.title}</Text>

                    {survey.description && (
                      <Text
                        style={styles.surveyCardDescription}
                        numberOfLines={2}
                      >
                        {survey.description}
                      </Text>
                    )}

                    <Chip
                      mode="flat"
                      icon="calendar"
                      style={styles.dateChip}
                      textStyle={styles.dateChipText}
                    >
                      Hasta: {formatDateForDisplay(survey.end_date)}
                    </Chip>

                    <Button
                      mode="contained"
                      onPress={() => handleSelectSurvey(survey.id)}
                      disabled={isCompleted}
                      style={styles.respondButton}
                      buttonColor={
                        isCompleted ? colorTokens.textSecondary : colorTokens.brand
                      }
                      textColor={
                        isCompleted ? colorTokens.textPrimary : colorTokens.black
                      }
                    >
                      {isCompleted ? 'Ya Respondiste' : 'Responder Encuesta'}
                    </Button>
                  </Card.Content>
                </LinearGradient>
              </Card>
            );
          })}
        </View>
      )}

      <View style={{ height: 100 }} />
    </ScrollView>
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
    marginBottom: 24,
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
  },
  surveysList: {
    paddingHorizontal: 16,
  },
  surveyCard: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    borderWidth: 1,
    borderColor: `${colorTokens.brand}20`,
  },
  cardGradient: {
    borderRadius: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  surveyCardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colorTokens.textPrimary,
    marginBottom: 8,
  },
  surveyCardDescription: {
    fontSize: 14,
    color: colorTokens.textSecondary,
    marginBottom: 12,
    lineHeight: 20,
  },
  completedChip: {
    backgroundColor: `${colorTokens.success}15`,
  },
  completedChipText: {
    color: colorTokens.success,
    fontSize: 11,
    fontWeight: '600',
  },
  dateChip: {
    backgroundColor: `${colorTokens.info}15`,
    alignSelf: 'flex-start',
    marginBottom: 12,
  },
  dateChipText: {
    color: colorTokens.info,
    fontSize: 11,
    fontWeight: '600',
  },
  respondButton: {
    marginTop: 8,
  },
  emptyCard: {
    marginHorizontal: 16,
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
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
  },
  // Survey Form Styles
  surveyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 16,
  },
  surveyTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
    color: colorTokens.textPrimary,
    marginLeft: 8,
  },
  surveyDescription: {
    fontSize: 14,
    color: colorTokens.textSecondary,
    paddingHorizontal: 16,
    marginBottom: 16,
    lineHeight: 20,
  },
  progressContainer: {
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressText: {
    fontSize: 12,
    color: colorTokens.textSecondary,
    fontWeight: '600',
  },
  progressPercentage: {
    fontSize: 12,
    color: colorTokens.brand,
    fontWeight: '700',
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: `${colorTokens.brand}20`,
  },
  questionCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: `${colorTokens.brand}10`,
  },
  questionHeader: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 12,
  },
  questionNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colorTokens.brand,
    justifyContent: 'center',
    alignItems: 'center',
  },
  questionNumberText: {
    fontSize: 16,
    fontWeight: '900',
    color: colorTokens.black,
  },
  questionText: {
    fontSize: 16,
    fontWeight: '600',
    color: colorTokens.textPrimary,
    lineHeight: 22,
    marginBottom: 8,
  },
  requiredChip: {
    backgroundColor: `${colorTokens.danger}15`,
    alignSelf: 'flex-start',
  },
  requiredChipText: {
    color: colorTokens.danger,
    fontSize: 10,
    fontWeight: '600',
  },
  textInput: {
    backgroundColor: colorTokens.surfaceLevel3,
    borderRadius: 12,
    padding: 12,
    color: colorTokens.textPrimary,
    fontSize: 14,
    marginTop: 8,
    minHeight: 100,
    textAlignVertical: 'top',
  },
  ratingContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
  },
  radioRow: {
    flexDirection: 'row',
    gap: 24,
    marginTop: 8,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 4,
  },
  radioLabel: {
    fontSize: 14,
    color: colorTokens.textPrimary,
    marginLeft: 8,
  },
  buttonContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
    marginTop: 24,
  },
  cancelButton: {
    flex: 1,
    borderColor: colorTokens.textSecondary,
  },
  submitButton: {
    flex: 1,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: colorTokens.surfaceLevel2,
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    width: '100%',
    maxWidth: 400,
    borderWidth: 2,
    borderColor: colorTokens.brand,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colorTokens.textPrimary,
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  modalText: {
    fontSize: 14,
    color: colorTokens.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  modalButton: {
    minWidth: 120,
  },
});
