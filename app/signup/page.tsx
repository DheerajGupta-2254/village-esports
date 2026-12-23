import Link from "next/link";
import { UserPlus } from "lucide-react";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/fields";
import { signupAction } from "@/app/actions";
export default function Signup() {
  return (
    <section className="wrap auth-layout">
      <div className="panel auth-panel">
        <div className="mini-icon">
          <UserPlus />
        </div>
        <h1>Create your account</h1>
        <p>Join the Village Esports community.</p>
        <ActionForm
          action={signupAction}
          label="Create account"
          className="stack"
        >
          <Field
            label="Full name"
            name="name"
            required
            minLength={2}
            maxLength={80}
          />
          <Field label="Email address" name="email" type="email" required />
          <Field
            label="Password"
            name="password"
            type="password"
            required
            minLength={8}
            maxLength={128}
          />
        </ActionForm>
        <p className="auth-extra">
          Already registered?{" "}
          <Link className="text-link" href="/login">
            Sign in
          </Link>
        </p>
      </div>
    </section>
  );
}
