import { base44 } from "@/api/base44Client";
import { QUESTIONS } from "@/lib/questions";

// New accounts complete the caregiver assessment before they reach their dashboard.
export const ASSESSMENT_PATH = "/onboarding-assessment";

const ASSESSMENT_ROLES = ["user", "caregiver", "onboarding"];

export function needsAssessment(user) {
  if (!user) return false;
  if (!ASSESSMENT_ROLES.includes(user.role)) return false;
  return !user.caregiverAssessmentCompleted;
}

export function assessmentDestination(user) {
  return ["caregiver", "onboarding"].includes(user?.role) ? "/caregiver" : "/";
}

export async function saveAssessmentResult(score) {
  await base44.auth.updateMe({
    caregiverAssessmentCompleted: true,
    caregiverAssessmentScore: score,
    caregiverAssessmentTotal: QUESTIONS.length,
    caregiverAssessmentCompletedAt: new Date().toISOString(),
  });
}