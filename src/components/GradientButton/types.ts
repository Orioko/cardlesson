export interface GradientButtonProps {
  onClick?: () => void;
  label: string;
  icon?: string;
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
}
