export interface GardenPlot {
  id: number;
  crop: string | null;
  plantedAt: number;
  readyAt: number;
  watered: boolean;
}
export interface DailyQuest {
  id: string;
  name: string;
  description: string;
  progress: number;
  target: number;
  coins: number;
  claimed: boolean;
}
export interface LifeSnapshot {
  now: number;
  plots: GardenPlot[];
  materials: Record<string, number>;
  fish: Record<string, number>;
  fishing: { id: number; readyAt: number } | null;
  fishingRemaining: number;
  harvests: number;
  catches: number;
  balance: number;
  quests: DailyQuest[];
}
export interface LifeResult {
  snapshot: LifeSnapshot;
  message: string;
}
export interface Habit {
  id: number;
  title: string;
  days: string[];
}
export interface HabitSnapshot {
  today: string;
  dates: string[];
  habits: Habit[];
}
