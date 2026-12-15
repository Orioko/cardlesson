export interface GradientButtonProps {
  onClick?: () => void;
  label: string;
  icon?: string;
  className?: string;
  // submit makes it the form submit button (Enter in the form fields presses it)
  type?: 'button' | 'submit';
  disabled?: boolean;
}
