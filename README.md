# SkillPath — CognoDB Graph Database Application

SkillPath is a small full-stack career explorer built for the Wexa AI take-home assignment. It uses **CognoDB** as the graph data layer and the official **Neo4j JavaScript driver** to execute parameterized openCypher queries.

## What the application does

A user selects a candidate profile and gets:

1. Job recommendations ranked by the percentage of required skills already owned by the candidate.
2. A second-degree **skill-gap view** discovered through other people who share a skill with the candidate.
3. A searchable job explorer across job titles, companies, locations and skills.
4. A job detail view showing the connected company and required skills.

The use case deliberately makes relationships central: a job is connected to skills and a company, while people are connected to skills and other people.

## Why a graph database?

A relational database could store the same entities, but the interesting questions in SkillPath are path questions.

For example:

- `Person → HAS_SKILL → Skill ← REQUIRES ← Job` finds jobs through shared skills.
- `Person → Skill ← Person → Skill ← Job` discovers skills used by similar people that the candidate does not yet have.
- `Job → Company` and `Job → Skill` can be returned together as a connected subgraph.

The second query becomes increasingly join-heavy in a relational schema because the application is not asking for a single table attribute; it is asking for useful paths through a network of people, skills and jobs. In Cypher, the relationship pattern is directly visible in the query and can be extended without redesigning a fixed set of join tables.

## Data model

```text
(:Person)
  ├─[:HAS_SKILL {level} ]─→ (:Skill)
  └─[:CONNECTED_TO]────────→ (:Person)

(:Job)
  ├─[:REQUIRES {level}]────→ (:Skill)
  └─[:POSTED_BY]───────────→ (:Company)
```

### Node properties

| Node | Properties |
|---|---|
| Person | `id`, `name`, `role`, `location` |
| Skill | `name`, `category` |
| Job | `id`, `title`, `location`, `level` |
| Company | `name`, `industry` |

### Relationships

| Relationship | Meaning | Properties |
|---|---|---|
| `HAS_SKILL` | Person has Skill | `level` |
| `REQUIRES` | Job requires Skill | `level` |
| `POSTED_BY` | Job belongs to Company | — |
| `CONNECTED_TO` | People have a professional connection | — |

## Architecture

```text
Browser
   │
   ▼
Next.js UI
   │
   ├── /api/jobs
   ├── /api/people
   └── /api/recommendations
           │
           ▼
     Neo4j JS Driver
           │
           ▼
       CognoDB Cloud
       openCypher/Bolt
```

Connection secrets are read only from environment variables. No credentials are stored in the repository.

## Main graph queries

### 1. Search

`app/api/jobs/route.ts` searches jobs by title, company, location or skill and returns the connected skills.

### 2. Recommendations — multi-hop traversal

```cypher
MATCH (p:Person {id: $personId})-[:HAS_SKILL]->(s:Skill)<-[:REQUIRES]-(j:Job)
```

This is a two-hop traversal from a person to a job through a shared skill. The query then calculates a simple match percentage from matched required skills.

### 3. Skill gaps — graph-native traversal

```cypher
MATCH (p:Person {id: $personId})-[:HAS_SKILL]->(shared:Skill)<-[:HAS_SKILL]-(peer:Person)
MATCH (peer)-[:HAS_SKILL]->(gap:Skill)<-[:REQUIRES]-(j:Job)
```

This finds a skill through a peer who shares a skill with the selected candidate, then checks whether that skill is useful for an actual job. The result is intentionally based on relationship paths rather than a flat skills table.

All application queries use parameters such as `$personId` and `$query`; Cypher strings are never built by concatenating user input.

## Seed data

`npm run seed` creates realistic demo data:

- 5 people
- 12 skills
- 5 companies
- 5 jobs
- person-to-skill relationships
- job-to-skill relationships
- professional connections

The script uses `MERGE`, so running it again does not intentionally duplicate the graph.

## Local setup

### 1. Create CognoDB

Create a free instance from the CognoDB Cloud console:

https://console.cognodb.com/signup

The assignment specifies a `c0` free instance and a Bolt URI in the form:

`bolt+s://<instance-id>.databases.cognodb.cloud`

Save the generated password immediately because it is shown once.

### 2. Configure environment variables

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Then set:

```env
COGNODB_URI=bolt+s://<instance-id>.databases.cognodb.cloud
COGNODB_USER=cognodb
COGNODB_PASSWORD=<your-password>
DEMO_MODE=false
```

### 3. Install and seed

```bash
npm install
npm run seed
```

### 4. Run

```bash
npm run dev
```

Open `http://localhost:3000`.

### UI preview without CognoDB

For a local visual preview only:

```env
DEMO_MODE=true
```

This uses the same UI with an in-memory demo dataset. The normal submission should use `DEMO_MODE=false` and a live CognoDB instance.

## Error handling

If CognoDB is unreachable or credentials are missing, API routes return HTTP `503` and the UI displays a connection error instead of crashing. Loading and empty states are also implemented.

## Project structure

```text
skillpath/
├── app/
│   ├── api/
│   │   ├── jobs/
│   │   ├── people/
│   │   └── recommendations/
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── cypher/
│   ├── queries.cypher
│   └── schema.cypher
├── lib/
│   ├── db.ts
│   ├── demo-data.ts
│   └── queries.ts
├── scripts/
│   └── seed.ts
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Screenshots

Before submitting, run the app against the seeded CognoDB instance and add 2–3 screenshots here showing:

1. Recommendation dashboard.
2. Skill-gap panel.
3. Job detail/search state.

Suggested filenames:

```text
docs/dashboard.png
docs/skill-gaps.png
docs/job-detail.png
```

## Deployment

A simple deployment option is Vercel:

1. Push this repository to GitHub.
2. Import it into Vercel.
3. Add `COGNODB_URI`, `COGNODB_USER`, `COGNODB_PASSWORD`, and `DEMO_MODE=false` as project environment variables.
4. Deploy.
5. Keep the CognoDB instance running while the assignment is being evaluated.

The app has no custom SDK dependency; it uses the official `neo4j-driver` package against CognoDB's Bolt endpoint.

## Submission checklist

- [ ] GitHub repository is pushed.
- [ ] CognoDB instance is seeded.
- [ ] `DEMO_MODE=false`.
- [ ] Hosted application link works.
- [ ] README contains the graph model and screenshots.
- [ ] Short screen recording demonstrates recommendation, skill-gap and search flows.
- [ ] Repository contains no `.env.local` or database password.
- [ ] Email repository URL and demo link to `hr@wexa.ai` with subject `CognoDB Assignment 2 – <Your Name>`.

## Assignment alignment

The implementation covers the requested areas: thoughtful labeled nodes and typed relationships, seed data, multi-hop and graph-oriented Cypher, parameterized Neo4j-driver queries, a usable web UI, environment-based secrets, graceful database errors, README documentation, and a structure suitable for a GitHub repository.

The Wexa assignment asks candidates to deliver a GitHub repository, hosted demo and short screen recording within 48 hours. 
