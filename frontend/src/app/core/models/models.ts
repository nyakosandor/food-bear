export interface Partner {
  id: number;
  name: string;
  address: string;
  taxNumber: string;
  phone: string;
}

export interface Food {
  id: number;
  name: string;
  photoUrl: string;
  price: number;
  partnerId: number;
  partner?: Partner;
}

export interface Courier {
  id: number;
  name: string;
  capacity: number;
  isBusy: boolean;
}

export type OrderStatus = 'PENDING' | 'ASSIGNED' | 'DELIVERED';

export interface OrderItem {
  id: number;
  foodId: number;
  food?: Food;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  id: number;
  customerName: string;
  customerAddress: string;
  orderedAt: string;
  deliveredAt: string | null;
  status: OrderStatus;
  courierId: number | null;
  courier?: Courier | null;
  items: OrderItem[];
}

export interface AuthUser {
  id: number;
  username: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface DailyStats {
  date: string;
  deliveredCount: number;
  revenue: number;
}

export interface AssignmentResult {
  assigned: Order[];
  unassigned: Order[];
  message?: string;
}
