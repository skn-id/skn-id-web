export type User = { id?: string; name: string; email: string; mobile?:string };
export type Questionnaire = {
  version?: number;
  confirmedAllergies?: string[];
  step: string;
  completed: string[];
  consent: boolean;
  editing?: boolean;
  submitted?: string;
  answers: Record<string, string | string[]>;
};
export type SkinProfile = {
  type: string;
  concerns: string;
  sensitivity: string;
  goals: string;
};
export type DermatologistReview = {
  name: string;
  date: string;
  notes: string;
  precaution: string;
  status: "Reviewed" | "Pending" | "Under review" | "Information requested";
};
export type SkinReport = {
  profile: SkinProfile;
  review: DermatologistReview;
  products: number[];
};
export type Period = "AM" | "PM";
export type RoutineStep = { id: number; done: boolean; alternateFrom?: string };
export type Routine = Record<Period, RoutineStep[]>;
export type SkinCheckIn = {
  date: string;
  feeling: string;
  notes?: string;
  image?: string;
};
export type Notification = {
  title: string;
  body: string;
  read: boolean;
  route: string;
};
export type Product = {
  id: number;
  brand: string;
  name: string;
  category: string;
  size: string;
  price: number | null;
  attributes: string[];
  ingredients: string;
  reason: string;
  usage: string;
  source?: string;
};
export type Preferences = {
  attributes: string[];
  min: number;
  max: number;
  avoid: string;
};
export type Manual = {
  id: number;
  name: string;
  brand: string;
  category: string;
  ingredients?: string;
  usage: string;
};
