// frontend/src/app/dashboard/LoginForm.tsx
"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { authenticate } from "@/app/dashboard/actions";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full bg-red-900 text-white py-3 px-4 rounded-sm font-serif tracking-wide text-lg hover:bg-red-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-900 focus-visible:ring-offset-2 disabled:bg-red-400 transition-colors shadow-sm"
    >
      {pending ? "Signing In..." : "Sign In"}
    </button>
  );
}

export default function LoginForm() {
  const [errorMessage, dispatch] = useActionState(authenticate, undefined);

  return (
    <div className="flex items-center justify-center min-h-screen bg-stone-50 dark:bg-gray-950 px-4">
      <div className="w-full max-w-md p-8 space-y-6 bg-white dark:bg-gray-900 rounded-sm shadow-lg border border-stone-200 dark:border-gray-800">
        <div className="flex flex-col items-center text-center">
          <div className="relative h-14 w-14 mb-3">
            <Image
              src="/alpial-logo.png"
              alt="AlpialCanada Logo"
              fill
              sizes="56px"
              className="object-contain"
            />
          </div>
          <h1 className="font-serif text-2xl font-bold text-gray-900 dark:text-gray-100">
            Admin Panel Login
          </h1>
          <p className="mt-1 text-xs uppercase tracking-widest text-stone-500 dark:text-stone-400">
            AlpialCanada
          </p>
        </div>

        <form action={dispatch} className="space-y-5">
          <div>
            <label
              htmlFor="password"
              className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5"
            >
              Admin Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              autoComplete="current-password"
              required
              className="block w-full px-4 py-2.5 border border-stone-300 dark:border-gray-700 rounded-sm shadow-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-amber-600 focus:border-amber-600 transition-colors"
            />
          </div>

          {errorMessage && (
            <div
              className="text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 px-3 py-2 rounded-sm"
              aria-live="assertive"
              role="alert"
            >
              {errorMessage}
            </div>
          )}

          <SubmitButton />
        </form>

        <div className="pt-2 text-center">
          <Link
            href="/"
            className="text-sm text-amber-700 dark:text-amber-500 hover:underline"
          >
            ← Back to Main Site
          </Link>
        </div>
      </div>
    </div>
  );
}