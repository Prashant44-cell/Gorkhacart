import { CustomerAuthForm } from "@/components/CustomerAuthForm";
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <div className="px-4 py-10"><CustomerAuthForm initialError={error ? "Google sign-in could not be completed. Try again, or use your existing email and password." : ""} /></div>;
}
