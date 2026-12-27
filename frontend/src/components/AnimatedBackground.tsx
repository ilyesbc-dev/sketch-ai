import React from 'react';

export const AnimatedBackground: React.FC = () => {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#0a1121]">
      {/* Quiet architectural dot field */}
      <div className="dot-grid absolute inset-0 opacity-60" />

      {/* Restrained directional brand wash with gentle breathing motion */}
      <div
        className="absolute inset-x-0 top-0 h-[560px] opacity-65 animate-[pulse_10s_ease-in-out_infinite]"
        style={{
          background:
            'radial-gradient(ellipse 68% 58% at 50% -10%, rgba(106, 79, 227, 0.24) 0%, rgba(37, 0, 94, 0.09) 48%, transparent 78%)',
        }}
      />

      {/* Secondary subtle cyan accent drift near top-right */}
      <div
        className="absolute -top-24 right-[8%] h-[320px] w-[320px] rounded-full opacity-[0.11] blur-[90px] animate-[pulse_13s_ease-in-out_infinite]"
        style={{ background: 'radial-gradient(circle, #22d3ee 0%, transparent 70%)' }}
      />

      {/* Soft edge vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at center, transparent 48%, rgba(7, 11, 20, 0.72) 100%)',
        }}
      />
    </div>
  );
};
