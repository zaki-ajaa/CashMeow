import React from 'react';
import {
  ArrowLeftRight,
  Banknote,
  Bike,
  BookOpen,
  Briefcase,
  Car,
  Coffee,
  CreditCard,
  Dumbbell,
  Gamepad2,
  Gift,
  Heart,
  Home,
  Plane,
  Receipt,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Tag,
  Utensils,
  Wallet as WalletIcon,
} from 'lucide-react-native';
import { CategoryIconName, WalletType } from '../types/models';
import { Colors } from '../theme/tokens';

export const CATEGORY_ICON_OPTIONS: CategoryIconName[] = [
  'utensils',
  'coffee',
  'bike',
  'car',
  'home',
  'shopping-bag',
  'sparkles',
  'heart',
  'gamepad-2',
  'book-open',
  'dumbbell',
  'plane',
  'smartphone',
  'tag',
  'briefcase',
  'gift',
  'receipt',
];

export function CategoryIcon({
  icon,
  color = Colors.textPrimary,
  size = 20,
}: {
  icon?: CategoryIconName | 'transfer';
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
    case 'car':
      return <Car size={size} color={color} />;
    case 'home':
      return <Home size={size} color={color} />;
    case 'shopping-bag':
      return <ShoppingBag size={size} color={color} />;
    case 'sparkles':
      return <Sparkles size={size} color={color} />;
    case 'heart':
      return <Heart size={size} color={color} />;
    case 'gamepad-2':
      return <Gamepad2 size={size} color={color} />;
    case 'book-open':
      return <BookOpen size={size} color={color} />;
    case 'dumbbell':
      return <Dumbbell size={size} color={color} />;
    case 'plane':
      return <Plane size={size} color={color} />;
    case 'smartphone':
      return <Smartphone size={size} color={color} />;
    case 'tag':
      return <Tag size={size} color={color} />;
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
