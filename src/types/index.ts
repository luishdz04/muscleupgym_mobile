export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  rol: 'admin' | 'empleado' | 'cliente';
  profilePictureUrl?: string;
  whatsapp?: string;
  points_balance?: number;
}

export interface AuthContextType {
  user: User | null;
  session: any;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

export interface ActiveMembership {
  id: string;
  planName: string;
  status: string;
  start_date: string;
  end_date: string | null;
  daysRemaining: number;
  isActive: boolean;
  remaining_visits?: number;
  total_visits?: number;
}
