"use server";

import { revalidatePath } from "next/cache";
import { authorizedDjangoFetch } from "@/lib/session";
import { toActionResult } from "@/lib/action-result";

export type NewLogin = { email: string; generated_password: string };

/** Django enforces who may do this (superusers only). */
export async function createRecordLogin(resource: "staff" | "guardians", publicId: string) {
  const res = await authorizedDjangoFetch(`/api/v1/${resource}/${encodeURIComponent(publicId)}/login`, {
    method: "POST",
  });
  const result = await toActionResult<NewLogin>(res);
  if (result.success) revalidatePath(`/${resource}/${publicId}`);
  return result;
}
