import React, { useState, useRef } from 'react';
import { uploadFileViaFunction, uploadMultipleFilesViaFunction } from '@/utils/supabase-storage-upload';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { Upload, X, Check, Image, File, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface FileUploaderProps {
  /** Allow multiple files to be uploaded */
  multiple?: boolean;
  /** Maximum number of files that can be uploaded */
  maxFiles?: number;
  /** Maximum file size in MB */
  maxSizeMB?: number;
  /** Accepted file types (e.g., ['image/*', '.pdf']) */
  accept?: string;
  /** Callback function called when files are successfully uploaded */
  onUploadComplete?: (files: Array<{ publicUrl: string; fileName: string; fileType: string; fileSize: number }>) => void;
  /** Custom class for the component */
  className?: string;
  /** Button label text */
  buttonText?: string;
  /** Drop zone text */
  dropzoneText?: string;
}

export function FileUploader({
  multiple = false,
  maxFiles = 5,
  maxSizeMB = 10,
  accept = 'image/*,video/*,.pdf',
  onUploadComplete,
  className,
  buttonText = 'Select File',
  dropzoneText = 'or drop files here'
}: FileUploaderProps) {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ publicUrl: string; fileName: string; fileType: string; fileSize: number }>>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Convert MB to bytes
  const maxSizeBytes = maxSizeMB * 1024 * 1024;

  // Check if a file is an image
  const isImageFile = (file: File) => file.type.startsWith('image/');

  // Format file size for display
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const selectedFiles = Array.from(e.target.files || []);

    // Check number of files
    if (multiple && selectedFiles.length > maxFiles) {
      setError(`You can only upload up to ${maxFiles} files at once.`);
      return;
    }

    // Check file sizes
    const oversizedFiles = selectedFiles.filter(file => file.size > maxSizeBytes);
    if (oversizedFiles.length > 0) {
      setError(`Some files exceed the maximum size of ${maxSizeMB}MB.`);
      return;
    }

    setFiles(multiple ? selectedFiles : selectedFiles.slice(0, 1));
  };

  // Handle drag and drop
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setError(null);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFiles = Array.from(e.dataTransfer.files);

      // Check number of files
      if (multiple && droppedFiles.length > maxFiles) {
        setError(`You can only upload up to ${maxFiles} files at once.`);
        return;
      }

      // Check file sizes
      const oversizedFiles = droppedFiles.filter(file => file.size > maxSizeBytes);
      if (oversizedFiles.length > 0) {
        setError(`Some files exceed the maximum size of ${maxSizeMB}MB.`);
        return;
      }

      setFiles(multiple ? droppedFiles : droppedFiles.slice(0, 1));
    }
  };

  // Prevent default behavior for drag events
  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  // Remove a file from the list
  const removeFile = (indexToRemove: number) => {
    setFiles(files.filter((_, index) => index !== indexToRemove));
  };

  // Handle file upload
  const handleUpload = async () => {
    if (files.length === 0) {
      setError('Please select a file to upload.');
      return;
    }

    try {
      setUploading(true);
      setError(null);
      setUploadProgress(0);

      let result;
      if (multiple) {
        result = await uploadMultipleFilesViaFunction(files, (progress) => {
          setUploadProgress(progress);
        });
      } else {
        result = await uploadFileViaFunction(files[0], (progress) => {
          setUploadProgress(progress);
        });
        result = [result]; // Wrap single result in array for consistent handling
      }

      setUploadedFiles(result);
      setFiles([]); // Clear selected files
      toast.success(`Successfully uploaded ${result.length} file(s).`);

      // Call the callback with the uploaded files
      if (onUploadComplete) {
        onUploadComplete(result);
      }
    } catch (err) {
      console.error('Upload error:', err);
      setError((err as Error)?.message || 'Failed to upload file(s).');
      toast.error('Upload failed. Please try again.');
    } finally {
      setUploading(false);
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className={cn("w-full space-y-4", className)}>
      {/* Dropzone */}
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        className={cn(
          "border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors",
          "hover:bg-gray-50 dark:hover:bg-gray-900",
          uploading ? "pointer-events-none opacity-60" : "",
          files.length > 0 ? "border-gray-300" : "border-gray-200"
        )}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          multiple={multiple}
          accept={accept}
          disabled={uploading}
          aria-label={`Upload ${multiple ? 'files' : 'file'}`}
        />
        <div className="flex flex-col items-center justify-center space-y-2">
          <Upload className="h-10 w-10 text-gray-400" />
          <p className="text-base font-medium">{buttonText}</p>
          <p className="text-sm text-gray-500">{dropzoneText}</p>
          <p className="text-xs text-gray-400">
            Max file size: {maxSizeMB}MB {multiple && `(up to ${maxFiles} files)`}
          </p>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-center p-4 text-sm text-red-800 border border-red-200 rounded-lg bg-red-50">
          <AlertCircle className="w-5 h-5 mr-2 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {/* File list */}
      {files.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">Selected files:</p>
          {files.map((file, index) => (
            <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center space-x-3">
                {isImageFile(file) ? (
                  <Image className="w-5 h-5 text-blue-600" />
                ) : (
                  <File className="w-5 h-5 text-purple-600" />
                )}
                <div className="flex flex-col">
                  <span className="text-sm font-medium truncate max-w-[200px]">{file.name}</span>
                  <span className="text-xs text-gray-500">{formatFileSize(file.size)}</span>
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  removeFile(index);
                }}
                className="p-1 rounded-full hover:bg-gray-200"
                disabled={uploading}
                aria-label={`Remove file ${file.name}`}
              >
                <X className="w-4 h-4 text-gray-500" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Upload progress */}
      {uploading && (
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Uploading...</span>
            <span>{uploadProgress}%</span>
          </div>
          <Progress value={uploadProgress} className="w-full" />
        </div>
      )}

      {/* Upload button */}
      {files.length > 0 && (
        <Button
          onClick={handleUpload}
          disabled={uploading || files.length === 0}
          className="w-full"
        >
          {uploading ? (
            <span className="flex items-center">
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Uploading...
            </span>
          ) : (
            <span>Upload {files.length} {files.length === 1 ? 'file' : 'files'}</span>
          )}
        </Button>
      )}

      {/* Upload success */}
      {uploadedFiles.length > 0 && !uploading && files.length === 0 && (
        <div className="flex items-center p-4 text-sm text-green-800 border border-green-200 rounded-lg bg-green-50">
          <Check className="w-5 h-5 mr-2 text-green-600" />
          <span>Successfully uploaded {uploadedFiles.length} {uploadedFiles.length === 1 ? 'file' : 'files'}!</span>
        </div>
      )}
    </div>
  );
} 