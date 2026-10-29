import { Loader2 } from 'lucide-react';

/**
 * Loading spinner overlay.
 */
export default function LoadingSpinner({ text = 'Analyzing...' }) {
  return (
    <div className="flex flex-col items-center gap-4 py-12 animate-fadeIn">
      <Loader2 size={40} className="animate-spin text-[#6c63ff]" />
      <p className="text-[#9ca0bf] text-sm font-medium">{text}</p>
    </div>
  );
}
