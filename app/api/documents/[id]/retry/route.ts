import type { NextRequest } from "next/server";
import { POST as processDocument } from "../process/route";

export const runtime = "nodejs";

export function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  return processDocument(request, context);
}
