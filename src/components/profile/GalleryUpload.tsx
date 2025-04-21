import React, { useState, useRef } from 'react';
import { Upload, X, ImageIcon, Trash2, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { StorageError } from '@supabase/storage-js';
import { useAuth } from '@/context/auth';
import { cn } from '@/lib/utils';

interface GalleryUploadProps {
  onImagesUploaded: (urls: string[]) => void;
  currentImages?: string[];
  maxImages?: number;
}

export function GalleryUpload({ 
  onImagesUploaded, 
  currentImages = [], 
  maxImages = 6 
}: GalleryUploadProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [images, setImages] = useState<string[]>(currentImages || []);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Function to handle file upload
  const uploadFiles = async (files: FileList) => {
    if (!user?.id) {
      toast({
        title: 'Error',
        description: 'You must be logged in to upload images',
        variant: 'destructive',
      });
      return;
    }

    // Check if adding these files would exceed the maximum
    if (images.length + files.length > maxImages) {
      toast({
        title: 'Maximum images reached',
        description: `You can only upload a maximum of ${maxImages} images. Please remove some existing images first.`,
        variant: 'destructive',
      });
      return;
    }

    setUploading(true);

    try {
      const newImageUrls: string[] = [];
      const failedUploads: string[] = [];
      const errorMessages: { [key: string]: string } = {};

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Validate file type
        if (!file.type.startsWith('image/')) {
          toast({
            title: 'Invalid file type',
            description: `${file.name} is not a supported image file. Please use JPG, PNG, or GIF formats.`,
            variant: 'destructive',
          });
          failedUploads.push(file.name);
          errorMessages[file.name] = 'Invalid file type';
          continue;
        }

        // Validate file size (5MB limit)
        if (file.size > 5 * 1024 * 1024) {
          toast({
            title: 'File too large',
            description: `${file.name} exceeds the 5MB limit. Please resize the image or choose a smaller file.`,
            variant: 'destructive',
          });
          failedUploads.push(file.name);
          errorMessages[file.name] = 'File size over 5MB limit';
          continue;
        }

        // Create a unique file name
        const fileExt = file.name.split('.').pop();
        const fileName = `${user.id}_gallery_${Date.now()}_${Math.floor(Math.random() * 1000)}.${fileExt}`;
        const filePath = `${user.id}/gallery/${fileName}`;

        try {
          // Upload to Supabase Storage
          const { data, error } = await supabase.storage
            .from('profiles')
            .upload(filePath, file, {
              cacheControl: '3600',
              upsert: true
            });

          if (error) {
            console.error('Error uploading image:', error);
            let errorMsg = 'Upload failed';
            
            // Cast to StorageError and use appropriate properties
            const storageError = error as StorageError;
            const errorCode = (storageError as any).statusCode || (storageError as any).status || 0;
            
            if (errorCode === 413) {
              errorMsg = 'File too large for server';
            } else if (errorCode === 415) {
              errorMsg = 'Unsupported file format';
            } else if (storageError.message) {
              errorMsg = storageError.message;
            }
            
            failedUploads.push(file.name);
            errorMessages[file.name] = errorMsg;
            continue;
          }

          // Get the public URL
          const { data: urlData } = supabase.storage
            .from('profiles')
            .getPublicUrl(filePath);

          if (urlData.publicUrl) {
            newImageUrls.push(urlData.publicUrl);
          } else {
            failedUploads.push(file.name);
            errorMessages[file.name] = 'Failed to get public URL';
          }
        } catch (uploadError) {
          console.error(`Error uploading ${file.name}:`, uploadError);
          failedUploads.push(file.name);
          errorMessages[file.name] = 'Upload failed unexpectedly';
        }
      }

      // Update state with new images
      const updatedImages = [...images, ...newImageUrls];
      setImages(updatedImages);
      
      // Call callback with updated URLs
      if (newImageUrls.length > 0) {
        onImagesUploaded(updatedImages);
      }

      // Show appropriate toast messages
      if (newImageUrls.length > 0) {
        toast({
          title: 'Images uploaded',
          description: `Successfully uploaded ${newImageUrls.length} image${newImageUrls.length !== 1 ? 's' : ''}`,
        });
      }
      
      if (failedUploads.length > 0) {
        // Show detailed error message for failed uploads
        toast({
          title: `${failedUploads.length} image${failedUploads.length !== 1 ? 's' : ''} failed to upload`,
          description: failedUploads.length <= 3 
            ? failedUploads.map(name => `${name}: ${errorMessages[name]}`).join('\n')
            : `Some images couldn't be uploaded due to size or format issues. Please try with smaller images or different formats.`,
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error in upload process:', error);
      toast({
        title: 'Upload failed',
        description: error instanceof Error 
          ? error.message 
          : 'Failed to upload images. Please check your connection and try again.',
        variant: 'destructive',
      });
    } finally {
      setUploading(false);
    }
  };

  // Handle file input change
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      uploadFiles(e.target.files);
    }
  };

  // Trigger file dialog when clicking on the upload area
  const handleClickUpload = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Handle drag and drop
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOverIndex(null);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      uploadFiles(e.dataTransfer.files);
    }
  };

  // Handle removing an image
  const handleRemoveImage = (index: number) => {
    const newImages = [...images];
    newImages.splice(index, 1);
    setImages(newImages);
    onImagesUploaded(newImages);
  };

  // Calculate empty slots based on max images
  const emptySlots = Math.max(0, maxImages - images.length);

  return (
    <div className="space-y-4">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        multiple
        className="hidden"
        disabled={uploading || images.length >= maxImages}
        aria-label="Upload gallery images"
      />

      {/* Gallery grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {/* Existing images */}
        {images.map((url, index) => (
          <div
            key={`${url}_${index}`}
            className={cn(
              "relative aspect-square bg-gray-100 rounded-md overflow-hidden border border-gray-200",
              dragOverIndex === index ? "ring-2 ring-blue-500" : ""
            )}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverIndex(index);
            }}
            onDragLeave={() => setDragOverIndex(null)}
            onDrop={handleDrop}
          >
            <img
              src={url}
              alt={`Gallery image ${index + 1}`}
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => handleRemoveImage(index)}
              className="absolute top-2 right-2 bg-black bg-opacity-70 text-white rounded-full p-1.5 hover:bg-opacity-90 transition-colors"
              aria-label={`Remove image ${index + 1}`}
              title={`Remove image ${index + 1}`}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}

        {/* Empty slots */}
        {emptySlots > 0 && (
          <div
            className={cn(
              "aspect-square bg-gray-50 rounded-md border-2 border-dashed border-gray-200 flex flex-col items-center justify-center p-4 transition-colors cursor-pointer hover:bg-gray-100",
              dragOverIndex === images.length ? "ring-2 ring-blue-500 bg-blue-50" : "",
              uploading ? "opacity-70 pointer-events-none" : ""
            )}
            onClick={handleClickUpload}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverIndex(images.length);
            }}
            onDragLeave={() => setDragOverIndex(null)}
            onDrop={handleDrop}
          >
            <div className="flex flex-col items-center text-center">
              <Upload className="h-8 w-8 mb-2 text-gray-400" />
              <p className="text-sm font-medium text-gray-700">
                {uploading ? 'Uploading...' : 'Add Image'}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {emptySlots} slot{emptySlots !== 1 ? 's' : ''} remaining
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Status and actions */}
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-500">
          {images.length} of {maxImages} images
        </p>
        
        <div className="flex gap-2">
          {images.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={() => {
                setImages([]);
                onImagesUploaded([]);
              }}
              className="flex items-center hover:bg-red-600 hover:text-white hover:border-red-600 transition-colors"
            >
              <Trash2 className="h-4 w-4 mr-1" />
              Clear All
            </Button>
          )}
          
          {images.length < maxImages && (
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={handleClickUpload}
              disabled={uploading}
              className="flex items-center"
            >
              <PlusCircle className="h-4 w-4 mr-1" />
              Add Photo
            </Button>
          )}
        </div>
      </div>
    </div>
  );
} 