import { useState } from 'react';
import { isCloudinaryUrl, getOptimizedCloudinaryUrl, CloudinaryImageProps } from '@/lib/cloudinary';
import { API_BASE_URL } from '@/lib/api';

// Default fallback image for when no image is available
const DEFAULT_FALLBACK = '/placeholder.svg';

/**
 * CloudinaryImage component for optimized image display
 * Handles both Cloudinary URLs and local image paths
 */
export const CloudinaryImage = ({
  src,
  alt,
  width,
  height,
  className = '',
  fallbackImage = DEFAULT_FALLBACK,
  crop = 'fill',
  quality = 80
}: CloudinaryImageProps) => {
  const [imgError, setImgError] = useState(false);
  
  if (!src || imgError) {
    return <img src={fallbackImage} alt={alt} className={className} />;
  }
  
  // Process the image URL based on source
  let imgSrc = src;
  
  // If it's a Cloudinary URL, add transformations
  if (isCloudinaryUrl(src)) {
    imgSrc = getOptimizedCloudinaryUrl(src, {
      width,
      height,
      crop,
      quality
    });
  } 
  // If it's a relative path, prepend the API URL
  else if (src && src.startsWith('uploads/')) {
    imgSrc = `${API_BASE_URL.replace('/api', '')}/${src}`;
  }
  
  return (
    <img 
      src={imgSrc} 
      alt={alt} 
      className={className}
      width={width}
      height={height}
      onError={() => setImgError(true)}
      loading="lazy" // Enable lazy loading
    />
  );
};

export default CloudinaryImage;