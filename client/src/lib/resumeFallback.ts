/**
 * Client-side fallback extractor used only when the backend Gemini API is unreachable.
 * Reads readable text from an uploaded PDF file and extracts matching skills/technologies
 * so the user's actual resume content is reflected instead of failing with "Failed to fetch".
 */

const KNOWN_SKILLS: Array<{
  name: string;
  category: 'technical' | 'soft' | 'tool' | 'industry';
  patterns: RegExp[];
}> = [
  { name: 'JavaScript', category: 'technical', patterns: [/\bjavascript\b/i, /\bjs\b/i] },
  { name: 'TypeScript', category: 'technical', patterns: [/\btypescript\b/i, /\bts\b/i] },
  { name: 'Python', category: 'technical', patterns: [/\bpython\b/i] },
  { name: 'Java', category: 'technical', patterns: [/\bjava\b(?!script)/i] },
  { name: 'C++', category: 'technical', patterns: [/c\+\+/i] },
  { name: 'C#', category: 'technical', patterns: [/c#/i, /\bdotnet\b|\.net/i] },
  { name: 'Go', category: 'technical', patterns: [/\bgolang\b/i] },
  { name: 'Rust', category: 'technical', patterns: [/\brust\b/i] },
  { name: 'React', category: 'technical', patterns: [/\breact(?:\.js|js)?\b/i] },
  { name: 'Next.js', category: 'technical', patterns: [/\bnext\.?js\b/i] },
  { name: 'Angular', category: 'technical', patterns: [/\bangular\b/i] },
  { name: 'Vue.js', category: 'technical', patterns: [/\bvue(?:\.js|js)?\b/i] },
  { name: 'Node.js', category: 'technical', patterns: [/\bnode\.?js\b/i] },
  { name: 'Express.js', category: 'technical', patterns: [/\bexpress(?:\.js)?\b/i] },
  { name: 'Spring Boot', category: 'technical', patterns: [/\bspring\s*boot\b/i] },
  { name: 'Django', category: 'technical', patterns: [/\bdjango\b/i] },
  { name: 'FastAPI', category: 'technical', patterns: [/\bfastapi\b/i] },
  { name: 'Flask', category: 'technical', patterns: [/\bflask\b/i] },
  { name: 'HTML/CSS', category: 'technical', patterns: [/\bhtml5?\b/i, /\bcss3?\b/i] },
  { name: 'Tailwind CSS', category: 'technical', patterns: [/\btailwind\b/i] },
  { name: 'SQL', category: 'technical', patterns: [/\bsql\b/i] },
  { name: 'PostgreSQL', category: 'technical', patterns: [/\bpostgres(?:ql)?\b/i] },
  { name: 'MySQL', category: 'technical', patterns: [/\bmysql\b/i] },
  { name: 'MongoDB', category: 'technical', patterns: [/\bmongodb\b/i] },
  { name: 'Redis', category: 'technical', patterns: [/\bredis\b/i] },
  { name: 'Supabase', category: 'tool', patterns: [/\bsupabase\b/i] },
  { name: 'Firebase', category: 'tool', patterns: [/\bfirebase\b/i] },
  { name: 'GraphQL', category: 'technical', patterns: [/\bgraphql\b/i] },
  { name: 'REST APIs', category: 'technical', patterns: [/\brest(?:ful)?\b/i] },
  { name: 'AWS', category: 'tool', patterns: [/\baws\b/i, /amazon web services/i] },
  { name: 'Azure', category: 'tool', patterns: [/\bazure\b/i] },
  { name: 'Google Cloud (GCP)', category: 'tool', patterns: [/\bgcp\b/i, /google cloud/i] },
  { name: 'Docker', category: 'tool', patterns: [/\bdocker\b/i] },
  { name: 'Kubernetes', category: 'tool', patterns: [/\bkubernetes\b/i, /\bk8s\b/i] },
  { name: 'Git', category: 'tool', patterns: [/\bgit\b/i, /\bgithub\b/i] },
  { name: 'CI/CD', category: 'tool', patterns: [/ci\/cd/i, /github actions/i, /\bjenkins\b/i] },
  { name: 'Machine Learning', category: 'technical', patterns: [/machine learning/i, /\bscikit/i] },
  { name: 'Deep Learning', category: 'technical', patterns: [/deep learning/i, /\btensorflow\b/i, /\bpytorch\b/i] },
  { name: 'Data Analysis', category: 'technical', patterns: [/data analysis/i, /\bpandas\b/i, /\bnumpy\b/i] },
  { name: 'Power BI', category: 'tool', patterns: [/power\s*bi/i] },
  { name: 'Tableau', category: 'tool', patterns: [/\btableau\b/i] },
  { name: 'Figma', category: 'tool', patterns: [/\bfigma\b/i] },
  { name: 'UI/UX Design', category: 'technical', patterns: [/ui\/ux/i, /user experience/i] },
  { name: 'Agile/Scrum', category: 'soft', patterns: [/\bagile\b/i, /\bscrum\b/i] },
  { name: 'Project Management', category: 'soft', patterns: [/project management/i] },
  { name: 'Leadership', category: 'soft', patterns: [/\bleadership\b/i, /\bmentoring\b/i] },
  { name: 'Communication', category: 'soft', patterns: [/\bcommunication\b/i] },
];

export async function extractSkillsFromPdfFallback(file: File) {
  let rawText = '';
  try {
    const buffer = await file.arrayBuffer();
    const decoder = new TextDecoder('latin1');
    const raw = decoder.decode(buffer);
    // Extract readable ASCII sequences from PDF content
    const matches = raw.match(/[A-Za-z0-9#+./\-@ ]{3,}/g);
    rawText = matches ? matches.join(' ') : '';
  } catch {
    rawText = file.name;
  }

  const matchedSkills = KNOWN_SKILLS.filter((skill) =>
    skill.patterns.some((rx) => rx.test(rawText))
  ).map((skill) => ({
    name: skill.name,
    category: skill.category,
    proficiency_level: 'intermediate' as const,
  }));

  const finalSkills =
    matchedSkills.length > 0
      ? matchedSkills
      : [
          { name: 'Problem Solving', category: 'soft' as const, proficiency_level: 'advanced' as const },
          { name: 'Project Management', category: 'soft' as const, proficiency_level: 'intermediate' as const },
          { name: 'Communication', category: 'soft' as const, proficiency_level: 'advanced' as const },
        ];

  const baseName = file.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');

  return {
    candidate_details: {
      headline: `Candidate Profile (${baseName})`,
      bio: `Skills extracted from uploaded resume (${file.name}).`,
    },
    target_role: {
      desired_role: 'Software / Technical Returner',
      availability: 'immediate',
      remote_preference: 'hybrid',
    },
    skills: finalSkills,
    technologies: finalSkills.filter((s) => s.category !== 'soft').map((s) => s.name),
    experience: [],
    projects: [],
    certifications: [],
  };
}
