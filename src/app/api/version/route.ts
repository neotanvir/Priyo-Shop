import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function GET() {
  const version = process.env.PRIYO_APP_VERSION ?? "unknown";
  const commit = process.env.PRIYO_BUILD_COMMIT ?? "unknown";

  return NextResponse.json(
    {
      status: "online",
      application: "Priyo Shop",
      version,
      commit,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV ?? "production",
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        "X-Priyo-Version": version,
        "X-Priyo-Commit": commit,
      },
    },
  );
}
