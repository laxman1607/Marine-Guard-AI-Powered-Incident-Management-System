/**
 * Utility functions for handling Cloudinary images in the Marine Guard application
 */

/**
 * Checks if a URL is a Cloudinary URL
 * @param url - The URL to check
 * @returns true if the URL is from Cloudinary, false otherwise
 */
export const isCloudinaryUrl = (url: string | null | undefined): boolean => {
  if (!url) return false;
  return url.includes('cloudinary.com');
};

/**
 * Gets the appropriate image URL based on the source (Cloudinary or local)
 * @param imagePath - The image path from the backend
 * @param apiBaseUrl - The API base URL for resolving local image paths
 * @returns The full image URL
 */
export const getImageUrl = (imagePath: string | null | undefined, apiBaseUrl: string): string | null => {
  if (!imagePath) return null;
  
  // If it's already a Cloudinary URL, return it directly
  if (isCloudinaryUrl(imagePath)) {
    return imagePath;
  }
  
  // Otherwise, it's a local path that needs to be resolved against the API base URL
  // Strip '/api' from the end of apiBaseUrl if present
  const baseUrl = apiBaseUrl.endsWith('/api') 
    ? apiBaseUrl.slice(0, -4) 
    : apiBaseUrl;
    
  return `${baseUrl}/${imagePath}`;
};

/**
 * Creates an optimized Cloudinary URL with transformations
 * @param cloudinaryUrl - The original Cloudinary URL
 * @param options - Transformation options
 * @returns The transformed Cloudinary URL
 */
export const getOptimizedCloudinaryUrl = (
  cloudinaryUrl: string,
  options: {
    width?: number;
    height?: number;
    crop?: 'fill' | 'scale' | 'fit' | 'limit';
    quality?: number;
  } = {}
): string => {
  if (!isCloudinaryUrl(cloudinaryUrl)) return cloudinaryUrl;
  
  // Parse the Cloudinary URL to insert transformations
  const urlParts = cloudinaryUrl.split('/upload/');
  if (urlParts.length !== 2) return cloudinaryUrl;
  
  const transformations: string[] = [];
  
  // Add width and height if specified
  if (options.width) transformations.push(`w_${options.width}`);
  if (options.height) transformations.push(`h_${options.height}`);
  
  // Add crop mode if specified (default to fill)
  if (options.crop) {
    transformations.push(`c_${options.crop}`);
  } else if (options.width || options.height) {
    transformations.push('c_fill');
  }
  
  // Add quality if specified (default to auto)
  if (options.quality) {
    transformations.push(`q_${options.quality}`);
  } else {
    transformations.push('q_auto');
  }
  
  // Add format auto for best format based on browser
  transformations.push('f_auto');
  
  // Construct the transformed URL
  const transformationString = transformations.join(',');
  return `${urlParts[0]}/upload/${transformationString}/${urlParts[1]}`;
};

/**
 * Component props for CloudinaryImage component
 */
export interface CloudinaryImageProps {
  src: string | null | undefined;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  fallbackImage?: string;
  crop?: 'fill' | 'scale' | 'fit' | 'limit';
  quality?: number;
}