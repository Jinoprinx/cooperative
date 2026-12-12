"use client";

import React from "react";
import Link from "next/link";
import { FiCreditCard } from "react-icons/fi";

interface PayNowButtonProps {
  className?: string;
  buttonClassName?: string;
  size?: 'sm' | 'md' | 'lg';
}

const PayNowButton: React.FC<PayNowButtonProps> = ({
  className = 'w-full',
  buttonClassName = '',
  size = 'md',
}) => {
  const handleClick = () => {
    window.dispatchEvent(new CustomEvent('transaction-success'));
  };

  const sizeClasses = {
    sm: 'py-2 px-3.5 text-xs gap-1.5',
    md: 'py-2.5 px-5 text-sm gap-2',
    lg: 'py-3 px-6 text-sm gap-2',
  }[size];

  return (
    <Link href="/payment/upload-receipt" className={`block ${className} max-w-full`}>
      <button
        type="button"
        onClick={handleClick}
        className={`w-full btn-primary btn-tactile !rounded-xl font-semibold flex items-center justify-center cursor-pointer max-w-full ${sizeClasses} ${buttonClassName}`}
      >
        <FiCreditCard className="h-4 w-4 shrink-0" />
        <span className="truncate">Pay Now</span>
      </button>
    </Link>
  );
};

export default PayNowButton;
