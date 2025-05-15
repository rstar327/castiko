import { supabase } from '@/integrations/supabase/client';

/**
 * Upload a file to Supabase Storage using the storage-upload Edge Function
 * 
 * @param file The file to upload
 * @param progressCallback Optional callback to track upload progress
 * @returns The uploaded file data including the public URL
 */
export async function uploadFileViaFunction(
  file: File,
  progressCallback?: (progress: number) => void
): Promise<{ publicUrl: string; fileName: string; fileType: string; fileSize: number }> {
  try {
    if (!file) {
      throw new Error('No file provided');
    }

    // Create FormData object to send the file
    const formData = new FormData();
    formData.append('file', file);

    // Show initial progress
    if (progressCallback) {
      progressCallback(0);
    }

    // Call the Supabase Edge Function for upload
    const { data, error } = await supabase.functions.invoke('storage-upload', {
      body: formData,
      // Not using the standard JSON body approach since we're sending FormData
      headers: {
        // Don't set Content-Type here, it will be set automatically with boundary for FormData
      },
    });

    // Show completion
    if (progressCallback) {
      progressCallback(100);
    }

    if (error) {
      console.error('Error uploading file via function:', error);
      throw new Error(error.message || 'Failed to upload file');
    }

    if (!data || !data.success) {
      throw new Error(data?.error || 'Unknown error during file upload');
    }

    return {
      publicUrl: data.data.publicUrl,
      fileName: data.data.fileName,
      fileType: data.data.fileType,
      fileSize: data.data.fileSize
    };
  } catch (err) {
    console.error('Unexpected error in uploadFileViaFunction:', err);
    throw err;
  }
}

/**
 * Upload multiple files to Supabase Storage using the storage-upload Edge Function
 * 
 * @param files Array of files to upload
 * @param progressCallback Optional callback to track overall upload progress
 * @returns Array of uploaded file data
 */
export async function uploadMultipleFilesViaFunction(
  files: File[],
  progressCallback?: (progress: number) => void
): Promise<Array<{ publicUrl: string; fileName: string; fileType: string; fileSize: number }>> {
  if (!files || files.length === 0) {
    throw new Error('No files provided');
  }

  // Show initial progress
  if (progressCallback) {
    progressCallback(0);
  }

  try {
    const results = [];
    
    // Upload each file with individual progress calculation
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      const result = await uploadFileViaFunction(file, (progress) => {
        // Calculate overall progress across all files
        if (progressCallback) {
          const overallProgress = Math.floor((i * 100 + progress) / files.length);
          progressCallback(overallProgress);
        }
      });
      
      results.push(result);
    }
    
    // Ensure 100% progress shown at the end
    if (progressCallback) {
      progressCallback(100);
    }
    
    return results;
  } catch (err) {
    console.error('Error uploading multiple files:', err);
    throw err;
  }
} 