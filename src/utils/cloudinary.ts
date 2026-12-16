export function optimizeCloudinaryUrl(
    url: string | undefined | null,
    width: number,
  ): string {
    if (!url) return '';
  
    // Se já tiver transformação após /image/upload/, não duplica
    if (/\/image\/upload\/[^/]*\b(f_auto|q_auto|w_\d+|c_limit)\b/.test(url)) {
      return url;
    }
  
    if (url.includes('res.cloudinary.com') && url.includes('/image/upload/')) {
      return url.replace(
        '/image/upload/',
        `/image/upload/f_auto,q_auto,c_limit,w_${width}/`,
      );
    }
  
    return url;
  }