export interface User {
  profileImage?: string | null;
  userType: "TRAINER" | "TRAINEE" | "HEALTH_MASTER";
  id: number;
  name: string;
  gender: "MALE" | "FEMALE" | null;
  birthDate: string | null;
  exerciseLevel: "LOW" | "MIDDLE" | "HIGH" | null;
}

export interface MatchingResponse {
  id: number;
  trainerId: number;
  trainerName: string;
  traineeId: number;
  traineeName: string;
  status: string;
  realName: string;
  totalSessions?: number;
  remainingSessions?: number;
  createdAt: string;
}
