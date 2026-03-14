"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2, Upload } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const countries = [
  "United States",
  "Canada",
  "United Kingdom",
  "India",
  "Singapore",
  "Switzerland",
  "Germany",
  "France",
  "United Arab Emirates",
  "Australia",
  "Japan",
  "South Korea",
  "Hong Kong",
  "Netherlands",
  "Ireland",
  "Brazil",
  "South Africa",
  "Saudi Arabia",
  "Luxembourg",
  "Cayman Islands"
];

const companySchema = z.object({
  legal_name: z.string().min(2, "Legal entity name is required."),
  registration_number: z.string().min(2, "Registration number is required."),
  country: z.string().min(1, "Country is required."),
  business_type: z.enum(["Hedge Fund", "Family Office", "Corporate Treasury", "Bank", "Other"]),
  website_url: z.string().url("Enter a valid website URL.")
});

const ownerSchema = z.object({
  full_name: z.string().min(2, "Owner name is required."),
  nationality: z.string().min(2, "Nationality is required."),
  ownership_percent: z.coerce.number().min(0.01, "Ownership must be greater than 0."),
  date_of_birth: z.string().min(1, "Date of birth is required.")
});

type Owner = z.infer<typeof ownerSchema>;
type Company = z.infer<typeof companySchema>;
type FileSlot = "certificate" | "proof_address" | "aml_policy";

const INITIAL_OWNER: Owner = {
  full_name: "",
  nationality: "",
  ownership_percent: 0,
  date_of_birth: ""
};

export function KYCStartView({ institutionName }: { institutionName: string }) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const [company, setCompany] = useState<Company>({
    legal_name: institutionName || "",
    registration_number: "",
    country: "",
    business_type: "Hedge Fund",
    website_url: ""
  });
  const [owners, setOwners] = useState<Owner[]>([{ ...INITIAL_OWNER }]);
  const [files, setFiles] = useState<Record<FileSlot, File | null>>({
    certificate: null,
    proof_address: null,
    aml_policy: null
  });

  const [companyErrors, setCompanyErrors] = useState<Partial<Record<keyof Company, string>>>({});
  const [fileErrors, setFileErrors] = useState<Partial<Record<FileSlot, string>>>({});
  const [ownerErrors, setOwnerErrors] = useState<Record<number, Partial<Record<keyof Owner, string>>>>({});

  const ownersCanAdd = owners.length < 3;
  const progress = useMemo(() => [1, 2, 3], []);

  function nextFromStep1() {
    const parsed = companySchema.safeParse(company);
    if (!parsed.success) {
      const mapped: Partial<Record<keyof Company, string>> = {};
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0] as keyof Company;
        mapped[key] = issue.message;
      });
      setCompanyErrors(mapped);
      return;
    }
    setCompanyErrors({});
    setStep(2);
  }

  function nextFromStep2() {
    const errors: Partial<Record<FileSlot, string>> = {};
    if (!files.certificate) errors.certificate = "Certificate of incorporation is required.";
    if (!files.proof_address) errors.proof_address = "Proof of address is required.";
    if (!files.aml_policy) errors.aml_policy = "AML policy document is required.";

    setFileErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setStep(3);
  }

  function validateOwners() {
    const errors: Record<number, Partial<Record<keyof Owner, string>>> = {};

    owners.forEach((owner, index) => {
      const parsed = ownerSchema.safeParse(owner);
      if (!parsed.success) {
        const item: Partial<Record<keyof Owner, string>> = {};
        parsed.error.issues.forEach((issue) => {
          const key = issue.path[0] as keyof Owner;
          item[key] = issue.message;
        });
        errors[index] = item;
      }
    });

    setOwnerErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function submitAll() {
    setServerError(null);
    if (!validateOwners()) return;
    if (!files.certificate || !files.proof_address || !files.aml_policy) return;

    setLoading(true);

    const formData = new FormData();
    formData.set("legal_name", company.legal_name);
    formData.set("registration_number", company.registration_number);
    formData.set("country", company.country);
    formData.set("business_type", company.business_type);
    formData.set("website_url", company.website_url);
    formData.set("beneficial_owners", JSON.stringify(owners));
    formData.set("certificate", files.certificate);
    formData.set("proof_address", files.proof_address);
    formData.set("aml_policy", files.aml_policy);

    const response = await fetch("/api/compliance/kyc/submit", {
      method: "POST",
      body: formData
    });

    setLoading(false);

    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { error?: string } | null;
      setServerError(body?.error ?? "Failed to submit KYC.");
      return;
    }

    router.refresh();
  }

  function setOwnerField(index: number, key: keyof Owner, value: string) {
    setOwners((prev) => {
      const next = [...prev];
      const owner = next[index];
      if (!owner) return prev;

      if (key === "ownership_percent") {
        owner.ownership_percent = Number(value);
      } else if (key === "full_name") {
        owner.full_name = value;
      } else if (key === "nationality") {
        owner.nationality = value;
      } else {
        owner.date_of_birth = value;
      }

      return next;
    });
  }

  function fileInfo(file: File | null) {
    if (!file) return null;
    return `${file.name} - ${(file.size / 1024 / 1024).toFixed(2)} MB`;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-slate-100">Start KYC Verification</CardTitle>
        <ol className="mt-2 flex flex-wrap gap-2 text-xs">
          {progress.map((item) => (
            <li
              key={item}
              className={`rounded-full px-3 py-1 ${
                step >= item ? "bg-teal-500/20 text-teal-300" : "bg-slate-700 text-slate-300"
              }`}
            >
              Step {item}
            </li>
          ))}
        </ol>
      </CardHeader>

      <CardContent className="space-y-6">
        {step === 1 ? (
          <div className="space-y-4">
            <h2 className="text-sm font-medium text-slate-200">Step 1 - Company Information</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="legal_name">Legal entity name</Label>
                <Input
                  id="legal_name"
                  value={company.legal_name}
                  onChange={(event) => setCompany((prev) => ({ ...prev, legal_name: event.target.value }))}
                />
                {companyErrors.legal_name ? <p className="text-xs text-red-400">{companyErrors.legal_name}</p> : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="registration_number">Registration number</Label>
                <Input
                  id="registration_number"
                  value={company.registration_number}
                  onChange={(event) => setCompany((prev) => ({ ...prev, registration_number: event.target.value }))}
                />
                {companyErrors.registration_number ? (
                  <p className="text-xs text-red-400">{companyErrors.registration_number}</p>
                ) : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">Country of incorporation</Label>
                <select
                  id="country"
                  className="flex h-10 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground"
                  value={company.country}
                  onChange={(event) => setCompany((prev) => ({ ...prev, country: event.target.value }))}
                >
                  <option value="">Select country</option>
                  {countries.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </select>
                {companyErrors.country ? <p className="text-xs text-red-400">{companyErrors.country}</p> : null}
              </div>
              <div className="space-y-2">
                <Label htmlFor="business_type">Business type</Label>
                <select
                  id="business_type"
                  className="flex h-10 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-foreground"
                  value={company.business_type}
                  onChange={(event) =>
                    setCompany((prev) => ({
                      ...prev,
                      business_type: event.target.value as Company["business_type"]
                    }))
                  }
                >
                  <option value="Hedge Fund">Hedge Fund</option>
                  <option value="Family Office">Family Office</option>
                  <option value="Corporate Treasury">Corporate Treasury</option>
                  <option value="Bank">Bank</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="website_url">Website URL</Label>
                <Input
                  id="website_url"
                  type="url"
                  placeholder="https://example.com"
                  value={company.website_url}
                  onChange={(event) => setCompany((prev) => ({ ...prev, website_url: event.target.value }))}
                />
                {companyErrors.website_url ? <p className="text-xs text-red-400">{companyErrors.website_url}</p> : null}
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="button" onClick={nextFromStep1}>
                Next
              </Button>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-4">
            <h2 className="text-sm font-medium text-slate-200">Step 2 - Document Upload</h2>
            {(
              [
                { key: "certificate", label: "Certificate of incorporation" },
                { key: "proof_address", label: "Proof of address" },
                { key: "aml_policy", label: "AML policy document" }
              ] as Array<{ key: FileSlot; label: string }>
            ).map((item) => (
              <div key={item.key} className="rounded-lg border border-slate-700 bg-slate-900/70 p-4">
                <Label className="mb-2 block">{item.label}</Label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-600 px-3 py-2 text-sm text-slate-100 hover:bg-slate-800">
                    <Upload className="h-4 w-4" />
                    Upload
                    <input
                      type="file"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0] ?? null;
                        setFiles((prev) => ({ ...prev, [item.key]: file }));
                      }}
                    />
                  </label>
                  {files[item.key] ? (
                    <>
                      <p className="text-xs text-slate-300">{fileInfo(files[item.key])}</p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-red-400 hover:text-red-300"
                        onClick={() => setFiles((prev) => ({ ...prev, [item.key]: null }))}
                      >
                        <Trash2 className="mr-1 h-4 w-4" />
                        Remove
                      </Button>
                    </>
                  ) : null}
                </div>
                {fileErrors[item.key] ? <p className="mt-2 text-xs text-red-400">{fileErrors[item.key]}</p> : null}
              </div>
            ))}

            <div className="flex justify-between">
              <Button type="button" variant="secondary" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button type="button" onClick={nextFromStep2}>
                Next
              </Button>
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-4">
            <h2 className="text-sm font-medium text-slate-200">Step 3 - Beneficial Owners</h2>
            {owners.map((owner, index) => (
              <div key={index} className="rounded-lg border border-slate-700 bg-slate-900/70 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-200">Owner {index + 1}</p>
                  {owners.length > 1 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-red-400 hover:text-red-300"
                      onClick={() => {
                        setOwners((prev) => prev.filter((_, itemIndex) => itemIndex !== index));
                      }}
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Full name</Label>
                    <Input value={owner.full_name} onChange={(event) => setOwnerField(index, "full_name", event.target.value)} />
                    {ownerErrors[index]?.full_name ? <p className="text-xs text-red-400">{ownerErrors[index].full_name}</p> : null}
                  </div>
                  <div className="space-y-2">
                    <Label>Nationality</Label>
                    <Input
                      value={owner.nationality}
                      onChange={(event) => setOwnerField(index, "nationality", event.target.value)}
                    />
                    {ownerErrors[index]?.nationality ? (
                      <p className="text-xs text-red-400">{ownerErrors[index].nationality}</p>
                    ) : null}
                  </div>
                  <div className="space-y-2">
                    <Label>Ownership %</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={owner.ownership_percent || ""}
                      onChange={(event) => setOwnerField(index, "ownership_percent", event.target.value)}
                    />
                    {ownerErrors[index]?.ownership_percent ? (
                      <p className="text-xs text-red-400">{ownerErrors[index].ownership_percent}</p>
                    ) : null}
                  </div>
                  <div className="space-y-2">
                    <Label>Date of birth</Label>
                    <Input
                      type="date"
                      value={owner.date_of_birth}
                      onChange={(event) => setOwnerField(index, "date_of_birth", event.target.value)}
                    />
                    {ownerErrors[index]?.date_of_birth ? (
                      <p className="text-xs text-red-400">{ownerErrors[index].date_of_birth}</p>
                    ) : null}
                  </div>
                </div>
              </div>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                type="button"
                variant="secondary"
                disabled={!ownersCanAdd}
                onClick={() => {
                  if (!ownersCanAdd) return;
                  setOwners((prev) => [...prev, { ...INITIAL_OWNER }]);
                }}
              >
                Add another owner
              </Button>
              <div className="flex items-center gap-2">
                <Button type="button" variant="secondary" onClick={() => setStep(2)}>
                  Back
                </Button>
                <Button type="button" onClick={submitAll} disabled={loading}>
                  {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  Submit
                </Button>
              </div>
            </div>

            {serverError ? <p className="text-sm text-red-400">{serverError}</p> : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
