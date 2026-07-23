import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "@/src/lib/errors";

export function success<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function apiError(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      {
        success: false,
        error: { code: error.code, message: error.message, details: error.details },
      },
      { status: error.status },
    );
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Los datos enviados no son válidos.",
          details: error.flatten(),
        },
      },
      { status: 422 },
    );
  }
  console.error(error);
  return NextResponse.json(
    {
      success: false,
      error: { code: "INTERNAL_ERROR", message: "Ocurrió un error inesperado." },
    },
    { status: 500 },
  );
}
