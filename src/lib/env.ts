import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().min(1),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  NEXT_PUBLIC_APP_URL: z.string().min(1)
});

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  NEXTAUTH_SECRET: z.string().min(1),
  CUSTODY_PROVIDER: z.string().min(1),
  FIREBLOCKS_API_KEY: z.string().min(1),
  FIREBLOCKS_API_SECRET_PATH: z.string().min(1),
  KYC_PROVIDER: z.string().min(1),
  SUMSUB_APP_TOKEN: z.string().min(1),
  SUMSUB_SECRET_KEY: z.string().min(1),
  UPSTASH_REDIS_REST_URL: z.string().min(1),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1)
});

function formatError(prefix: string, error: z.ZodError) {
  return [
    `${prefix} environment validation failed:`,
    ...error.issues.map((issue) => `- ${issue.path.join(".")}: ${issue.message}`)
  ].join("\n");
}

const publicParsed = publicEnvSchema.safeParse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL
});

if (!publicParsed.success) {
  throw new Error(formatError("Public", publicParsed.error));
}

export const publicEnv = publicParsed.data;

const serverParsed =
  typeof window === "undefined"
    ? serverEnvSchema.safeParse({
        SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
        NEXTAUTH_SECRET: process.env.NEXTAUTH_SECRET,
        CUSTODY_PROVIDER: process.env.CUSTODY_PROVIDER,
        FIREBLOCKS_API_KEY: process.env.FIREBLOCKS_API_KEY,
        FIREBLOCKS_API_SECRET_PATH: process.env.FIREBLOCKS_API_SECRET_PATH,
        KYC_PROVIDER: process.env.KYC_PROVIDER,
        SUMSUB_APP_TOKEN: process.env.SUMSUB_APP_TOKEN,
        SUMSUB_SECRET_KEY: process.env.SUMSUB_SECRET_KEY,
        UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
        UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN
      })
    : null;

if (serverParsed && !serverParsed.success) {
  throw new Error(formatError("Server", serverParsed.error));
}

export const env = {
  ...publicEnv,
  ...(serverParsed?.success ? serverParsed.data : {})
};