import { Sparkles } from 'lucide-react';
import type { InputHTMLAttributes } from 'react';
import {
  autoToArabic,
  convertDirectArabicTyping,
  type ArabicContext,
} from '../utils/arabicAuto';

interface ArabicInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'dir'> {
  value: string;
  onValueChange: (nextArabic: string) => void;
  /** Optional paired Indonesian/Latin source text for 1-click auto-sync button */
  sourceText?: string;
  /** Domain dictionary context (name, kelas, mapel, date, general) */
  arabicContext?: ArabicContext;
  /** Shows a subtle "Auto Arab" re-sync trigger when sourceText is available */
  showSyncButton?: boolean;
}

export function ArabicInput({
  value,
  onValueChange,
  sourceText,
  arabicContext = 'general',
  showSyncButton = true,
  className = '',
  ...rest
}: ArabicInputProps) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    // Automatically convert any Latin keystrokes or digits directly into Arabic script
    const converted = convertDirectArabicTyping(raw);
    onValueChange(converted);
  };

  const handleSyncFromSource = () => {
    if (!sourceText) return;
    onValueChange(autoToArabic(sourceText, arabicContext));
  };

  const hasSync = Boolean(showSyncButton && sourceText && sourceText.trim().length > 0);

  return (
    <div className="relative">
      <input
        {...rest}
        type="text"
        dir="rtl"
        lang="ar"
        value={value}
        onChange={handleChange}
        className={`w-full font-amiri text-base bg-slate-50 border border-slate-200 rounded-xl outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 ${
          hasSync ? 'pl-20 pr-3 py-2' : 'px-3 py-2'
        } ${className}`}
      />
      {hasSync && (
        <button
          type="button"
          onClick={handleSyncFromSource}
          title="Isi otomatis teks Arab dari kolom Indonesia"
          className="absolute left-1.5 top-1/2 -translate-y-1/2 px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold rounded-lg inline-flex items-center gap-1 transition-colors"
        >
          <Sparkles className="w-3 h-3" />
          <span>Auto</span>
        </button>
      )}
    </div>
  );
}
