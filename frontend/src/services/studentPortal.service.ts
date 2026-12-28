import api from "./api";

export interface GamificationProfile {
  totalXP: number;
  totalPoints: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  lastLearningActivity: string | null;
}

export interface StudentAchievement {
  _id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  requirement: { type: string; value: number };
  currentValue: number;
  isUnlocked: boolean;
  unlockedAt: string | null;
  xpReward: number;
  pointsReward: number;
}

export interface StudentReward {
  _id: string;
  description: string;
  xp: number;
  points: number;
  createdAt: string;
  course?: { _id: string; title: string } | null;
}

export interface LeaderboardEntry {
  rank: number;
  studentId: string;
  name: string;
  totalXP: number;
  totalPoints: number;
  level: number;
}

export interface LeaderboardPage {
  leaderboard: LeaderboardEntry[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export const getGamificationProfile = async (): Promise<GamificationProfile> =>
  (await api.get<ApiResponse<GamificationProfile>>("/gamification/profile")).data.data;

export const getAchievementCatalog = async (): Promise<StudentAchievement[]> =>
  (await api.get<ApiResponse<{ achievements: StudentAchievement[] }>>("/achievements/catalog")).data.data.achievements;

export const getStudentRewards = async (page = 1, limit = 10) =>
  (await api.get<ApiResponse<{ rewards: StudentReward[]; pagination: LeaderboardPage["pagination"] }>>(
    "/gamification/rewards",
    { params: { page, limit } }
  )).data.data;

export const getGlobalLeaderboard = async (page = 1, limit = 20): Promise<LeaderboardPage> =>
  (await api.get<ApiResponse<LeaderboardPage>>("/gamification/leaderboard", { params: { page, limit } })).data.data;

export const getCourseLeaderboard = async (courseId: string, page = 1, limit = 20): Promise<LeaderboardPage> =>
  (await api.get<ApiResponse<LeaderboardPage>>(`/gamification/courses/${courseId}/leaderboard`, { params: { page, limit } })).data.data;
