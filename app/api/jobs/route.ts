import { NextRequest, NextResponse } from "next/server";
import { searchJobs } from "@/lib/queries";
import { demoJobs } from "@/lib/demo-data";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q")?.trim() || "";

  try {
    if (process.env.DEMO_MODE === "true") {
      const q = query.toLowerCase();
      const jobs = q
        ? demoJobs.filter((j) =>
            [j.title, j.company, j.location, ...j.skills.map((s) => s.name)]
              .join(" ")
              .toLowerCase()
              .includes(q)
          )
        : demoJobs;
      return NextResponse.json({ jobs });
    }

    return NextResponse.json({ jobs: await searchJobs(query) });
  } catch (error) {
    console.error("GET /api/jobs failed", error);
    return NextResponse.json(
      { error: "Unable to reach CognoDB. Check your environment variables and database status." },
      { status: 503 }
    );
  }
}
