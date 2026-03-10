import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  hsnCode: string;
}

export interface BillItem extends Product {
  quantity: number;
}

export interface Customer {
  name: string;
  phone: string;
  address: string;
}

export const CLOTHING_CATEGORIES = [
  'Saree',
  'Kurta',
  'Lehenga',
  'Sherwani',
  'Suit',
  'Shirt',
  'Trousers',
  'Accessories'
];

export const GST_RATES = {
  CLOTHING_BELOW_1000: 5,
  CLOTHING_ABOVE_1000: 12,
};
