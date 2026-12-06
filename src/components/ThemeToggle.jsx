import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useLanguage } from '../context/LanguageContext';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useLanguage();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      className="hf-theme-toggle"
      onClick={toggleTheme}
      aria-label={isDark ? t('Switch to Light theme') : t('Switch to Dark theme')}
      title={isDark ? t('Light theme') : t('Dark theme')}
    >
      <span className="hf-theme-knob">
        {isDark ? <Moon size={13} strokeWidth={2.4} /> : <Sun size={13} strokeWidth={2.4} />}
      </span>
    </button>
  );
}
