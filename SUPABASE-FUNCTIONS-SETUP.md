# Supabase Edge Functions for File Uploads

This guide explains how to set up and use Supabase Edge Functions for handling file uploads to Supabase Storage.

## Prerequisites

- Supabase project
- Supabase CLI installed
- A storage bucket created in your Supabase project

## Files Structure

We've created the following files:

1. `supabase/functions/storage-upload/index.ts` - The Edge Function
2. `src/utils/supabase-storage-upload.ts` - Helper utility functions
3. `src/components/FileUploader.tsx` - A React component for file uploads

## Setup Steps

### 1. Install Supabase CLI (if not already installed)

```bash
# Using npm
npm install -g supabase

# Using yarn
yarn global add supabase

# Using brew on macOS
brew install supabase/tap/supabase
```

### 2. Login to Supabase CLI

```bash
supabase login
```

### 3. Initialize Supabase in your project (if not already done)

```bash
supabase init
```

### 4. Create a Storage Bucket

Go to your Supabase dashboard, navigate to Storage, and create a new bucket (e.g., `profile-media`).

Make sure to:
- Set appropriate permissions for the bucket
- Update the bucket name in the Edge Function code (`BUCKET_NAME` constant)

### 5. Deploy the Edge Function

```bash
# Navigate to your project root
cd your-project-directory

# Deploy the edge function
supabase functions deploy storage-upload --project-ref your-project-ref
```

Replace `your-project-ref` with your Supabase project reference ID.

### 6. Enable and Verify CORS

In your Supabase dashboard, go to Project Settings > API > CORS. Make sure your frontend application's origin is allowed.

## Usage

### Basic Usage with React Component

```jsx
import { FileUploader } from '@/components/FileUploader';

function MyComponent() {
  const handleUploadComplete = (files) => {
    console.log('Uploaded files:', files);
    // Do something with the uploaded files
    // Each file object contains: publicUrl, fileName, fileType, fileSize
  };

  return (
    <div>
      <h2>Upload Files</h2>
      <FileUploader 
        onUploadComplete={handleUploadComplete}
        multiple={true}
        maxFiles={5}
        maxSizeMB={10}
      />
    </div>
  );
}
```

### Direct API Usage

```typescript
import { uploadFileViaFunction } from '@/utils/supabase-storage-upload';

// Single file upload
async function handleUpload(file) {
  try {
    const result = await uploadFileViaFunction(file);
    console.log('Uploaded file:', result);
    // result contains: publicUrl, fileName, fileType, fileSize
  } catch (error) {
    console.error('Upload failed:', error);
  }
}

// Multiple files upload
import { uploadMultipleFilesViaFunction } from '@/utils/supabase-storage-upload';

async function handleMultipleUpload(files) {
  try {
    const results = await uploadMultipleFilesViaFunction(files, (progress) => {
      console.log(`Upload progress: ${progress}%`);
    });
    console.log('Uploaded files:', results);
  } catch (error) {
    console.error('Upload failed:', error);
  }
}
```
## Customization

### Edge Function Configuration

You can customize the Edge Function in `supabase/functions/storage-upload/index.ts`:

- Change the bucket name (`BUCKET_NAME` constant)
- Adjust max file size (`MAX_FILE_SIZE` constant)
- Modify allowed file types
- Change cache control settings
- Add additional logic (e.g., image processing)

### FileUploader Component Configuration

The `FileUploader` component accepts these props:

- `multiple`: Allow multiple file uploads (boolean)
- `maxFiles`: Maximum number of files allowed (number)
- `maxSizeMB`: Maximum file size in MB (number)
- `accept`: Accepted file types (string)
- `onUploadComplete`: Callback function when uploads complete
- `className`: Custom CSS class
- `buttonText`: Custom button text
- `dropzoneText`: Custom dropzone text

## Troubleshooting

### Common Issues

1. **CORS Errors**: Ensure CORS is properly configured in Supabase
2. **Function not found**: Make sure the function is properly deployed
3. **Storage permissions**: Check bucket policies in Supabase Storage

### Debugging

1. Add console.log statements to track function execution:

```typescript
console.log('Function called with body:', await req.json());
```

2. Check the function logs in Supabase dashboard:
   - Go to Functions > Logs
   - Filter by function name

## Security Considerations

- The Edge Function includes file type validation
- Consider implementing authentication for the function
- Add server-side validation of file content
- Consider virus/malware scanning for uploaded files

---

For further assistance, refer to the [Supabase Edge Functions documentation](https://supabase.com/docs/guides/functions) and [Supabase Storage documentation](https://supabase.com/docs/guides/storage). 
