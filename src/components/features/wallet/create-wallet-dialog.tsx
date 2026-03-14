"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const createWalletSchema = z.object({
  chain: z.enum(["BTC", "ETH"]),
  type: z.enum(["hot", "cold"]),
  label: z.string().min(1, "Label is required.")
});

type CreateWalletValues = z.infer<typeof createWalletSchema>;

type CreateWalletDialogProps = {
  buttonLabel?: string;
};

export function CreateWalletDialog({ buttonLabel = "New Wallet" }: CreateWalletDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset
  } = useForm<CreateWalletValues>({
    resolver: zodResolver(createWalletSchema),
    defaultValues: {
      chain: "BTC",
      type: "cold",
      label: ""
    }
  });

  const onSubmit = async (values: CreateWalletValues) => {
    setSubmitError(null);

    const response = await fetch("/api/wallets/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(values)
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      setSubmitError(payload?.error ?? "Failed to create wallet.");
      return;
    }

    setOpen(false);
    reset();
    router.refresh();
  };

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          {buttonLabel}
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create Wallet</DialogTitle>
          <DialogDescription>Provision a new custody wallet for your institution.</DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-2">
            <Label htmlFor="chain">Chain</Label>
            <select
              className="flex h-10 w-full rounded-md border border-border bg-primary-900 px-3 py-2 text-sm text-foreground"
              id="chain"
              {...register("chain")}
            >
              <option value="BTC">BTC</option>
              <option value="ETH">ETH</option>
            </select>
            {errors.chain ? <p className="text-xs text-red-400">{errors.chain.message}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="type">Wallet Type</Label>
            <select
              className="flex h-10 w-full rounded-md border border-border bg-primary-900 px-3 py-2 text-sm text-foreground"
              id="type"
              {...register("type")}
            >
              <option value="hot">Hot</option>
              <option value="cold">Cold</option>
            </select>
            {errors.type ? <p className="text-xs text-red-400">{errors.type.message}</p> : null}
          </div>

          <div className="space-y-2">
            <Label htmlFor="label">Label</Label>
            <Input id="label" placeholder="Treasury Vault A" {...register("label")} />
            {errors.label ? <p className="text-xs text-red-400">{errors.label.message}</p> : null}
          </div>

          {submitError ? <p className="text-xs text-red-400">{submitError}</p> : null}

          <DialogFooter>
            <Button disabled={isSubmitting} type="submit">
              {isSubmitting ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating...
                </span>
              ) : (
                "Create Wallet"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}