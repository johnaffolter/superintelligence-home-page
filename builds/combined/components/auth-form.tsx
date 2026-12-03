import Link from "next/link";

const ERROR_MESSAGES: Record<string, string> = {
  taken: "That username is already taken. Please choose another.",
  username: "Username must be 3 to 30 characters using letters, numbers, underscores or hyphens.",
  password: "Password must be at least 8 characters.",
  credentials: "Incorrect username or password.",
  rate: "Too many attempts right now. Please wait a few minutes and try again.",
  network: "This network has reached today's sign-up limit. Please try again tomorrow.",
  invalid: "Could not complete that request. Please try again.",
};

const FREE_TIER_PERKS = [
  "Save and export a private reading list.",
  "Vote on stories and analyze research links within free usage limits.",
];

export function AuthForm({
  mode,
  errorCode,
  returnTo,
}: {
  mode: "signin" | "signup";
  errorCode?: string;
  returnTo: string;
}) {
  const isSignUp = mode === "signup";
  const errorMessage = errorCode === undefined
    ? null
    : typeof errorCode === "string" && Object.hasOwn(ERROR_MESSAGES, errorCode)
      ? ERROR_MESSAGES[errorCode]
      : ERROR_MESSAGES.invalid;

  return (
    <div className="auth-card">
      <form method="post" action={isSignUp ? "/api/auth/signup" : "/api/auth/signin"} className="auth-form">
        <h1>{isSignUp ? "Create a free account" : "Sign in"}</h1>
        <p className="auth-lede">
          {isSignUp
            ? "Use a username and password. No email or payment required."
            : returnTo === "/saved"
              ? "Sign in to open your private reading list."
              : "Enter your username and password. If you came from another page, we’ll take you back after sign-in."}
        </p>

        {isSignUp && (
          <>
            <ul className="auth-perks" aria-label="Free account benefits">
              {FREE_TIER_PERKS.map((perk) => (
                <li key={perk}>{perk}</li>
              ))}
            </ul>
            <p className="auth-guest-note">Just reading or checking sources? <Link href="/">Browse without an account</Link>.</p>
          </>
        )}

        {errorMessage && (
          <p className="form-error" role="alert">
            {errorMessage}
          </p>
        )}

        <input type="hidden" name="returnTo" value={returnTo} />

        {/* Honeypot anti-bot field (hidden from assistive tech and human readers) */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="auth-website">Leave this field blank</label>
          <input id="auth-website" type="text" name="website" tabIndex={-1} autoComplete="off" />
        </div>

        <label htmlFor="auth-username">Username</label>
        <input
          id="auth-username"
          name="username"
          type="text"
          required
          minLength={3}
          maxLength={30}
          pattern={String.raw`[A-Za-z0-9_\-]{3,30}`}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={isSignUp ? "auth-username-hint" : undefined}
        />
        {isSignUp && (
          <span id="auth-username-hint" className="field-hint">
            3 to 30 letters, numbers, underscores or hyphens. Shown publicly on reviews.
          </span>
        )}

        <label htmlFor="auth-password">Password</label>
        <input
          id="auth-password"
          name="password"
          type="password"
          required
          minLength={8}
          maxLength={200}
          autoComplete={isSignUp ? "new-password" : "current-password"}
          aria-describedby={isSignUp ? "auth-password-hint" : undefined}
        />
        {isSignUp && (
          <span id="auth-password-hint" className="field-hint">
            Use at least 8 characters. Keep it somewhere safe; there&apos;s no email reset.
          </span>
        )}

        <button type="submit" className="btn-primary auth-submit-btn">
          {isSignUp ? "Create free account" : "Sign in"}
        </button>
        {isSignUp && returnTo === "/saved" && <p className="field-hint">After signing up, you&apos;ll go to your reading list.</p>}

        <p className="auth-switch">
          {isSignUp ? (
            <>
              Already have an account? <Link href={`/signin?returnTo=${encodeURIComponent(returnTo)}`}>Sign in</Link>
            </>
          ) : (
            <>
              Need an account? <Link href={`/signup?returnTo=${encodeURIComponent(returnTo)}`}>Create one free</Link>
            </>
          )}
        </p>
        <p className="auth-switch">
          {!isSignUp && <>Just exploring? <Link href="/">Browse research without an account</Link>. </>}
          Have a reviewer pass? <Link href="/reviewers?track=operator#reviewer-access">Open the moderation sandbox</Link> instead.
        </p>
        {isSignUp && (
          <p className="auth-switch">
            <Link href="/limits">See every limit and how abuse is prevented</Link>
          </p>
        )}
      </form>
    </div>
  );
}
