import { NextRequest, NextResponse } from "next/server";
import { getRecommendations, getSkillGaps } from "@/lib/queries";
import { demoGaps, demoRecommendations } from "@/lib/demo-data";

export async function GET(request: NextRequest) {
  const personId = request.nextUrl.searchParams.get("personId") || "aarav";

  try {
    if (process.env.DEMO_MODE === "true") {
      return NextResponse.json({
        recommendations: demoRecommendations,
        gaps: demoGaps
      });
    }

    const [recommendations, gaps] = await Promise.all([
      getRecommendations(personId),
      getSkillGaps(personId)
    ]);

    return NextResponse.json({ recommendations, gaps });
  } catch (error) {
    console.error("GET /api/recommendations failed", error);
    return NextResponse.json(
      { error: "Unable to build graph recommendations from CognoDB." },
      { status: 503 }
    );
  }
}
