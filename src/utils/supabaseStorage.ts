import { supabase } from '../lib/supabase';
import { File, Directory, Paths } from 'expo-file-system/next';

/**
 * Descarga un archivo de Supabase Storage y lo guarda localmente
 * (Similar a downloadFileFromStorage del proyecto web pero para móvil)
 * @param filePath - Ruta del archivo (ej: "userId/contrato-enterprise-complete-timestamp.pdf")
 * @param bucket - Nombre del bucket (default: 'user-files')
 * @returns URI local del archivo descargado o null si hay error
 */
export async function downloadFileFromStorage(
  filePath: string | null | undefined,
  bucket: string = 'user-files'
): Promise<string | null> {
  if (!filePath) {
    console.log('⚠️ [STORAGE] No se proporcionó filePath');
    return null;
  }

  try {
    // Extraer solo el path si es una URL completa
    let cleanPath = filePath;
    if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
      const urlParts = filePath.split(`/storage/v1/object/public/${bucket}/`);
      if (urlParts.length > 1) {
        cleanPath = urlParts[1];
      } else {
        // Intentar otro formato
        const altParts = filePath.split(`/${bucket}/`);
        if (altParts.length > 1) {
          cleanPath = altParts[1];
        }
      }
    }

    console.log('📥 [STORAGE] Descargando archivo:', cleanPath);

    // Obtener la URL pública
    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(cleanPath);

    if (!urlData?.publicUrl) {
      console.error('❌ [STORAGE] No se pudo obtener URL');
      return null;
    }

    const downloadUrl = urlData.publicUrl;
    console.log('🔗 [STORAGE] URL de descarga:', downloadUrl);

    // Crear directorio de PDFs en cache si no existe
    const pdfDirectory = new Directory(Paths.cache, 'pdfs');

    if (!pdfDirectory.exists) {
      await pdfDirectory.create();
      console.log('📁 [STORAGE] Directorio creado:', pdfDirectory.uri);
    } else {
      console.log('📁 [STORAGE] Usando directorio existente:', pdfDirectory.uri);
    }

    // Obtener nombre del archivo
    const fileName = cleanPath.split('/').pop() || 'contrato.pdf';

    // Descargar usando la nueva API
    console.log('💾 [STORAGE] Descargando:', fileName);

    const downloadedFile = await File.downloadFileAsync(
      downloadUrl,
      pdfDirectory,
      { idempotent: true } // Sobrescribir si existe
    );

    if (downloadedFile.exists) {
      console.log('✅ [STORAGE] Archivo descargado en:', downloadedFile.uri);
      return downloadedFile.uri;
    } else {
      console.error('❌ [STORAGE] El archivo no se descargó correctamente');
      return null;
    }
  } catch (error) {
    console.error('❌ [STORAGE] Error procesando archivo:', error);
    return null;
  }
}

/**
 * Obtiene la URL pública de un archivo en Supabase Storage
 * @param filePath - Ruta del archivo (ej: "userId/contrato-enterprise-complete-timestamp.pdf")
 * @param bucket - Nombre del bucket (default: 'user-files')
 * @returns URL pública del archivo o null si hay error
 */
export async function getPublicFileUrl(
  filePath: string | null | undefined,
  bucket: string = 'user-files'
): Promise<string | null> {
  if (!filePath) {
    console.log('⚠️ [STORAGE] No se proporcionó filePath');
    return null;
  }

  try {
    // Si ya es una URL completa, verificar si es válida
    if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
      console.log('📄 [STORAGE] URL completa detectada:', filePath);

      // Verificar si el archivo existe haciendo un HEAD request
      try {
        const response = await fetch(filePath, { method: 'HEAD' });
        if (response.ok) {
          console.log('✅ [STORAGE] URL válida');
          return filePath;
        } else {
          console.log('❌ [STORAGE] URL retorna error:', response.status);
          // Intentar regenerar la URL desde Storage
          return await regeneratePublicUrl(filePath, bucket);
        }
      } catch (error) {
        console.log('❌ [STORAGE] Error verificando URL:', error);
        return await regeneratePublicUrl(filePath, bucket);
      }
    }

    // Si es solo el path, obtener URL pública
    console.log('📁 [STORAGE] Obteniendo URL pública para:', filePath);
    const { data } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    if (data?.publicUrl) {
      console.log('✅ [STORAGE] URL pública generada:', data.publicUrl);
      return data.publicUrl;
    }

    console.log('❌ [STORAGE] No se pudo generar URL pública');
    return null;
  } catch (error) {
    console.error('❌ [STORAGE] Error obteniendo URL:', error);
    return null;
  }
}

/**
 * Intenta regenerar la URL pública desde el path del Storage
 */
async function regeneratePublicUrl(
  fullUrl: string,
  bucket: string = 'user-files'
): Promise<string | null> {
  try {
    // Extraer el path del archivo desde la URL completa
    // Ejemplo: https://abc.supabase.co/storage/v1/object/public/user-files/userId/file.pdf
    // Extraemos: userId/file.pdf
    const urlParts = fullUrl.split('/storage/v1/object/public/' + bucket + '/');
    if (urlParts.length > 1) {
      const filePath = urlParts[1];
      console.log('🔄 [STORAGE] Regenerando URL desde path:', filePath);

      const { data } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      if (data?.publicUrl) {
        console.log('✅ [STORAGE] URL regenerada:', data.publicUrl);
        return data.publicUrl;
      }
    }
  } catch (error) {
    console.error('❌ [STORAGE] Error regenerando URL:', error);
  }

  return null;
}

/**
 * Lista archivos en un directorio de Storage
 * @param userId - ID del usuario
 * @param bucket - Nombre del bucket
 */
export async function listUserFiles(
  userId: string,
  bucket: string = 'user-files'
): Promise<any[]> {
  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .list(userId, {
        limit: 100,
        sortBy: { column: 'updated_at', order: 'desc' }
      });

    if (error) {
      console.error('❌ [STORAGE] Error listando archivos:', error);
      return [];
    }

    console.log(`✅ [STORAGE] ${data?.length || 0} archivos encontrados para usuario ${userId}`);
    return data || [];
  } catch (error) {
    console.error('❌ [STORAGE] Error listando archivos:', error);
    return [];
  }
}

/**
 * Busca y descarga el archivo de contrato más reciente de un usuario
 * @param userId - ID del usuario
 */
export async function findLatestContract(userId: string): Promise<string | null> {
  try {
    const files = await listUserFiles(userId);

    // Buscar archivos que empiecen con "contrato-"
    const contractFiles = files.filter(file =>
      file.name.startsWith('contrato-') && file.name.endsWith('.pdf')
    );

    if (contractFiles.length === 0) {
      console.log('⚠️ [STORAGE] No se encontraron contratos para usuario:', userId);
      return null;
    }

    // Tomar el más reciente (ya están ordenados por updated_at desc)
    const latestContract = contractFiles[0];
    const filePath = `${userId}/${latestContract.name}`;

    console.log('📄 [STORAGE] Contrato más reciente encontrado:', filePath);

    // Descargar el archivo localmente
    return await downloadFileFromStorage(filePath);
  } catch (error) {
    console.error('❌ [STORAGE] Error buscando contrato:', error);
    return null;
  }
}
