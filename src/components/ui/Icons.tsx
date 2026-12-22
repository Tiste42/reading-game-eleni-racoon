import type { SVGProps } from 'react';

/** One hand-drawn-feeling icon set, so controls never depend on emoji fonts. */
type Props = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 24, children, ...rest }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
      {children}
    </svg>
  );
}

export const BackIcon = (p: Props) => <Svg {...p}><path d="M14.5 5 7.5 12l7 7" strokeWidth={3.4} /></Svg>;
export const HomeIcon = (p: Props) => <Svg {...p}><path d="M4 11.5 12 4.5l8 7" /><path d="M6.5 10.5V19h11v-8.5" /><path d="M10.5 19v-4.5h3V19" /></Svg>;
export const GearIcon = (p: Props) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3.1" />
    <path d="M12 3.6v2.2M12 18.2v2.2M3.6 12h2.2M18.2 12h2.2M6.1 6.1l1.5 1.5M16.4 16.4l1.5 1.5M17.9 6.1l-1.5 1.5M7.6 16.4l-1.5 1.5" />
  </Svg>
);
export const MusicIcon = (p: Props) => <Svg {...p}><path d="M9 17.5V6l9-2v11.5" /><circle cx="6.7" cy="17.5" r="2.3" fill="currentColor" /><circle cx="15.7" cy="15.5" r="2.3" fill="currentColor" /></Svg>;
export const SpeakerIcon = (p: Props) => <Svg {...p}><path d="M4 9.5v5h3.4L12 18.5v-13L7.4 9.5H4Z" fill="currentColor" /><path d="M15.5 9.2a4 4 0 0 1 0 5.6M18.2 6.6a7.6 7.6 0 0 1 0 10.8" /></Svg>;
export const EarIcon = (p: Props) => <Svg {...p}><path d="M7 9.5a5 5 0 1 1 10 0c0 3.4-3.2 4-3.2 7a3 3 0 0 1-5.6 1.4" /><path d="M10 9.7a2.1 2.1 0 1 1 3.6 1.5c-.8.7-1.4 1.1-1.4 2.1" /></Svg>;
export const PlayIcon = (p: Props) => <Svg {...p}><path d="M8 5.6v12.8a1 1 0 0 0 1.5.9l10-6.4a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.6Z" fill="currentColor" /></Svg>;
export const CheckIcon = (p: Props) => <Svg {...p}><path d="m5 12.8 4.6 4.7L19.5 7" strokeWidth={3.8} /></Svg>;
export const CrossIcon = (p: Props) => <Svg {...p}><path d="m6.5 6.5 11 11M17.5 6.5l-11 11" strokeWidth={3.8} /></Svg>;
export const LockIcon = (p: Props) => <Svg {...p}><rect x="5.5" y="10.5" width="13" height="9" rx="2.4" fill="currentColor" /><path d="M8.3 10.5V8a3.7 3.7 0 0 1 7.4 0v2.5" /></Svg>;
export const StarIcon = ({ size = 24, ...rest }: Props) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...rest}>
    <path d="M12 2.4 14.8 8.6l6.7.8-5 4.6 1.4 6.6L12 17.3l-5.9 3.3 1.4-6.6-5-4.6 6.7-.8Z" fill="currentColor" stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round" />
  </svg>
);
export const HeartIcon = (p: Props) => <Svg {...p}><path d="M12 19.5S4 14.8 4 9.3A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 8 1.9c0 5.5-8 10.2-8 10.2Z" fill="currentColor" /></Svg>;
export const UndoIcon = (p: Props) => <Svg {...p}><path d="M8.5 5 4.5 9l4 4" /><path d="M5 9h8.5a5 5 0 0 1 0 10H9" /></Svg>;
export const MapIcon = (p: Props) => <Svg {...p}><path d="m4 6.5 5-2 6 2 5-2v13l-5 2-6-2-5 2v-13Z" /><path d="M9 4.5v13M15 6.5v13" /></Svg>;
export const HandIcon = (p: Props) => <Svg {...p}><path d="M9 12.5V5.8a1.7 1.7 0 0 1 3.4 0v4.7l4.7 1a2.4 2.4 0 0 1 1.9 2.7l-.7 3.6a3 3 0 0 1-3 2.4h-3.1a3 3 0 0 1-2.4-1.2L5.6 14a1.6 1.6 0 0 1 2.4-2l1 1" fill="#fff" /></Svg>;

/** A minted raccoon-paw coin. */
export function CoinIcon({ size = 24, ...rest }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...rest}>
      <circle cx="12" cy="12.8" r="10" fill="#B96A00" />
      <circle cx="12" cy="11.6" r="10" fill="#FFC531" />
      <circle cx="12" cy="11.6" r="7.6" fill="#FFDB6B" />
      <g fill="#D98A00">
        <ellipse cx="12" cy="14" rx="3.3" ry="2.6" />
        <circle cx="7.9" cy="11.1" r="1.35" /><circle cx="10.5" cy="8.8" r="1.45" />
        <circle cx="13.6" cy="8.8" r="1.45" /><circle cx="16.1" cy="11.1" r="1.35" />
      </g>
    </svg>
  );
}
