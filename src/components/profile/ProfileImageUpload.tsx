import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Button } from '@/components/ui/button';
import { Upload, X, Image as ImageIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/auth';

interface ProfileImageUploadProps {
  onImageUploaded: (url: string) => void;
  currentImage?: string | null;
}

export function ProfileImageUpload({ onImageUploaded, currentImage }: ProfileImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentImage ?? null);
  const { toast } = useToast();
  const { user } = useAuth();

  // Update preview when currentImage changes
  React.useEffect(() => {
    setPreviewUrl(currentImage ?? null);
  }, [currentImage]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (!user?.id) {
      toast({
        title: 'Error',
        description: 'User not authenticated. Please log in again.',
        variant: 'destructive'
      });
      return;
    }

    // Get the first file
    const file = acceptedFiles[0];
    if (!file) return;

    // Check file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: 'Invalid file type',
        description: 'Please upload a valid image file (JPG, PNG, or GIF). The selected file is not an image.',
        variant: 'destructive',
        duration: 5000,
      });
      return;
    }

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      const fileSizeMB = (file.size / (1024 * 1024)).toFixed(1);
      toast({
        title: 'File size exceeded',
        description: `Your image (${fileSizeMB}MB) is too large. Please use an image smaller than 5MB or compress your image and try again.`,
        variant: 'destructive',
        duration: 6000,
      });
      return;
    }

    // Check if file is corrupted or empty
    if (file.size === 0) {
      toast({
        title: 'Invalid file',
        description: 'The selected file appears to be empty or corrupted. Please choose a different image.',
        variant: 'destructive',
        duration: 5000,
      });
      return;
    }

    // Check for very small files that might not be valid images
    if (file.size < 1024) { // Less than 1KB
      toast({
        title: 'File too small',
        description: 'The selected file is too small to be a valid image. Please choose a different image.',
        variant: 'destructive',
        duration: 5000,
      });
      return;
    }

    try {
      setIsUploading(true);

      // Create a preview
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);

      // Upload to Supabase Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}-profile-${Date.now()}.${fileExt}`;
      const filePath = `${user.id}/profile/${fileName}`;

      const { data, error } = await supabase.storage
        .from('profiles')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true
        });

      if (error) {
        throw error;
      }

      // Get the public URL
      const { data: publicUrlData } = supabase.storage
        .from('profiles')
        .getPublicUrl(filePath);

      if (publicUrlData.publicUrl) {
        // Verify the URL is accessible (optional check)
        try {
          const response = await fetch(publicUrlData.publicUrl, { method: 'HEAD' });
          if (!response.ok) {
            throw new Error('Uploaded image is not accessible');
          }
        } catch (urlError) {
          console.warn('Could not verify image URL accessibility:', urlError);
          // Continue anyway as the upload succeeded
        }

        onImageUploaded(publicUrlData.publicUrl);
        toast({
          title: 'Success',
          description: 'Profile image uploaded successfully',
          duration: 3000,
        });
      } else {
        throw new Error('Failed to generate public URL for uploaded image');
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      
      // Provide more specific error messages based on error types
      let errorTitle = 'Upload failed';
      let errorMessage = 'Could not upload image. Please try again.';
      
      if (error instanceof Error) {
        const err = error as any;
        
        // Handle specific Supabase storage errors
        if (err.statusCode === 413 || err.message?.includes('payload too large') || err.message?.includes('file too large')) {
          errorTitle = 'File size exceeded';
          errorMessage = 'Your image is too large to upload. Please use an image smaller than 5MB or compress your image and try again.';
        } else if (err.statusCode === 415 || err.message?.includes('unsupported media type')) {
          errorTitle = 'Unsupported file type';
          errorMessage = 'This file type is not supported. Please use JPG, PNG, or GIF formats only.';
        } else if (err.statusCode === 403 || err.message?.includes('permission') || err.message?.includes('unauthorized')) {
          errorTitle = 'Permission denied';
          errorMessage = 'You do not have permission to upload images. Please log out and log back in, then try again.';
        } else if (err.statusCode === 429 || err.message?.includes('rate limit')) {
          errorTitle = 'Too many requests';
          errorMessage = 'You are uploading too frequently. Please wait a moment and try again.';
        } else if (err.statusCode === 507 || err.message?.includes('storage') || err.message?.includes('quota')) {
          errorTitle = 'Storage limit reached';
          errorMessage = 'Storage limit has been reached. Please contact support for assistance.';
        } else if (err.message?.includes('network') || err.message?.includes('connection')) {
          errorTitle = 'Network error';
          errorMessage = 'Network connection failed. Please check your internet connection and try again.';
        } else if (err.message?.includes('timeout')) {
          errorTitle = 'Upload timeout';
          errorMessage = 'Upload took too long to complete. Please try again with a smaller image.';
        } else if (err.message) {
          // Use the actual error message if it's descriptive
          errorMessage = err.message;
        }
      } else {
        // Handle non-Error objects
        errorTitle = 'Unexpected error';
        errorMessage = 'An unexpected error occurred during upload. Please try again or contact support if the problem persists.';
      }
      
      // Additional check for file size based on the actual file
      if (file && file.size > 5 * 1024 * 1024) {
        errorTitle = 'File size exceeded';
        errorMessage = `Your image (${(file.size / (1024 * 1024)).toFixed(1)}MB) exceeds the 5MB limit. Please compress your image or choose a smaller file.`;
      }
      
      // Log detailed error for debugging
      console.error('Detailed upload error:', {
        error,
        fileName: file?.name,
        fileSize: file?.size,
        fileType: file?.type,
        timestamp: new Date().toISOString()
      });
      
      toast({
        title: errorTitle,
        description: errorMessage,
        variant: 'destructive',
        duration: 6000, // Show error messages longer for better visibility
      });
      
      // Reset preview if upload fails
      setPreviewUrl(currentImage ?? null);
    } finally {
      setIsUploading(false);
    }
  }, [user, toast, onImageUploaded, currentImage]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.png', '.jpg', '.jpeg', '.gif']
    },
    maxFiles: 1,
    disabled: isUploading
  });

  const removeImage = () => {
    setPreviewUrl(null);
    onImageUploaded('');
    toast({
      title: 'Image removed',
      description: 'Profile image has been removed successfully',
    });
  };

  return (
    <div className="w-full">
      {previewUrl ? (
        <div className="space-y-4">
          {/* Current Image Display */}
          <div className="relative w-48 h-48 mx-auto rounded-full overflow-hidden border-2 border-primary">
            <img 
              src={previewUrl} 
              alt="Profile" 
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={removeImage}
              className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors shadow-lg"
              aria-label="Remove image"
              title="Remove image"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          
          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2 justify-center">
            <Button
              type="button"
              variant="outline"
              className="text-sm"
              disabled={isUploading}
              {...getRootProps()}
            >
              <Upload className="h-4 w-4 mr-2" />
              Change Image
            </Button>
            <Button
              type="button"
              variant="outline"
              className="text-sm text-red-600 border-red-200 hover:bg-red-50 hover:border-red-300"
              onClick={removeImage}
              disabled={isUploading}
            >
              <X className="h-4 w-4 mr-2" />
              Remove Image
            </Button>
          </div>
          
          {/* Hidden file input for change image */}
          <input {...getInputProps()} />
        </div>
      ) : (
        <div className="space-y-4">
          {/* Upload Area */}
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
              isDragActive ? 'border-primary bg-primary/5' : 'border-gray-300 hover:border-primary hover:bg-gray-50'
            }`}
          >
            <input {...getInputProps()} />
            <div className="flex flex-col items-center space-y-2">
              <div className="p-3 bg-primary/10 rounded-full">
                <Upload className="h-6 w-6 text-primary" />
              </div>
              <p className="text-sm font-medium">
                {isDragActive ? 'Drop the image here' : 'Drag & drop an image or click to browse'}
              </p>
              <p className="text-xs text-gray-500">Supports: JPG, PNG, GIF (Max: 5MB)</p>
            </div>
          </div>

          {/* Select Button */}
          <div className="text-center">
            <Button
              type="button"
              variant="outline"
              className="text-sm"
              disabled={isUploading}
              {...getRootProps()}
            >
              <ImageIcon className="h-4 w-4 mr-2" />
              Select Image
            </Button>
          </div>
        </div>
      )}

      {isUploading && (
        <div className="mt-3 text-center">
          <div className="inline-flex items-center space-x-2 text-sm text-gray-500">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
            <span>Uploading image...</span>
          </div>
        </div>
      )}
    </div>
  );
} 