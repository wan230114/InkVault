import { NextResponse } from "next/server";
import { readVaultSettings, setActiveVaultPath } from "@/lib/vault";

export async function GET() {
  try {
    return NextResponse.json(await readVaultSettings());
  } catch (error) {
    console.error("Error fetching vault settings:", error);
    return NextResponse.json({ error: "Failed to fetch vault settings" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { path } = body as { path?: string | null };
    const settings = await setActiveVaultPath(path || null);
    return NextResponse.json(settings);
  } catch (error) {
    console.error("Error opening vault:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to open vault" },
      { status: 400 }
    );
  }
}
