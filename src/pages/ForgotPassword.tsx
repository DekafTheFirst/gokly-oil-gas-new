import { useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, KeyRound, LoaderCircle, Mail, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestPasswordReset } from "@/lib/auth";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setMessage("");
    try {
      const response = await requestPasswordReset(email.trim());
      setSent(true);
      setMessage(response.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not send the reset link. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">Reset your password</h1>
            <p className="text-xs text-slate-500">We'll email you a secure reset link</p>
          </div>
        </div>

        {sent ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{message || "If an account exists for that email, a reset link is on its way."}</span>
            </div>
            <p className="text-xs leading-5 text-slate-500">
              Check your inbox (and spam folder). The link expires in 1 hour. If nothing arrives,
              confirm the email address or contact your administrator.
            </p>
            <Button asChild variant="outline" className="w-full">
              <Link to="/auth/login">Back to login</Link>
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-1.5">
              <Label htmlFor="reset-email">Email address</Label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="reset-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="pl-9"
                />
              </div>
            </div>

            {message && (
              <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{message}</span>
              </div>
            )}

            <Button type="submit" className="w-full bg-emerald-700 hover:bg-emerald-800" disabled={submitting}>
              {submitting ? <LoaderCircle className="h-4 w-4 animate-spin" /> : "Send reset link"}
            </Button>
            <p className="text-center text-xs text-slate-400">
              Remembered it?{" "}
              <Link to="/auth/login" className="font-medium text-emerald-700 hover:underline">
                Back to login
              </Link>
            </p>
          </form>
        )}
      </div>
    </main>
  );
};

export default ForgotPassword;
