import dotenv from "dotenv";
import neo4j from "neo4j-driver";

dotenv.config({ path: ".env.local" });

const uri = process.env.COGNODB_URI;
const user = process.env.COGNODB_USER || "cognodb";
const password = process.env.COGNODB_PASSWORD;

if (!uri || !password) {
  throw new Error("Set COGNODB_URI and COGNODB_PASSWORD before running npm run seed.");
}

const driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
const session = driver.session();

const people = [
  { id: "aarav", name: "Aarav Mehta", role: "Frontend Developer", location: "Nagpur" },
  { id: "priya", name: "Priya Shah", role: "Frontend Engineer", location: "Pune" },
  { id: "rohan", name: "Rohan Kulkarni", role: "Full Stack Developer", location: "Bengaluru" },
  { id: "meera", name: "Meera Joshi", role: "UI Engineer", location: "Mumbai" },
  { id: "dev", name: "Dev Patel", role: "Frontend Engineer", location: "Hyderabad" }
];

const skills = [
  ["JavaScript", "Language"], ["TypeScript", "Language"], ["React", "Frontend"],
  ["Next.js", "Frontend"], ["CSS", "Frontend"], ["Tailwind CSS", "Frontend"],
  ["Node.js", "Backend"], ["GraphQL", "API"], ["Git", "Tooling"],
  ["Figma", "Design"], ["PostgreSQL", "Database"], ["Docker", "DevOps"]
];

const companies = [
  ["Hasten Solutions", "SaaS"], ["PixelForge", "Design tools"], ["CloudNest", "Cloud software"],
  ["DataSpring", "Analytics"], ["BrightCart", "E-commerce"]
];

const jobs = [
  ["job-frontend-01", "Frontend Developer Intern", "Nagpur, Maharashtra", "Intern", "Hasten Solutions",
    [["React", "required"], ["JavaScript", "required"], ["CSS", "required"], ["Git", "nice-to-have"]]],
  ["job-ui-02", "UI Engineer", "Pune, Maharashtra", "Junior", "PixelForge",
    [["React", "required"], ["TypeScript", "required"], ["Figma", "nice-to-have"], ["CSS", "required"]]],
  ["job-next-03", "Next.js Developer", "Remote — India", "Junior", "CloudNest",
    [["Next.js", "required"], ["TypeScript", "required"], ["React", "required"], ["GraphQL", "nice-to-have"]]],
  ["job-fullstack-04", "Full Stack Developer", "Bengaluru, Karnataka", "Junior", "DataSpring",
    [["Node.js", "required"], ["JavaScript", "required"], ["PostgreSQL", "required"], ["React", "nice-to-have"]]],
  ["job-frontend-05", "Frontend Engineer", "Mumbai, Maharashtra", "Junior", "BrightCart",
    [["React", "required"], ["TypeScript", "required"], ["Tailwind CSS", "nice-to-have"], ["Git", "required"]]]
];

const personSkills: Record<string, string[]> = {
  aarav: ["JavaScript", "TypeScript", "React", "CSS", "Git", "Node.js"],
  priya: ["React", "TypeScript", "Next.js", "GraphQL", "Git"],
  rohan: ["JavaScript", "Node.js", "PostgreSQL", "React", "Docker", "Git"],
  meera: ["React", "CSS", "Figma", "Tailwind CSS", "Git"],
  dev: ["React", "TypeScript", "Next.js", "Tailwind CSS", "GraphQL", "Git"]
};

async function main() {
  await session.executeWrite(async (tx) => {
    await tx.run(`
      CREATE CONSTRAINT person_id IF NOT EXISTS FOR (p:Person) REQUIRE p.id IS UNIQUE
    `);
    await tx.run(`
      CREATE CONSTRAINT job_id IF NOT EXISTS FOR (j:Job) REQUIRE j.id IS UNIQUE
    `);
    await tx.run(`
      CREATE CONSTRAINT skill_name IF NOT EXISTS FOR (s:Skill) REQUIRE s.name IS UNIQUE
    `);
    await tx.run(`
      CREATE CONSTRAINT company_name IF NOT EXISTS FOR (c:Company) REQUIRE c.name IS UNIQUE
    `);

    await tx.run(`
      UNWIND $people AS p
      MERGE (n:Person {id: p.id})
      SET n.name = p.name, n.role = p.role, n.location = p.location
    `, { people });

    await tx.run(`
      UNWIND $skills AS row
      MERGE (s:Skill {name: row[0]})
      SET s.category = row[1]
    `, { skills });

    await tx.run(`
      UNWIND $companies AS row
      MERGE (c:Company {name: row[0]})
      SET c.industry = row[1]
    `, { companies });

    for (const [id, title, location, level, company, requiredSkills] of jobs) {
      await tx.run(`
        MATCH (c:Company {name: $company})
        MERGE (j:Job {id: $id})
        SET j.title = $title, j.location = $location, j.level = $level
        MERGE (j)-[:POSTED_BY]->(c)
      `, { id, title, location, level, company });

      await tx.run(`
        MATCH (j:Job {id: $id})
        UNWIND $requiredSkills AS row
        MATCH (s:Skill {name: row[0]})
        MERGE (j)-[r:REQUIRES]->(s)
        SET r.level = row[1]
      `, { id, requiredSkills });
    }

    for (const [personId, skillNames] of Object.entries(personSkills)) {
      await tx.run(`
        MATCH (p:Person {id: $personId})
        UNWIND $skillNames AS skillName
        MATCH (s:Skill {name: skillName})
        MERGE (p)-[r:HAS_SKILL]->(s)
        SET r.level = CASE
          WHEN skillName IN ["React", "JavaScript", "TypeScript"] THEN "advanced"
          ELSE "working"
        END
      `, { personId, skillNames });
    }

    await tx.run(`
      MATCH (a:Person {id: "aarav"}), (b:Person {id: "priya"}),
            (c:Person {id: "rohan"}), (d:Person {id: "meera"}), (e:Person {id: "dev"})
      MERGE (a)-[:CONNECTED_TO]->(b)
      MERGE (a)-[:CONNECTED_TO]->(c)
      MERGE (b)-[:CONNECTED_TO]->(d)
      MERGE (b)-[:CONNECTED_TO]->(e)
      MERGE (c)-[:CONNECTED_TO]->(e)
    `);
  });

  console.log("SkillPath seed complete.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await session.close();
    await driver.close();
  });
