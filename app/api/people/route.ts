import { NextResponse } from "next/server";
import { getPeople } from "@/lib/queries";
import { demoPeople } from "@/lib/demo-data";

export async function GET() {
  try {
    if (process.env.DEMO_MODE === "true") {
      return NextResponse.json({ people: demoPeople });
    }
    return NextResponse.json({ people: await getPeople() });
  } catch (error) {
    console.error("GET /api/people failed", error);
    return NextResponse.json(
      { error: "Unable to load candidate profiles from CognoDB." },
      { status: 503 }
    );
  }
}
