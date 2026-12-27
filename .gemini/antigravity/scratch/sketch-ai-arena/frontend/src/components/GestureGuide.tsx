import React from 'react';
import type { GestureType, Language } from '../types';
import { getT } from '../i18n/translations';

interface GestureGuideProps {
  language: Language;
  activeGesture: GestureType;
  holdProgress: number;
  compact?: boolean;
}

export const GestureGuide: React.FC<GestureGuideProps> = ({
  language,
  activeGesture,
  holdProgress,
  compact = false,
}) => {
  const t = getT(language);

  const items: { id: GestureType; emoji: string; label: string; hint: string; color: string }[] = [
    { id: 'DRAW', emoji: '☝️', label: t.gestures.draw, hint: t.gestures.drawHint, color: '#22d3ee' },
    { id: 'MOVE', emoji: '✌️', label: t.gestures.move, hint: t.gestures.moveHint, color: '#8b73f5' },
    { id: 'CLEAR', emoji: '✊', label: t.gestures.clear, hint: t.gestures.clearHint, color: '#fb7185' },
    { id: 'SUBMIT', emoji: '👍', label: t.gestures.submit, hint: t.gestures.submitHint, color: '#34d399' },
    { id: 'PAUSE', emoji: '✋', label: t.gestures.pause, hint: t.gestures.pauseHint, color: '#fbbf24' },
  ];

  return (
    <div className={compact ? 'grid grid-cols-5 gap-1.5' : 'grid grid-cols-2 gap-2 sm:grid-cols-5'}>
      {items.map((item) => {
        const active = activeGesture === item.id;
        return (
          <div
            key={item.id}
            className={`relative overflow-hidden rounded-xl border px-3 py-2 text-center transition-all duration-150 ${
              active
                ? 'bg-[#17203a]'
                : 'border-white/[0.07] bg-[#0f1629]/80'
            }`}
            style={active ? { borderColor: item.color } : undefined}
          >
            {active && holdProgress > 0 && (
              <div
                className="absolute inset-x-0 bottom-0 h-0.5 transition-all duration-75"
                style={{
                  width: `${Math.round(holdProgress * 100)}%`,
                  backgroundColor: item.color,
                }}
              />
            )}
            <div className="flex items-center justify-center gap-1.5">
              <span className="text-base leading-none">{item.emoji}</span>
              <span className="text-xs font-semibold text-[#f1f1f1]">{item.label}</span>
            </div>
            {!compact && (
              <div className="mt-0.5 text-[10px] text-[#7e8ca6]">{item.hint}</div>
            )}
          </div>
        );
      })}
    </div>
  );
};
