import { Json } from '@/integrations/supabase/types';

/**
 * Represents a media item in a user's profile
 */
export interface MediaItem {
  /**
   * Unique identifier for the media item
   */
  id: string;

  /**
   * The URL of the media content
   */
  url: string;

  /**
   * Type of media (image, video, audio, etc.)
   */
  type: 'image' | 'video' | 'audio' | 'other';

  /**
   * Optional title/caption for the media
   */
  title?: string;

  /**
   * Optional description for the media
   */
  description?: string;

  /**
   * Order/position in the media collection
   */
  order?: number;

  /**
   * Creation timestamp
   */
  createdAt: string;
}

/**
 * Type guard to check if a JSON value is a MediaItem
 */
export function isMediaItem(value: unknown): value is MediaItem {
  if (!value || typeof value !== 'object') return false;
  
  const item = value as any;
  return (
    typeof item.id === 'string' &&
    typeof item.url === 'string' &&
    ['image', 'video', 'audio', 'other'].includes(item.type) &&
    (item.title === undefined || typeof item.title === 'string') &&
    (item.description === undefined || typeof item.description === 'string') &&
    (item.order === undefined || typeof item.order === 'number') &&
    typeof item.createdAt === 'string'
  );
}

/**
 * Type guard to check if a JSON value is an array of MediaItems
 */
export function isMediaItemArray(value: unknown): value is MediaItem[] {
  if (!Array.isArray(value)) return false;
  return value.every(isMediaItem);
}

/**
 * Safely parse additional_media from the database
 */
export function parseAdditionalMedia(value: Json | null): MediaItem[] {
  if (!value) return [];
  
  if (Array.isArray(value) && isMediaItemArray(value)) {
    return value;
  }
  
  // If parsing fails, return empty array
  return [];
}

/**
 * Create a new media item with default values
 */
export function createMediaItem(
  url: string,
  type: MediaItem['type'] = 'image',
  options: Partial<Omit<MediaItem, 'id' | 'url' | 'type' | 'createdAt'>> = {}
): MediaItem {
  return {
    id: crypto.randomUUID(),
    url,
    type,
    createdAt: new Date().toISOString(),
    ...options
  };
}

/**
 * Sort media items by their order property
 */
export function sortMediaItems(items: MediaItem[]): MediaItem[] {
  return [...items].sort((a, b) => {
    // If both have order, sort by order
    if (a.order !== undefined && b.order !== undefined) {
      return a.order - b.order;
    }
    
    // If only one has order, put the ordered one first
    if (a.order !== undefined) return -1;
    if (b.order !== undefined) return 1;
    
    // Otherwise sort by creation date
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
} 