import Link from "next/link";

const ERROR_MESSAGES: Record<string, string> = {
  taken: "That username is already taken. Please choose another.",
  username: "Username must be 3 to 30 characters using letters, numbers, underscores or hyphens.",
  password: "Password must be at least 8 characters.",
  email: "Enter a valid email address or leave it blank.",
  credentials: "Incorrect username or password.",
  rate: "Too many attempts right now. Please wait a few minutes and try again.",
  network: "This network has reached today's sign-up limit. Please try again tomorrow.",
  invalid: "Could not complete that request. Please try again.",
};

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
  const returnsToStory = /^\/stories\/\d+(?:[?#]|$)/.test(returnTo);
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
            ? "Vote on stories and keep a private reading list. You only need a username and password. No email or payment required."
            : returnTo === "/saved"
              ? "Sign in to open your private reading list."
              : "Enter your username and password. If you came from another page, we’ll take you back after sign-in."}
        </p>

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

        {isSignUp && <>
          <label htmlFor="auth-email">Email (optional)</label>
          <input type="email" id="auth-email" name="email" autoComplete="email" maxLength={254} aria-describedby="auth-email-hint" />
          <span id="auth-email-hint" className="field-hint">Leave blank for class practice. If provided, it is stored with your account, not used for sign-in or password resets.</span>
        </>}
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
        {isSignUp && returnTo === "/saved" && <p className="field-hint">Your reading list opens first. Choose Save on any story to add it.</p>}
        {returnsToStory ? (
          <p className="auth-guest-note">You&apos;ll return to the story after {isSignUp ? "creating an account" : "signing in"}. Choose Vote or Save on the story. Nothing is voted on or saved automatically. <Link href={returnTo}>Return to the story without an account</Link>.</p>
        ) : isSignUp && <p className="auth-guest-note"><Link href="/#research-controls">Browse research without an account</Link></p>}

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
          <details className="research-paths-more auth-switch">
            <summary>What else can I do?</summary>
            <p>Vote on stories and analyze research links within the <Link href="/limits">free usage limits</Link>. Reading stories, checking sources, and inspecting the method do not require an account.</p>
          </details>
        )}
      </form>
    </div>
  );
}
