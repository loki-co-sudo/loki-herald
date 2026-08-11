import type { NewsCategory } from '@shared/types';
import { CATEGORY_ICONS, CATEGORY_ORDER, CATEGORY_TAB_LABELS } from '@/lib/rank';

interface TabBarProps {
  active: NewsCategory;
  onChange: (category: NewsCategory) => void;
  counts: Record<NewsCategory, number>;
}

export function TabBar({ active, onChange, counts }: TabBarProps) {
  return (
    <nav className="tab-bar" aria-label="ジャンル切り替え">
      {CATEGORY_ORDER.map((category) => (
        <button
          key={category}
          type="button"
          className={`tab-button${category === active ? ' active' : ''}`}
          aria-pressed={category === active}
          onClick={() => onChange(category)}
        >
          <span className="tab-icon" aria-hidden="true">
            {CATEGORY_ICONS[category]}
          </span>
          <span className="tab-label">{CATEGORY_TAB_LABELS[category]}</span>
          <span className="tab-count">{counts[category]}</span>
        </button>
      ))}
    </nav>
  );
}
