// All locations and language preferences below belong to fictional profiles.
// Never infer a practitioner’s registration, degree or language from their name.
const locations: Record<string, [string, string[]]> = {
  "Dr Meera Kapoor": ["New Delhi", ["Hindi", "English"]],
  "Dr Ananya Rao": ["Bengaluru, Karnataka", ["Kannada", "Telugu", "English"]],
  "Dr Kabir Shah": ["Mumbai, Maharashtra", ["Marathi", "Hindi", "English"]],
  "Dr Nisha Patel": ["Ahmedabad, Gujarat", ["Gujarati", "Hindi", "English"]],
  "Dr Riya Sen": ["Kolkata, West Bengal", ["Bengali", "English"]],
  "Dr Aarav Das": ["Chennai, Tamil Nadu", ["Tamil", "English"]],
};
export type ProfessionalDetails = {
  location: string;
  languages: string[];
  qualifications: { primary: string | null; specialist: string | null };
  registration: {
    stateMedicalCouncil: string | null;
    registrationNumber: string | null;
    nationalMedicalRegisterId: string | null;
    verifiedAt: string | null;
  };
};
export function demoProfile(name: string): ProfessionalDetails {
  const location = locations[name];
  return {
    location: location ? location[0] + ", India" : "India",
    languages: location?.[1] ?? [],
    qualifications: { primary: null, specialist: null },
    registration: {
      stateMedicalCouncil: null,
      registrationNumber: null,
      nationalMedicalRegisterId: null,
      verifiedAt: null,
    },
  };
}

export function publicClinician(json: string) {
  const p = JSON.parse(json);
  return p.fictional && !p.location ? { ...p, ...demoProfile(p.name) } : p;
}
