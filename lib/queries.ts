import { getDriver } from "./db";

export type Job = {
  id: string;
  title: string;
  location: string;
  level: string;
  company: string;
  industry: string;
  skills: { name: string; level: string }[];
};

export type Recommendation = Job & {
  score: number;
  matchedSkills: string[];
};

export type SkillGap = {
  skill: string;
  peerCount: number;
  jobs: string[];
};

function integer(value: unknown) {
  return typeof value === "object" && value !== null && "toNumber" in value
    ? (value as { toNumber: () => number }).toNumber()
    : Number(value);
}

function recordToJob(record: any): Job {
  const j = record.get("j");
  const c = record.get("c");

  return {
    id: String(j.properties.id),
    title: String(j.properties.title),
    location: String(j.properties.location),
    level: String(j.properties.level),
    company: String(c.properties.name),
    industry: String(c.properties.industry),
    skills: (record.get("skills") || []).map((s: any) => ({
      name: String(s.name),
      level: String(s.level),
    })),
  };
}

export async function searchJobs(query = ""): Promise<Job[]> {
  const session = getDriver().session();

  try {
    const result = await session.run(
      `
      MATCH (j:Job)-[:POSTED_BY]->(c:Company)
      OPTIONAL MATCH (j)-[r:REQUIRES]->(s:Skill)
      WHERE $query = ""
         OR toLower(j.title) CONTAINS toLower($query)
         OR toLower(c.name) CONTAINS toLower($query)
         OR toLower(j.location) CONTAINS toLower($query)
         OR toLower(s.name) CONTAINS toLower($query)
      WITH j, c,
           collect(
             CASE
               WHEN s IS NULL THEN NULL
               ELSE {
                 name: s.name,
                 level: coalesce(r.level, "nice-to-have")
               }
             END
           ) AS rawSkills
      RETURN j, c, [x IN rawSkills WHERE x IS NOT NULL] AS skills
      ORDER BY j.title
      LIMIT 30
      `,
      { query }
    );

    return result.records.map(recordToJob);
  } finally {
    await session.close();
  }
}

export async function getJob(id: string): Promise<Job | null> {
  const session = getDriver().session();

  try {
    const result = await session.run(
      `
      MATCH (j:Job {id: $id})-[:POSTED_BY]->(c:Company)
      OPTIONAL MATCH (j)-[r:REQUIRES]->(s:Skill)
      WITH j, c,
           collect(
             CASE
               WHEN s IS NULL THEN NULL
               ELSE {
                 name: s.name,
                 level: coalesce(r.level, "nice-to-have")
               }
             END
           ) AS rawSkills
      RETURN j, c, [x IN rawSkills WHERE x IS NOT NULL] AS skills
      `,
      { id }
    );

    return result.records.length
      ? recordToJob(result.records[0])
      : null;
  } finally {
    await session.close();
  }
}

export async function getRecommendations(
  personId: string
): Promise<Recommendation[]> {
  const session = getDriver().session();

  try {
    const result = await session.run(
      `
      MATCH (p:Person {id: $personId})-[:HAS_SKILL]->(s:Skill)<-[:REQUIRES]-(j:Job)
      WITH p, j,
           count(DISTINCT s) AS matchedCount,
           collect(DISTINCT s.name) AS matchedSkills
      OPTIONAL MATCH (j)-[:REQUIRES]->(allSkill:Skill)
      WITH p, j, matchedCount, matchedSkills,
           count(DISTINCT allSkill) AS totalSkills
      MATCH (j)-[:POSTED_BY]->(c:Company)
      OPTIONAL MATCH (j)-[r:REQUIRES]->(skill:Skill)
      WITH j, c, matchedCount, matchedSkills, totalSkills,
           collect(
             CASE
               WHEN skill IS NULL THEN NULL
               ELSE {
                 name: skill.name,
                 level: coalesce(r.level, "nice-to-have")
               }
             END
           ) AS rawSkills
      RETURN j, c,
             [x IN rawSkills WHERE x IS NOT NULL] AS skills,
             matchedCount,
             matchedSkills,
             CASE
               WHEN totalSkills = 0 THEN 0
               ELSE round(100.0 * matchedCount / totalSkills)
             END AS score
      ORDER BY score DESC, matchedCount DESC, j.title
      LIMIT 8
      `,
      { personId }
    );

    return result.records.map((record) => ({
      ...recordToJob(record),
      score: integer(record.get("score")),
      matchedSkills: record.get("matchedSkills").map(String),
    }));
  } finally {
    await session.close();
  }
}

export async function getSkillGaps(personId: string): Promise<SkillGap[]> {
  const session = getDriver().session();

  try {
    const result = await session.run(
      `
      MATCH (p:Person {id: $personId})-[:HAS_SKILL]->(shared:Skill)<-[:HAS_SKILL]-(peer:Person)
      MATCH (peer)-[:HAS_SKILL]->(gap:Skill)<-[:REQUIRES]-(j:Job)
      WHERE peer.id <> p.id
        AND NOT (p)-[:HAS_SKILL]->(gap)
      WITH gap,
           count(DISTINCT peer) AS peerCount,
           collect(DISTINCT j.title)[0..3] AS jobs
      RETURN gap.name AS skill, peerCount, jobs
      ORDER BY peerCount DESC, gap
      LIMIT 6
      `,
      { personId }
    );

    return result.records.map((record) => ({
      skill: String(record.get("skill")),
      peerCount: integer(record.get("peerCount")),
      jobs: record.get("jobs").map(String),
    }));
  } finally {
    await session.close();
  }
}

export async function getPeople(): Promise<
  { id: string; name: string; role: string }[]
> {
  const session = getDriver().session();

  try {
    const result = await session.run(
      `
      MATCH (p:Person)
      RETURN p.id AS id, p.name AS name, p.role AS role
      ORDER BY p.name
      `,
      {}
    );

    return result.records.map((r) => ({
      id: String(r.get("id")),
      name: String(r.get("name")),
      role: String(r.get("role")),
    }));
  } finally {
    await session.close();
  }
}