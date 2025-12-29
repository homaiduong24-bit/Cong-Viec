
export type ChannelType = 'Gia dụng' | 'Đạo lý' | 'Sức khỏe';

export interface Task {
  id: string;
  title: string;
  channel: ChannelType;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  duration: number; // minutes
  isCompleted: boolean;
  priority: 'High' | 'Medium' | 'Low';
  notes?: string;
  notionSynced?: boolean;
  productId?: string; // LIÊN KẾT DỮ LIỆU: Foreign Key trỏ tới Product
}

export interface Product {
  id: string;
  name: string;
  description: string;
  channel: ChannelType;
  subCategory?: string; // Danh mục con (VD: Đồ nhà bếp, Review sách...)
  image?: string; // Base64 string for preview
  tags: string[];
  createdAt: string; // ISO Date String: Ngày nhập kho
  lastScheduledAt?: string; // ISO Date String: Lần cuối được AI hoặc người dùng lôi ra làm việc
}

export interface ChannelStats {
  name: ChannelType;
  color: string;
  bg: string;
  darkBg: string;
  totalMinutes: number;
  completedMinutes: number;
  targetPercent: number; // 50, 30, 20
}

export type CategoryMap = Record<ChannelType, string[]>;

export type ViewMode = 'dashboard' | 'calendar' | 'reports' | 'settings' | 'notes' | 'inventory';

export const CHANNELS: Record<ChannelType, { color: string; bg: string; darkBg: string, target: number }> = {
  'Gia dụng': { color: 'text-blue-700 dark:text-blue-300', bg: 'bg-blue-100', darkBg: 'dark:bg-blue-900/50', target: 50 },
  'Đạo lý': { color: 'text-purple-700 dark:text-purple-300', bg: 'bg-purple-100', darkBg: 'dark:bg-purple-900/50', target: 30 },
  'Sức khỏe': { color: 'text-orange-700 dark:text-orange-300', bg: 'bg-orange-100', darkBg: 'dark:bg-orange-900/50', target: 20 },
};

/**
 * Helper để lấy ngày hiện tại theo múi giờ Việt Nam (GMT+7)
 * Định dạng trả về: YYYY-MM-DD
 */
export const getVietnamDateString = (dateInput?: Date | string): string => {
  const date = dateInput ? new Date(dateInput) : new Date();
  return date.toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
};

/**
 * Helper để lấy giờ hiện tại theo múi giờ Việt Nam (GMT+7)
 * Định dạng trả về: HH:mm
 */
export const getVietnamTimeString = (dateInput?: Date | string): string => {
  const date = dateInput ? new Date(dateInput) : new Date();
  return date.toLocaleTimeString('en-GB', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' });
};
