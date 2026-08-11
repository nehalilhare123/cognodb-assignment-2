import { NextResponse } from "next/server";
import { getJob } from "@/lib/queries";
import { demoJobs } from "@/lib/demo-data";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    if (process.env.DEMO_MODE === "true") {
      const job = demoJobs.find((item) => item.id === params.id);
      return job
        ? NextResponse.json({ job })
        : NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    const job = await getJob(params.id);
    return job
      ? NextResponse.json({ job })
      : NextResponse.json({ error: "Job not found" }, { status: 404 });
  } catch (error) {
    console.error("GET /api/jobs/[id] failed", error);
    return NextResponse.json({ error: "Unable to load the job." }, { status: 503 });
  }
}
