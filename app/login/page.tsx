import Link from "next/link";
import { ShieldCheck, LogIn } from "lucide-react";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/fields";
import { loginAction } from "@/app/actions";
import { isDemo } from "@/lib/supabase";
export default function Login() {
  return (
    <section className="wrap auth-layout">
      <div className="panel auth-panel">
        <div className="mini-icon">
          <LogIn />
        </div>
        <span className="eyebrow">PLAYER & ADMIN ACCESS</span>
        <h1>Welcome back</h1>
        <p>Sign in to join tournaments and manage your matches.</p>
        <ActionForm action={loginAction} label="Sign in" className="stack">
          <Field
            label="Email address"
            name="email"
            type="email"
            required
            autoComplete="email"
          />
          <Field
            label="Password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="current-password"
          />
        </ActionForm>
        <p className="auth-extra">
          New to Village?{" "}
          <Link className="text-link" href="/signup">
            Create an account
          </Link>
        </p>
        {isDemo && (
          <div className="notice demo-credentials">
            <ShieldCheck size={19} />
            <div>
              <b>Local demo admin</b>
              <br />
              admin@village.demo
              <br />
              VillageDemo2026!
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
