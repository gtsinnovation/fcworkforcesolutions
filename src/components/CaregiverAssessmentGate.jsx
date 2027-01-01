import { Outlet, Navigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { ASSESSMENT_PATH, needsAssessment } from "@/lib/assessment";

// Keeps a caregiver on the assessment until it has been completed once.
export default function CaregiverAssessmentGate() {
  const { user } = useAuth();

  if (needsAssessment(user)) {
    return <Navigate to={ASSESSMENT_PATH} replace />;
  }

  return <Outlet />;
}