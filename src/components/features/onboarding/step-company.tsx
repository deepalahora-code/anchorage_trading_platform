"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const countries = [
  "United States",
  "United Kingdom",
  "Canada",
  "Germany",
  "France",
  "Switzerland",
  "Singapore",
  "Hong Kong",
  "United Arab Emirates",
  "Japan",
  "South Korea",
  "Australia",
  "India",
  "Brazil",
  "Mexico",
  "Netherlands",
  "Ireland",
  "Luxembourg",
  "Spain",
  "Italy"
] as const;

const companySchema = z.object({
  institutionName: z.string().min(2, "Institution name must be at least 2 characters."),
  country: z.string().min(1, "Country is required."),
  institutionType: z.string().min(1, "Institution type is required.")
});

export type StepCompanyValues = z.infer<typeof companySchema>;

type StepCompanyProps = {
  initialValues: StepCompanyValues;
  onNext: (values: StepCompanyValues) => void;
};

export function StepCompany({ initialValues, onNext }: StepCompanyProps) {
  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<StepCompanyValues>({
    resolver: zodResolver(companySchema),
    defaultValues: initialValues,
    mode: "onSubmit"
  });

  return (
    <form className="space-y-4" onSubmit={handleSubmit(onNext)}>
      <div className="space-y-2">
        <Label htmlFor="institutionName">Institution name</Label>
        <Input id="institutionName" placeholder="Acme Capital" {...register("institutionName")} />
        {errors.institutionName ? <p className="text-xs text-red-400">{errors.institutionName.message}</p> : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="country">Country</Label>
        <select
          className="flex h-10 w-full rounded-md border border-border bg-primary-900 px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          id="country"
          {...register("country")}
        >
          <option value="">Select country</option>
          {countries.map((country) => (
            <option key={country} value={country}>
              {country}
            </option>
          ))}
        </select>
        {errors.country ? <p className="text-xs text-red-400">{errors.country.message}</p> : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="institutionType">Institution type</Label>
        <select
          className="flex h-10 w-full rounded-md border border-border bg-primary-900 px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          id="institutionType"
          {...register("institutionType")}
        >
          <option value="">Select institution type</option>
          <option value="Hedge Fund">Hedge Fund</option>
          <option value="Family Office">Family Office</option>
          <option value="Corporate Treasury">Corporate Treasury</option>
          <option value="Other">Other</option>
        </select>
        {errors.institutionType ? <p className="text-xs text-red-400">{errors.institutionType.message}</p> : null}
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit">Next</Button>
      </div>
    </form>
  );
}