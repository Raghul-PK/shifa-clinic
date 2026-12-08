import shifaLogoImg from '../assets/shifa-logo.jpg';

interface ShifaLogoProps {
  height?: number;
  className?: string;
}

export function ShifaLogo({ height = 48, className = '' }: ShifaLogoProps) {
  return (
    <img
      src={shifaLogoImg}
      alt="Shifa Clinic Logo"
      height={height}
      style={{ height: `${height}px`, width: 'auto', display: 'block' }}
      className={className}
    />
  );
}
