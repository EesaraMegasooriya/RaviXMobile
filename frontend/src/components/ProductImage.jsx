import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { getProductImageUrl } from '../lib/api';

export default function ProductImage({ src, alt, className, loading = 'lazy' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const url = getProductImageUrl(src);
  if (!url || failedSrc === url) {
    return (
      <div
        role="img"
        aria-label={`${alt}: image unavailable`}
        className={`${className || ''} flex flex-col items-center justify-center gap-2 bg-raised text-muted`}
      >
        <ImageOff size={22} className="text-muted" />
        <span className="text-xs">Image unavailable</span>
      </div>
    );
  }
  return <img src={url} alt={alt} className={className} loading={loading} referrerPolicy="no-referrer" onError={() => setFailedSrc(url)} />;
}
