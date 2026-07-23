import type { NextRequest } from "next/server";
import { apiError, success } from "@/src/lib/api";
import { requireApiUser } from "@/src/middlewares/auth";
import { fileNamingService } from "@/src/services/file-naming-service";
import { namingPreviewSchema } from "@/src/validators/naming-rule";

export async function POST(request: NextRequest) {
  try {
    requireApiUser(request);
    const input = namingPreviewSchema.parse(await request.json());
    return success({
      filename: fileNamingService.generate(input.fields, input),
      availableTokens: fileNamingService.availableTokens(),
    });
  } catch (error) {
    return apiError(error);
  }
}
