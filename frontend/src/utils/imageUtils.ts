/**
 * Utility functions for handling image URLs in Electron and browser environments
 */

// Check if running in Electron
export const isElectron = (): boolean => {
  return typeof window !== 'undefined' && (
    (window as any).reversoSales !== undefined ||
    (window as any).electron !== undefined ||
    (window as any).ipc !== undefined
  );
};

/**
 * Convert image URL to appropriate format based on environment
 * @param url - Image URL (can be file://, app://, or relative path)
 * @returns Formatted URL for current environment
 */
export const getImageSrc = (url?: string | null): string | null => {
  if (!url) return null;
  
  const inElectron = isElectron();
  
  // Handle file:// URLs
  if (url.startsWith('file://')) {
    const filePath = url.replace('file://', '').replace(/\\/g, '/');
    const uploadsIndex = filePath.indexOf('uploads/');
    if (uploadsIndex !== -1) {
      const relativePath = filePath.substring(uploadsIndex);
      // In Electron, use app:// protocol; in browser, use relative path
      return inElectron ? `app://${relativePath}` : `/${relativePath}`;
    }
    const filename = filePath.split('/').pop();
    if (filename) {
      return inElectron ? `app://uploads/products/${filename}` : `/uploads/products/${filename}`;
    }
    return null;
  }
  
  // Handle app:// URLs (Electron only)
  if (url.startsWith('app://')) {
    if (inElectron) {
      return url;
    }
    // Convert app:// to relative path for browser
    const relativePath = url.replace('app://', '');
    return `/${relativePath}`;
  }
  
  // Handle relative paths
  const normalizedPath = url.replace(/\\/g, '/');
  if (normalizedPath.startsWith('uploads/')) {
    return inElectron ? `app://${normalizedPath}` : `/${normalizedPath}`;
  }
  
  // If already starts with /, use as is (browser) or convert to app:// (Electron)
  if (normalizedPath.startsWith('/')) {
    return inElectron ? `app://${normalizedPath.substring(1)}` : normalizedPath;
  }
  
  // Default: assume it's a product image
  const finalPath = `uploads/products/${normalizedPath}`;
  return inElectron ? `app://${finalPath}` : `/${finalPath}`;
};

