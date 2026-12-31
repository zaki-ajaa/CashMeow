import React from 'react';
import {
  ArrowLeftRight,
  Bike,
  Briefcase,
  Coffee,
  CreditCard,
  Gift,
  Home,
  Receipt,
  ShoppingBag,
  Sparkles,
  Utensils,
  Wallet as WalletIcon,
  Banknote,
} from 'lucide-react-native';
import { Category, WalletType } from '../types/models';
import { Colors } from '../theme/tokens';

export function CategoryIcon({
  icon,
  color = Colors.textPrimary,
  size = 20,
}: {
  icon?: Category['icon'] | 'transfer';
  color?: string;
  size?: number;
}) {
  switch (icon) {
    case 'utensils':
      return <Utensils size={size} color={color} />;
    case 'coffee':
      return <Coffee size={size} color={color} />;
    case 'bike':
      return <Bike size={size} color={color} />;
    case 'home':
      return <Home size={size} color={color} />;
    case 'shopping-bag':
      return <ShoppingBag size={size} color={color} />;
    case 'sparkles':
      return <Sparkles size={size} color={color} />;
    case 'briefcase':
      return <Briefcase size={size} color={color} />;
    case 'gift':
      return <Gift size={size} color={color} />;
    case 'receipt':
      return <Receipt size={size} color={color} />;
    case 'transfer':
      return <ArrowLeftRight size={size} color={color} />;
    default:
      return <WalletIcon size={size} color={color} />;
  }
}

export function WalletTypeIcon({
  type,
  color = Colors.white,
  size = 20,
}: {
  type: WalletType;
  color?: string;
  size?: number;
}) {
  switch (type) {
    case 'bank':
      return <CreditCard size={size} color={color} />;
    case 'ewallet':
      return <WalletIcon size={size} color={color} />;
    case 'cash':
    default:
      return <Banknote size={size} color={color} />;
  }
}
