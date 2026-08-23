import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Logo } from "@/components/layout/logo";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

type PageProps = {
  searchParams: Promise<{ token?: string }>;
};

export default async function ResetPasswordPage({ searchParams }: PageProps) {
  const session = await auth();
  if (session) redirect("/book");

  const { token } = await searchParams;
  if (!token) redirect("/glemt-adgangskode");

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-12">
      <Logo size="lg" href={null} priority className="mb-10" />
      <ResetPasswordForm token={token} />
    </div>
  );
}
