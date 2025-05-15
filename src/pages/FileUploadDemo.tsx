import React, { useState } from 'react';
import { FileUploader } from '@/components/FileUploader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText, Image } from 'lucide-react';

type UploadedFile = {
  publicUrl: string;
  fileName: string;
  fileType: string;
  fileSize: number;
};

export default function FileUploadDemo() {
  const navigate = useNavigate();
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  
  // Function to handle file upload completion
  const handleUploadComplete = (files: UploadedFile[]) => {
    console.log('Files uploaded:', files);
    setUploadedFiles((prevFiles) => [...prevFiles, ...files]);
  };

  // Format file size for display
  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  // Check if a file is an image
  const isImageFile = (fileType: string) => fileType.startsWith('image/');

  return (
    <div className="container max-w-5xl mx-auto py-8 px-4">
      <div className="flex items-center mb-6">
        <Button
          variant="outline"
          size="icon"
          onClick={() => navigate(-1)}
          className="mr-4"
          aria-label="Go back"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-3xl font-bold">File Upload Demo</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Upload Files</CardTitle>
              <CardDescription>
                Upload files using Supabase Edge Functions
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="single">
                <TabsList className="mb-4">
                  <TabsTrigger value="single">Single File</TabsTrigger>
                  <TabsTrigger value="multiple">Multiple Files</TabsTrigger>
                </TabsList>
                
                <TabsContent value="single">
                  <FileUploader 
                    multiple={false}
                    maxSizeMB={5}
                    onUploadComplete={handleUploadComplete}
                    buttonText="Select Image"
                    accept="image/*"
                  />
                </TabsContent>
                
                <TabsContent value="multiple">
                  <FileUploader 
                    multiple={true}
                    maxFiles={5}
                    maxSizeMB={10}
                    onUploadComplete={handleUploadComplete}
                    buttonText="Select Files"
                    accept="image/*,video/*,.pdf"
                  />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card>
            <CardHeader>
              <CardTitle>Uploaded Files</CardTitle>
              <CardDescription>
                {uploadedFiles.length === 0 
                  ? "No files uploaded yet" 
                  : `${uploadedFiles.length} file(s) uploaded`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {uploadedFiles.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <FileText className="mx-auto h-12 w-12 mb-2 text-gray-400" />
                  <p>Upload files to see them here</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {uploadedFiles.map((file, index) => (
                    <div key={index} className="border rounded-lg overflow-hidden">
                      {isImageFile(file.fileType) ? (
                        <div className="aspect-video bg-gray-100 flex items-center justify-center">
                          <img 
                            src={file.publicUrl} 
                            alt={file.fileName}
                            className="max-h-full max-w-full object-contain"
                          />
                        </div>
                      ) : (
                        <div className="aspect-video bg-gray-100 flex items-center justify-center">
                          <FileText className="h-12 w-12 text-gray-400" />
                        </div>
                      )}
                      
                      <div className="p-3">
                        <p className="font-medium truncate">{file.fileName}</p>
                        <div className="flex justify-between text-sm text-gray-500 mt-1">
                          <span>{file.fileType}</span>
                          <span>{formatFileSize(file.fileSize)}</span>
                        </div>
                        <div className="mt-2">
                          <a 
                            href={file.publicUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="text-sm text-blue-600 hover:underline"
                          >
                            View File
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>How It Works</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal ml-6 space-y-2">
            <li>Files are selected via the FileUploader component</li>
            <li>Files are validated for size, type, and count</li>
            <li>Files are sent to a Supabase Edge Function</li>
            <li>The Edge Function securely uploads files to Supabase Storage</li>
            <li>File metadata and public URLs are returned</li>
            <li>Files can be displayed or used in your application</li>
          </ol>
          
          <div className="mt-4 p-4 bg-gray-50 rounded-lg">
            <h3 className="text-sm font-medium mb-2">Implementation Details</h3>
            <p className="text-sm text-gray-600">
              This demo uses three main components:
            </p>
            <ul className="list-disc ml-6 mt-2 text-sm text-gray-600">
              <li><code>supabase/functions/storage-upload/index.ts</code>: The Edge Function</li>
              <li><code>src/utils/supabase-storage-upload.ts</code>: Helper functions</li>
              <li><code>src/components/FileUploader.tsx</code>: The UI component</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 