import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import QuizApp from "@/components/quiz/QuizApp";
import { assessmentDestination, needsAssessment, saveAssessmentResult } from "@/lib/assessment";

export default function OnboardingAssessment() {
  const { user, isLoadingAuth } = useAuth();
  const [score, setScore] = useState(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  if (isLoadingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (!needsAssessment(user)) return <Navigate to={assessmentDestination(user)} replace />;

  const destination = assessmentDestination(user);

  // Save as soon as the score is shown, so a refresh never loses the attempt.
  const handleComplete = ({ score: value }) => {
    setScore(value);
    setError("");
    saveAssessmentResult(value)
      .then(() => setSaved(true))
      .catch(() => setError("We could not save your score yet. Choose Continue to try again."));
  };

  const handleContinue = async () => {
    if (!saved) {
      try {
        await saveAssessmentResult(score);
        setSaved(true);
      } catch {
        setError("We could not save your score. Check your connection and try again.");
        return;
      }
    }
    window.location.assign(destination);
  };

  return (
    <QuizApp
      onComplete={handleComplete}
      onContinue={handleContinue}
      continueLabel={destination === "/caregiver" ? "Continue to my dashboard" : "Continue"}
      notice={error}
    />
  );
}