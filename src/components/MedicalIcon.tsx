import React from "react";
import {
  HeartPulse,
  Stethoscope,
  Syringe,
  Activity,
  ShieldPlus,
  UserCheck,
  Clock,
  HeartHandshake,
} from "lucide-react";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  HeartPulse,
  Stethoscope,
  Syringe,
  Activity,
  ShieldPlus,
  UserCheck,
  Clock,
  HeartHandshake,
};

export function MedicalIcon({
  name,
  className = "h-6 w-6",
}: {
  name?: string | null;
  className?: string;
}) {
  const Icon = (name && ICON_MAP[name]) || HeartPulse;
  return <Icon className={className} />;
}

export const MEDICAL_ICON_OPTIONS = Object.keys(ICON_MAP);
