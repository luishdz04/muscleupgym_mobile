/**
 * dateUtils.ts - React Native Mobile
 * Utilidades para manejo de fechas con timezone México (America/Mexico_City)
 * La BD en Supabase está en UTC
 */

export const MEXICO_TIMEZONE = 'America/Mexico_City';

/**
 * Obtiene la fecha actual en México en formato YYYY-MM-DD.
 */
export const getTodayInMexico = (): string => {
  const now = new Date();
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: MEXICO_TIMEZONE,
  }).format(now);
};

/**
 * Función auxiliar para crear una fecha UTC de forma segura
 */
function createUtcDate(timestamp: string | null): Date | null {
  if (!timestamp || timestamp.trim() === '' || timestamp.startsWith('0000-00-00')) {
    return null;
  }

  let dateString = timestamp.trim();
  const hasTimezone = dateString.includes('Z') || dateString.indexOf('+') > 10 || dateString.indexOf('-', 10) > 10;

  if (!hasTimezone) {
    dateString = dateString.replace(' ', 'T') + 'Z';
  }

  const date = new Date(dateString);

  if (isNaN(date.getTime())) {
    console.error('Timestamp con formato inválido:', timestamp);
    return null;
  }

  return date;
}

/**
 * Formatea una fecha DATE de la BD para mostrar al usuario.
 */
export const formatDateForDisplay = (dateString: string): string => {
  if (!dateString) return 'Sin fecha';
  try {
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.toLocaleDateString('es-MX', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
  } catch {
    return 'Fecha inválida';
  }
};

/**
 * Formatea un timestamp UTC completo para mostrar en zona horaria México.
 */
export const formatTimestampForDisplay = (timestamp: string | null): string => {
  const utcDate = createUtcDate(timestamp);
  if (!utcDate) return 'Sin fecha';

  return new Intl.DateTimeFormat('es-MX', {
    timeZone: MEXICO_TIMEZONE,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(utcDate);
};

/**
 * Formatea un timestamp UTC solo con la fecha en zona horaria México.
 */
export const formatTimestampDateOnly = (timestamp: string | null): string => {
  const utcDate = createUtcDate(timestamp);
  if (!utcDate) return 'Sin fecha';

  return new Intl.DateTimeFormat('es-MX', {
    timeZone: MEXICO_TIMEZONE,
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(utcDate);
};

/**
 * Formatea un timestamp UTC en formato corto.
 */
export const formatTimestampShort = (timestamp: string | null): string => {
  const utcDate = createUtcDate(timestamp);
  if (!utcDate) return 'Sin fecha';

  return new Intl.DateTimeFormat('es-MX', {
    timeZone: MEXICO_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  }).format(utcDate);
};

/**
 * Formatea un timestamp UTC solo con la hora en zona horaria México.
 */
export const formatTimestampTimeOnly = (timestamp: string | null): string => {
  const utcDate = createUtcDate(timestamp);
  if (!utcDate) return 'Sin hora';

  return new Intl.DateTimeFormat('es-MX', {
    timeZone: MEXICO_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(utcDate);
};

/**
 * Calcula días entre dos fechas.
 */
export const daysBetween = (startDate: string, endDate: string): number => {
  const [year1, month1, day1] = startDate.split('-').map(Number);
  const [year2, month2, day2] = endDate.split('-').map(Number);
  const date1 = new Date(Date.UTC(year1, month1 - 1, day1));
  const date2 = new Date(Date.UTC(year2, month2 - 1, day2));
  const diffTime = date2.getTime() - date1.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

/**
 * Suma días a una fecha.
 */
export const addDaysToDate = (dateString: string, days: number): string => {
  const [year, month, day] = dateString.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + days);
  const newYear = date.getUTCFullYear();
  const newMonth = String(date.getUTCMonth() + 1).padStart(2, '0');
  const newDay = String(date.getUTCDate()).padStart(2, '0');
  return `${newYear}-${newMonth}-${newDay}`;
};

/**
 * Obtiene el timestamp actual en UTC para insertar en la base de datos.
 */
export const getCurrentTimestamp = (): string => {
  return new Date().toISOString();
};

/**
 * Calcula edad a partir de fecha de nacimiento
 */
export const calculateAge = (birthDate: string): number => {
  if (!birthDate) return 0;
  const today = new Date();
  const birth = new Date(birthDate);
  if (isNaN(birth.getTime())) return 0;
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return Math.max(0, age);
};

/**
 * Calcula días como miembro desde la fecha de registro
 */
export const calculateDaysAsMember = (registrationDate: string): number => {
  if (!registrationDate) return 0;
  const today = new Date();
  const registration = new Date(registrationDate);
  if (isNaN(registration.getTime())) return 0;
  const diffTime = today.getTime() - registration.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(0, diffDays);
};

/**
 * Calcula días restantes hasta una fecha YYYY-MM-DD usando UTC
 */
export const calculateDaysRemaining = (endDateString: string | null): number => {
  if (!endDateString) return 0;
  try {
    const today = new Date().toISOString().split('T')[0];
    const [yearToday, monthToday, dayToday] = today.split('-').map(Number);
    const [yearEnd, monthEnd, dayEnd] = endDateString.split('-').map(Number);

    const todayUTC = new Date(Date.UTC(yearToday, monthToday - 1, dayToday));
    const endUTC = new Date(Date.UTC(yearEnd, monthEnd - 1, dayEnd));

    const diff = endUTC.getTime() - todayUTC.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  } catch {
    return 0;
  }
};

/**
 * Formatea un precio en formato MXN.
 */
export const formatPrice = (price: number): string => {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
    minimumFractionDigits: 0,
  }).format(price);
};
