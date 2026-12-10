export interface MapPoint {
  x: number;
  y: number;
}
export type HomeTheme = 'mint' | 'peach' | 'night';
export type CommunityRegion = 'town' | 'forest' | 'harbor';
export interface CommunitySnapshot {
  region: CommunityRegion;
  souvenirs: string[];
  travelerClaimed: boolean;
  position: MapPoint;
  homeTheme: HomeTheme;
  visits: { placeId: string; days: number; visitedToday: boolean }[];
  dailyVisits: number;
  dailyClaimed: boolean;
  pioneerClaimed: boolean;
  balance: number;
}
export interface CommunityResult {
  snapshot: CommunitySnapshot;
  message: string;
}
