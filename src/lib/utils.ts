import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// Assuming a fixed exchange rate for demonstration. In a real app, this could be fetched from an API.
export const USD_TO_EGP = 48.50;

export function formatPrice(price: number, baseCurrency: string = 'USD') {
  const { usd: usdValue, egp: egpValue } = getConvertedPrices(price, baseCurrency);

  const usd = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(usdValue);

  const egp = new Intl.NumberFormat('en-EG', {
    style: 'currency',
    currency: 'EGP',
  }).format(egpValue);

  return { usd, egp };
}

export function getConvertedPrices(price: number, baseCurrency: string = 'USD') {
  let usd: number;
  let egp: number;

  if (baseCurrency === 'EGP') {
    egp = price;
    usd = price / USD_TO_EGP;
  } else {
    usd = price;
    egp = price * USD_TO_EGP;
  }

  return { usd, egp };
}

