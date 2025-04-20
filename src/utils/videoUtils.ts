/**
 * Utility functions for handling video URLs (YouTube, etc.)
 */

/**
 * Converts a standard YouTube URL to an embeddable URL
 * 
 * Examples:
 * - https://www.youtube.com/watch?v=dQw4w9WgXcQ → https://www.youtube.com/embed/dQw4w9WgXcQ
 * - https://youtu.be/dQw4w9WgXcQ → https://www.youtube.com/embed/dQw4w9WgXcQ
 * - https://youtube.com/watch?v=dQw4w9WgXcQ → https://www.youtube.com/embed/dQw4w9WgXcQ
 */
export const getYouTubeEmbedUrl = (url: string): string => {
  if (!url) return '';
  
  try {
    // Handle youtu.be format
    if (url.includes('youtu.be/')) {
      const videoId = url.split('youtu.be/')[1].split('?')[0];
      return `https://www.youtube.com/embed/${videoId}`;
    }
    
    // Handle youtube.com/watch?v= format
    if (url.includes('youtube.com/watch')) {
      const videoId = new URL(url).searchParams.get('v');
      if (videoId) {
        return `https://www.youtube.com/embed/${videoId}`;
      }
    }
    
    // Handle if already in embed format
    if (url.includes('youtube.com/embed/')) {
      return url;
    }
    
    // Return original if no patterns match
    return url;
  } catch (error) {
    console.error('Error formatting YouTube URL:', error);
    return url;
  }
};

/**
 * Extracts video ID from YouTube URL
 */
export const getYouTubeVideoId = (url: string): string | null => {
  if (!url) return null;
  
  try {
    // Handle youtu.be format
    if (url.includes('youtu.be/')) {
      return url.split('youtu.be/')[1].split('?')[0];
    }
    
    // Handle youtube.com/watch?v= format
    if (url.includes('youtube.com/watch')) {
      return new URL(url).searchParams.get('v');
    }
    
    // Handle embed format
    if (url.includes('youtube.com/embed/')) {
      return url.split('youtube.com/embed/')[1].split('?')[0];
    }
    
    return null;
  } catch (error) {
    console.error('Error extracting YouTube video ID:', error);
    return null;
  }
};

/**
 * Validates if a string is a valid YouTube URL
 */
export const isValidYouTubeUrl = (url: any): boolean => {
  // Check if url is a string and not null/undefined
  if (!url || typeof url !== 'string') return false;
  
  // Simple validation for YouTube URLs
  return (
    url.includes('youtube.com/watch?v=') || 
    url.includes('youtu.be/') ||
    url.includes('youtube.com/embed/')
  );
}; 