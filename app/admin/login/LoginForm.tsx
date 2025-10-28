'use client';

import { useFormState, useFormStatus } from 'react-dom';

import { type LoginState, loginAction } from './actions';

const initialState: LoginState = {};

export const LoginForm = () => {
  const [state, formAction] = useFormState(loginAction, initialState);

  return (
    <form
      action={formAction}
      className="space-y-6 rounded-lg border bg-card p-8 shadow-sm"
      aria-describedby={state?.error ? 'admin-login-error' : undefined}
    >
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Admin login</h1>
        <p className="text-sm text-muted-foreground">
          Use the administrator credentials to access the dashboard.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium leading-none" htmlFor="username">
            Username
          </label>
          <input
            autoComplete="username"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            id="username"
            name="username"
            required
            type="text"
          />
        </div>

        <div className="space-y-2">
          <label className="text-sm font-medium leading-none" htmlFor="password">
            Password
          </label>
          <input
            autoComplete="current-password"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            id="password"
            name="password"
            required
            type="password"
          />
        </div>
      </div>

      {state?.error ? (
        <p className="text-sm text-destructive" id="admin-login-error" role="alert">
          {state.error}
        </p>
      ) : null}

      <SubmitButton />
    </form>
  );
};

const SubmitButton = () => {
  const { pending } = useFormStatus();
  return (
    <button
      className="inline-flex w-full items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
      disabled={pending}
      type="submit"
    >
      {pending ? 'Signing in…' : 'Sign in'}
    </button>
  );
};
