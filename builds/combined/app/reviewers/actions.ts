"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { redeemReviewPass, REVIEW_COOKIE } from "@/lib/reviewer-pass.mjs";

const ACCESS = "/reviewers?track=operator";
const cookieOptions = {
  path: "/reviewers",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict",
} as const;

export async function activateReviewerPass(formData: FormData) {
  const value = formData.get("code");
  const pass = redeemReviewPass(typeof value === "string" ? value.trim() : null);
  if (!pass) redirect(`${ACCESS}&error=pass#reviewer-access`);
  const jar = await cookies();
  jar.set(REVIEW_COOKIE, pass.session, { ...cookieOptions, expires: new Date(pass.expires * 1000) });
  redirect(`${ACCESS}#reviewer-access`);
}

export async function endReviewerSession() {
  (await cookies()).set(REVIEW_COOKIE, "", { ...cookieOptions, maxAge: 0 });
  redirect(`${ACCESS}#reviewer-access`);
}
