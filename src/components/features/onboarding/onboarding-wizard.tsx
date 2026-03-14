"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/helpers";
import { StepAdmin, type StepAdminValues } from "./step-admin";
import { StepCompany, type StepCompanyValues } from "./step-company";
import { StepReview } from "./step-review";

export type OnboardingData = {
  company: StepCompanyValues;
  admin: StepAdminValues;
};

const steps = [
  { number: 1, title: "Company details" },
  { number: 2, title: "Admin user setup" },
  { number: 3, title: "Review & submit" }
] as const;

const initialData: OnboardingData = {
  company: {
    institutionName: "",
    country: "",
    institutionType: ""
  },
  admin: {
    fullName: "",
    jobTitle: "",
    phoneNumber: ""
  }
};

export function OnboardingWizard() {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);
  const [data, setData] = useState<OnboardingData>(initialData);

  const setCompany = (values: StepCompanyValues) => {
    setData((prev) => ({ ...prev, company: values }));
    setCurrentStep(2);
  };

  const setAdmin = (values: StepAdminValues) => {
    setData((prev) => ({ ...prev, admin: values }));
    setCurrentStep(3);
  };

  return (
    <Card className="w-full border-border bg-surface/80">
      <CardHeader className="space-y-4">
        <CardTitle className="text-xl">Institution Onboarding</CardTitle>

        <div className="grid grid-cols-3 gap-2">
          {steps.map((step) => {
            const active = currentStep === step.number;
            const complete = currentStep > step.number;

            return (
              <div
                className={cn(
                  "rounded-md border px-3 py-2 text-left",
                  active && "border-accent bg-accent/10",
                  complete && "border-teal-600/60 bg-teal-600/10",
                  !active && !complete && "border-border bg-primary-900"
                )}
                key={step.number}
              >
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Step {step.number}</p>
                <p className="mt-1 text-sm font-medium text-foreground">{step.title}</p>
              </div>
            );
          })}
        </div>
      </CardHeader>

      <CardContent>
        {currentStep === 1 ? <StepCompany initialValues={data.company} onNext={setCompany} /> : null}

        {currentStep === 2 ? (
          <StepAdmin initialValues={data.admin} onBack={() => setCurrentStep(1)} onNext={setAdmin} />
        ) : null}

        {currentStep === 3 ? (
          <StepReview
            data={data}
            onBack={() => setCurrentStep(2)}
          />
        ) : null}
      </CardContent>
    </Card>
  );
}