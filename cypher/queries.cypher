// 1. Job search: Job -> Company and Job -> Skill
MATCH (j:Job)-[:POSTED_BY]->(c:Company)
OPTIONAL MATCH (j)-[r:REQUIRES]->(s:Skill)
WHERE $query = ""
   OR toLower(j.title) CONTAINS toLower($query)
   OR toLower(c.name) CONTAINS toLower($query)
   OR toLower(j.location) CONTAINS toLower($query)
   OR toLower(s.name) CONTAINS toLower($query)
WITH j, c, collect({name: s.name, level: r.level}) AS skills
RETURN j, c, skills
ORDER BY j.title
LIMIT 30;

// 2. Multi-hop recommendation:
// Person -> Skill <- Job (two relationship hops from Person to Job)
MATCH (p:Person {id: $personId})-[:HAS_SKILL]->(s:Skill)<-[:REQUIRES]-(j:Job)
WITH p, j, count(DISTINCT s) AS matchedCount, collect(DISTINCT s.name) AS matchedSkills
OPTIONAL MATCH (j)-[:REQUIRES]->(allSkill:Skill)
WITH p, j, matchedCount, matchedSkills, count(DISTINCT allSkill) AS totalSkills
MATCH (j)-[:POSTED_BY]->(c:Company)
RETURN j, c, matchedCount, totalSkills, matchedSkills,
       CASE WHEN totalSkills = 0 THEN 0
            ELSE round(100.0 * matchedCount / totalSkills)
       END AS score
ORDER BY score DESC, matchedCount DESC
LIMIT 8;

// 3. Graph-native skill-gap query:
// Person -> Skill <- Person -> Skill <- Job
// This is intentionally relationship-heavy and awkward to express cleanly
// with relational joins because the useful result is a variable connection path.
MATCH (p:Person {id: $personId})-[:HAS_SKILL]->(shared:Skill)<-[:HAS_SKILL]-(peer:Person)
MATCH (peer)-[:HAS_SKILL]->(gap:Skill)<-[:REQUIRES]-(j:Job)
WHERE peer.id <> p.id
  AND NOT (p)-[:HAS_SKILL]->(gap)
WITH gap, count(DISTINCT peer) AS peerCount,
     collect(DISTINCT j.title)[0..3] AS jobs
RETURN gap.name AS skill, peerCount, jobs
ORDER BY peerCount DESC, gap
LIMIT 6;
