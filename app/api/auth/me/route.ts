import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { requireApiUser } from "@/src/middlewares/auth";

export async function GET(request: NextRequest) {
  try {
    const user = requireApiUser(request);
    return success({
      id: Number(user.sub),
      name: user.name,
      email: user.email,
      role: user.role,
    });
  } catch (error) {
    return apiError(error);
  }
}
