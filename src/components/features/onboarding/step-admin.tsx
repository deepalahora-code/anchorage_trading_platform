"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const adminSchema = z.object({
  fullName: z.string().min(1, "Full name is required."),
  jobTitle: z.string().optional().default(""),
  phoneNumber: z.string().optional().default("")
});

export type StepAdminValues = z.infer<typeof adminSchema>;

type StepAdminProps = {
  initialValues: StepAdminValues;
  onBack: () => void;
  onNext: (values: StepAdminValues) => void;
};

export function StepAdmin({ initialValues, onBack, onNext }: StepAdminProps) {
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<StepAdminValues>({
    resolver: zodResolver(adminSchema),
    defaultValues: initialValues,
    mode: "onSubmit"
  });

  return (
    <form className="space-y-4" onSubmit={handleSubmit(onNext)}>
      <div className="space-y-2">
        <Label htmlFor="fullName">Full name</Label>
        <Input id="fullName" placeholder="Jane Doe" {...register("fullName")} />
        {errors.fullName ? <p className="text-xs text-red-400">{errors.fullName.message}</p> : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="jobTitle">Job title</Label>
        <Input id="jobTitle" placeholder="Head of Treasury" {...register("jobTitle")} />
        {errors.jobTitle ? <p className="text-xs text-red-400">{errors.jobTitle.message}</p> : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="phoneNumber">Phone number</Label>
        <Input id="phoneNumber" placeholder="+1 555 000 1234" {...register("phoneNumber")} />
        {errors.phoneNumber ? <p className="text-xs text-red-400">{errors.phoneNumber.message}</p> : null}
      </div>

      <div className="flex justify-between pt-2">
        <Button onClick={onBack} type="button" variant="secondary">
          Back
        </Button>
        <Button type="submit">Next</Button>
      </div>
    </form>
  );
}