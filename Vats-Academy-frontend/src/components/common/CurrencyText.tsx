import React from 'react';
import { formatCurrency } from '../../utils/formatters';

interface CurrencyTextProps {
  amount: number | string | null | undefined;
  className?: string;
  showZeroAsFree?: boolean;
}

export const CurrencyText: React.FC<CurrencyTextProps> = ({
  amount,
  className = '',
  showZeroAsFree = false,
}) => {
  if (showZeroAsFree && (amount === 0 || amount === '0')) {
    return <span className={`text-emerald-600 font-medium ${className}`}>Free</span>;
  }
  return <span className={`font-mono font-medium ${className}`}>{formatCurrency(amount)}</span>;
};
