import React from 'react';
import { useNavigate } from 'react-router-dom';

interface ForgotPasswordLinkProps {
  className?: string;
}

const ForgotPasswordLink: React.FC<ForgotPasswordLinkProps> = ({ className }) => {
  const navigate = useNavigate();

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    console.log('ForgotPasswordLink: Navigating to forgot password page...');
    navigate('/forgot-password');
  };

  return (
    <a
      href="/forgot-password"
      onClick={handleClick}
      className={className || "text-xs text-primary hover:text-primary/80 transition-colors"}
    >
      Forgot password?
    </a>
  );
};

export default ForgotPasswordLink; 