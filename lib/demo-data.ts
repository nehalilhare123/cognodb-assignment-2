import type { Job, Recommendation, SkillGap } from "./queries";

export const demoPeople = [
  { id: "aarav", name: "Aarav Mehta", role: "Frontend Developer" },
  { id: "priya", name: "Priya Shah", role: "Frontend Engineer" },
  { id: "rohan", name: "Rohan Kulkarni", role: "Full Stack Developer" }
];

export const demoJobs: Job[] = [
  {
    id: "job-frontend-01",
    title: "Frontend Developer Intern",
    location: "Nagpur, Maharashtra",
    level: "Intern",
    company: "Hasten Solutions",
    industry: "SaaS",
    skills: [
      { name: "React", level: "required" },
      { name: "JavaScript", level: "required" },
      { name: "CSS", level: "required" },
      { name: "Git", level: "nice-to-have" }
    ]
  },
  {
    id: "job-ui-02",
    title: "UI Engineer",
    location: "Pune, Maharashtra",
    level: "Junior",
    company: "PixelForge",
    industry: "Design tools",
    skills: [
      { name: "React", level: "required" },
      { name: "TypeScript", level: "required" },
      { name: "Figma", level: "nice-to-have" },
      { name: "CSS", level: "required" }
    ]
  },
  {
    id: "job-next-03",
    title: "Next.js Developer",
    location: "Remote — India",
    level: "Junior",
    company: "CloudNest",
    industry: "Cloud software",
    skills: [
      { name: "Next.js", level: "required" },
      { name: "TypeScript", level: "required" },
      { name: "React", level: "required" },
      { name: "GraphQL", level: "nice-to-have" }
    ]
  },
  {
    id: "job-fullstack-04",
    title: "Full Stack Developer",
    location: "Bengaluru, Karnataka",
    level: "Junior",
    company: "DataSpring",
    industry: "Analytics",
    skills: [
      { name: "Node.js", level: "required" },
      { name: "JavaScript", level: "required" },
      { name: "PostgreSQL", level: "required" },
      { name: "React", level: "nice-to-have" }
    ]
  },
  {
    id: "job-frontend-05",
    title: "Frontend Engineer",
    location: "Mumbai, Maharashtra",
    level: "Junior",
    company: "BrightCart",
    industry: "E-commerce",
    skills: [
      { name: "React", level: "required" },
      { name: "TypeScript", level: "required" },
      { name: "Tailwind CSS", level: "nice-to-have" },
      { name: "Git", level: "required" }
    ]
  }
];

export const demoRecommendations: Recommendation[] = [
  { ...demoJobs[0], score: 100, matchedSkills: ["React", "JavaScript", "CSS", "Git"] },
  { ...demoJobs[4], score: 75, matchedSkills: ["React", "TypeScript", "Git"] },
  { ...demoJobs[1], score: 75, matchedSkills: ["React", "TypeScript", "CSS"] },
  { ...demoJobs[2], score: 50, matchedSkills: ["React", "TypeScript"] },
  { ...demoJobs[3], score: 50, matchedSkills: ["JavaScript", "Node.js"] }
];

export const demoGaps: SkillGap[] = [
  { skill: "Next.js", peerCount: 2, jobs: ["Next.js Developer"] },
  { skill: "GraphQL", peerCount: 2, jobs: ["Next.js Developer"] },
  { skill: "Figma", peerCount: 1, jobs: ["UI Engineer"] },
  { skill: "Tailwind CSS", peerCount: 1, jobs: ["Frontend Engineer"] }
];
