import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "SkillPath — Graph-powered career explorer",
  description: "A CognoDB graph database application for exploring jobs, skills and career connections."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
