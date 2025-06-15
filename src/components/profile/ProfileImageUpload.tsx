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
        description: 'Please upload a valid image file (JPG, PNG, or GIF)',
        variant: 'destructive'
      });
      return;
    }

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: 'File too large',
        description: 'Image size should be less than 5MB. Please resize your image or select a different one.',
        variant: 'destructive'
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
        onImageUploaded(publicUrlData.publicUrl);
        toast({
          title: 'Success',
          description: 'Profile image uploaded successfully',
        });
      }
    } catch (error) {
      console.error('Error uploading image:', error);
      
      // Provide more specific error messages based on error types
      let errorMessage = 'Could not upload image. Please try again.';
      
      if (error instanceof Error) {
        const err = error as any;
        
        if (err.statusCode === 413) {
          errorMessage = 'Image is too large for the server to process. Please use a smaller image (under 5MB).';
        } else if (err.statusCode === 415) {
          errorMessage = 'Unsupported file type. Please use JPG, PNG, or GIF formats.';
        } else if (err.statusCode === 403) {
          errorMessage = 'Permission denied. Please log out and log back in.';
        } else if (err.message) {
          errorMessage = err.message;
        }
      }
      
      toast({
        title: 'Upload failed',
        description: errorMessage,
        variant: 'destructive'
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