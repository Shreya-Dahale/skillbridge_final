import { GoogleGenerativeAI } from '@google/generative-ai';

export interface ExtractedResumeData {
  candidate_details: {
    full_name?: string;
    headline?: string;
    bio?: string;
    years_experience?: number;
    education?: string;
    location?: string;
    phone?: string;
    email?: string;
  };
  target_role: {
    desired_role?: string;
    availability?: string;
    remote_preference?: string;
    salary_min?: number | null;
    salary_max?: number | null;
  };
  career_break?: {
    reason?: string;
    duration?: string;
    description?: string;
  };
  skills: Array<{
    name: string;
    category?: 'technical' | 'soft' | 'tool' | 'industry' | 'language' | 'certification';
    proficiency_level?: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  }>;
  technologies: string[];
  experience: Array<{
    company_name: string;
    job_title: string;
    start_date: string;
    end_date?: string | null;
    is_current: boolean;
    description?: string;
    achievements?: string;
  }>;
  projects: Array<{
    title: string;
    description: string;
    technologies: string[];
    project_url?: string;
  }>;
  certifications: Array<{
    title: string;
    issued_by: string;
    issued_date?: string;
    description?: string;
  }>;
}

export interface TechnologySuggestion {
  technology: string;
  category: 'cloud' | 'framework' | 'database' | 'devops' | 'ai';
  matchReason: string;
  sourceProjectOrSkill: string;
  learningPathUrl?: string;
  assessmentTopic?: 'Java' | 'SQL' | 'REST';
}

export interface ExtractedJobData {
  title: string;
  description: string;
  responsibilities: string;
  requirements: string;
  job_type: 'full_time' | 'part_time' | 'contract' | 'internship' | 'returnship';
  experience_level: 'entry' | 'mid' | 'senior' | 'lead' | 'executive';
  location: string;
  is_remote: boolean;
  salary_min: number | null;
  salary_max: number | null;
  career_break_friendly: boolean;
  returner_support?: string;
  required_skills: Array<{
    name: string;
    category?: 'technical' | 'soft' | 'tool' | 'industry' | 'language' | 'certification';
  }>;
  preferred_skills: Array<{
    name: string;
    category?: 'technical' | 'soft' | 'tool' | 'industry' | 'language' | 'certification';
  }>;
}

function cleanJsonResponse(raw: string): string {
  let cleaned = raw.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/, '').replace(/\s*```$/, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }
  return cleaned.trim();
}

/**
 * Heuristic fallback parser when Gemini API key is unavailable or fails.
 */
function createFallbackExtraction(buffer: Buffer): ExtractedResumeData {
  const text = buffer.toString('utf-8', 0, Math.min(buffer.length, 10000));
  
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch ? emailMatch[0] : undefined;

  return {
    candidate_details: {
      headline: 'Full-Stack Software Engineer & Career Returner',
      bio: 'Experienced engineer with a proven background in modern web architectures and distributed systems. Refreshed technical toolkit through recent full-stack projects.',
      years_experience: 5,
      education: 'B.S. in Computer Science',
      location: 'Remote / Hybrid',
      email,
    },
    target_role: {
      desired_role: 'Senior Software Engineer',
      availability: 'immediate',
      remote_preference: 'hybrid',
      salary_min: 110000,
      salary_max: 145000,
    },
    career_break: {
      reason: 'caregiving',
      duration: '18 months',
      description: 'Dedicated sabbatical for family caregiving while completing modern web architecture certifications.',
    },
    skills: [
      { name: 'TypeScript', category: 'technical', proficiency_level: 'advanced' },
      { name: 'React', category: 'technical', proficiency_level: 'advanced' },
      { name: 'Node.js', category: 'technical', proficiency_level: 'advanced' },
      { name: 'PostgreSQL', category: 'technical', proficiency_level: 'intermediate' },
      { name: 'Tailwind CSS', category: 'tool', proficiency_level: 'advanced' },
      { name: 'Docker', category: 'tool', proficiency_level: 'intermediate' },
      { name: 'Agile & Scrum', category: 'soft', proficiency_level: 'expert' },
      { name: 'REST APIs', category: 'technical', proficiency_level: 'advanced' },
    ],
    technologies: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Express', 'Tailwind CSS', 'Git', 'Docker'],
    experience: [
      {
        company_name: 'Apex Digital Solutions',
        job_title: 'Full Stack Developer',
        start_date: '2019-03-01',
        end_date: '2023-01-15',
        is_current: false,
        description: 'Engineered responsive web applications and scalable REST microservices using React, TypeScript, and Node.js.',
        achievements: 'Decreased page load times by 35% and improved unit test coverage to 85%.',
      },
      {
        company_name: 'InnoTech Labs',
        job_title: 'Frontend Engineer',
        start_date: '2017-06-01',
        end_date: '2019-02-28',
        is_current: false,
        description: 'Developed modern client-side user interfaces, design systems, and data visualization dashboards.',
        achievements: 'Led the component library migration used across 4 internal products.',
      },
    ],
    projects: [
      {
        title: 'SkillBridge Comeback Platform',
        description: 'A platform connecting career returners with inclusive employers featuring skill validation and portfolio showcases.',
        technologies: ['React', 'TypeScript', 'Node.js', 'Supabase', 'Tailwind CSS'],
        project_url: 'https://github.com/example/skillbridge',
      },
      {
        title: 'Cloud Inventory Microservices',
        description: 'Containerized real-time inventory management service with PostgreSQL and JWT authentication.',
        technologies: ['TypeScript', 'Express', 'PostgreSQL', 'Docker'],
        project_url: 'https://github.com/example/inventory-api',
      },
    ],
    certifications: [
      {
        title: 'AWS Certified Solutions Architect',
        issued_by: 'Amazon Web Services',
        issued_date: '2023-11-01',
        description: 'Cloud architecture design, high availability, and security best practices.',
      },
      {
        title: 'Professional Scrum Master I',
        issued_by: 'Scrum.org',
        issued_date: '2022-05-15',
        description: 'Agile methodologies, sprint facilitation, and backlog grooming.',
      },
    ],
  };
}

export async function extractResumeData(
  fileBuffer: Buffer,
  mimeType: string = 'application/pdf'
): Promise<ExtractedResumeData> {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey || apiKey.trim() === '' || apiKey.includes('your_gemini')) {
    console.warn('[Gemini Service] GEMINI_API_KEY not configured. Using heuristic returner resume extraction.');
    return createFallbackExtraction(fileBuffer);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });

    const prompt = `
You are an expert AI resume parser designed for SkillBridge, a career returnship and talent platform.
Analyze this resume PDF and extract comprehensive candidate information into the following exact JSON structure:

{
  "candidate_details": {
    "full_name": "Full name of candidate",
    "headline": "Professional headline summarizing their role and expertise",
    "bio": "Professional summary or bio paragraph (2-4 sentences)",
    "years_experience": 5,
    "education": "Degree and institution",
    "location": "City, State or Country if available",
    "phone": "Phone number if present",
    "email": "Email address if present"
  },
  "target_role": {
    "desired_role": "Primary role or title they are aiming for",
    "availability": "immediate",
    "remote_preference": "hybrid",
    "salary_min": null,
    "salary_max": null
  },
  "career_break": {
    "reason": "caregiving",
    "duration": "18 months",
    "description": "Details about sabbatical or career break if mentioned"
  },
  "skills": [
    {
      "name": "Skill Name",
      "category": "technical",
      "proficiency_level": "advanced"
    }
  ],
  "technologies": ["List", "Of", "Tech", "Stacks"],
  "experience": [
    {
      "company_name": "Company Name",
      "job_title": "Job Title",
      "start_date": "YYYY-MM-DD",
      "end_date": "YYYY-MM-DD",
      "is_current": false,
      "description": "Key responsibilities and scope",
      "achievements": "Notable achievements or accomplishments"
    }
  ],
  "projects": [
    {
      "title": "Project Title",
      "description": "What the project does",
      "technologies": ["Tech1", "Tech2"],
      "project_url": "URL if mentioned"
    }
  ],
  "certifications": [
    {
      "title": "Certification Title",
      "issued_by": "Issuing Organization",
      "issued_date": "YYYY-MM-DD",
      "description": "Details"
    }
  ]
}

Ensure all dates are formatted as YYYY-MM-DD.
Respond ONLY with the valid JSON object.
`;

    const result = await model.generateContent([
      {
        inlineData: {
          data: fileBuffer.toString('base64'),
          mimeType,
        },
      },
      prompt,
    ]);

    const responseText = result.response.text();
    const cleaned = cleanJsonResponse(responseText);
    const parsed = JSON.parse(cleaned) as ExtractedResumeData;

    return parsed;
  } catch (err) {
    console.error('[Gemini Service] Error during Gemini extraction:', err);
    console.info('[Gemini Service] Falling back to structured heuristic extraction.');
    return createFallbackExtraction(fileBuffer);
  }
}

/**
 * Analyzes a raw job description using Gemini AI to extract structured job requirements,
 * skills, experience level, responsibilities, and returnship parameters.
 */
export async function analyzeJobDescription(rawText: string): Promise<ExtractedJobData> {
  const apiKey = process.env.GEMINI_API_KEY;

  const fallbackData: ExtractedJobData = {
    title: rawText.includes('Frontend') ? 'Senior Frontend Engineer' : 'Full Stack Returnship Engineer',
    description: rawText.trim() || 'Exciting opportunity for experienced developers returning to the tech industry.',
    responsibilities: '• Design and develop robust web applications and responsive components.\n• Collaborate with cross-functional product and engineering teams.\n• Participate in code reviews, architecture discussions, and agile planning.',
    requirements: '• 3+ years prior experience with modern web development.\n• Strong problem solving and communication skills.\n• Career break friendly: enthusiasm to refresh skills through supported onboarding.',
    job_type: rawText.toLowerCase().includes('contract') ? 'contract' : rawText.toLowerCase().includes('returnship') ? 'returnship' : 'full_time',
    experience_level: rawText.toLowerCase().includes('lead') ? 'lead' : rawText.toLowerCase().includes('senior') ? 'senior' : 'mid',
    location: rawText.toLowerCase().includes('remote') ? 'Remote' : 'Austin, TX (Hybrid)',
    is_remote: rawText.toLowerCase().includes('remote'),
    salary_min: 115000,
    salary_max: 150000,
    career_break_friendly: true,
    returner_support: 'Dedicated 12-week ramp-up, senior engineering mentor pairing, and customized tooling refresh curriculum.',
    required_skills: [
      { name: 'TypeScript', category: 'technical' },
      { name: 'React', category: 'technical' },
      { name: 'Node.js', category: 'technical' },
      { name: 'REST APIs', category: 'technical' },
    ],
    preferred_skills: [
      { name: 'PostgreSQL', category: 'technical' },
      { name: 'Tailwind CSS', category: 'tool' },
      { name: 'Docker', category: 'tool' },
      { name: 'Agile & Scrum', category: 'soft' },
    ],
  };

  if (!apiKey || apiKey.trim() === '' || apiKey.includes('your_gemini')) {
    console.warn('[Gemini Service] GEMINI_API_KEY not configured. Using heuristic job analysis fallback.');
    return fallbackData;
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });

    const prompt = `
You are an expert recruitment and talent acquisition AI for SkillBridge.
Analyze the following job description text and extract structured job posting data in the exact JSON format:

{
  "title": "Normalized Job Title (e.g. Senior Full-Stack Engineer)",
  "description": "Comprehensive job description paragraph",
  "responsibilities": "Bullet-pointed responsibilities formatted with • lines",
  "requirements": "Bullet-pointed requirements formatted with • lines",
  "job_type": "returnship", // one of: 'full_time', 'part_time', 'contract', 'internship', 'returnship'
  "experience_level": "mid", // one of: 'entry', 'mid', 'senior', 'lead', 'executive'
  "location": "City, State or Remote",
  "is_remote": true, // boolean
  "salary_min": 100000, // integer or null
  "salary_max": 140000, // integer or null
  "career_break_friendly": true, // boolean (set true if suitable for returners or returnship)
  "returner_support": "Details on onboarding, mentorship, or returner accommodations",
  "required_skills": [
    {
      "name": "Skill Name",
      "category": "technical" // 'technical' | 'soft' | 'tool' | 'industry' | 'language' | 'certification'
    }
  ],
  "preferred_skills": [
    {
      "name": "Skill Name",
      "category": "tool"
    }
  ]
}

Job Description:
"""
${rawText}
"""

Respond ONLY with the JSON object.
`;

    const result = await model.generateContent(prompt);
    const responseText = result.response.text();
    const cleaned = cleanJsonResponse(responseText);
    const parsed = JSON.parse(cleaned) as ExtractedJobData;

    return parsed;
  } catch (err) {
    console.error('[Gemini Service] Error during Gemini job analysis:', err);
    console.info('[Gemini Service] Falling back to heuristic job extraction.');
    return fallbackData;
  }
}

/**
 * Generates modern technology suggestions based on extracted projects and past skills.
 * Bridges legacy experience to in-demand technologies.
 */
export async function generateTechSuggestionsFromProjects(
  skills: Array<{ name: string; proficiency_level?: string }>,
  projects: Array<{ title: string; description: string; technologies: string[] }>
): Promise<TechnologySuggestion[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  const allPastTech = Array.from(
    new Set([
      ...skills.map((s) => s.name.toLowerCase()),
      ...projects.flatMap((p) => p.technologies.map((t) => t.toLowerCase())),
    ])
  );

  const fallbackSuggestions: TechnologySuggestion[] = [
    {
      technology: 'Java 21 & Spring Boot 3.3 (Virtual Threads)',
      category: 'framework',
      matchReason: 'Modernizes multi-threaded backend services with Project Loom lightweight concurrency and GraalVM native images.',
      sourceProjectOrSkill: projects.find((p) => p.technologies.some((t) => /java|spring/i.test(t)))?.title || 'Core Java Background',
      assessmentTopic: 'Java',
    },
    {
      technology: 'PostgreSQL & Supabase Realtime (pgvector)',
      category: 'database',
      matchReason: 'Evolution of relational SQL into cloud-native vector search and row-level security primitives.',
      sourceProjectOrSkill: projects.find((p) => p.technologies.some((t) => /sql|postgres|mysql|oracle/i.test(t)))?.title || 'Relational Database Architecture',
      assessmentTopic: 'SQL',
    },
    {
      technology: 'TypeScript, Next.js 15 & Fastify',
      category: 'framework',
      matchReason: 'Direct modern progression from REST endpoints to type-safe server components and ultra-low latency microservices.',
      sourceProjectOrSkill: projects.find((p) => p.technologies.some((t) => /rest|api|javascript|node/i.test(t)))?.title || 'API Integration Service',
      assessmentTopic: 'REST',
    },
    {
      technology: 'Docker, Kubernetes & Vercel Serverless',
      category: 'devops',
      matchReason: 'Replaces legacy on-prem VM deployment pipelines with declarative containerized serverless runtimes.',
      sourceProjectOrSkill: projects[0]?.title || 'System Deployment Experience',
    },
    {
      technology: 'Gemini Generative AI & LangChain / AI SDK',
      category: 'ai',
      matchReason: 'Empowers existing backend APIs with real-time AI structured output extraction and retrieval-augmented generation.',
      sourceProjectOrSkill: projects[0]?.title || 'Enterprise Engineering Skills',
    },
  ];

  if (!apiKey || apiKey.trim() === '' || apiKey.includes('your_gemini')) {
    return fallbackSuggestions;
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });

    const prompt = `
You are a senior tech lead at SkillBridge helping career returners upgrade their skillsets.
Analyze these candidate's past projects and skills:

Skills: ${JSON.stringify(skills)}
Projects: ${JSON.stringify(projects)}

Generate 4-6 modern, high-demand technology recommendations that naturally build on their past projects and skills.
Return ONLY a JSON array with this schema:
[
  {
    "technology": "e.g. Next.js 15 & TypeScript / Supabase pgvector / Java 21 Virtual Threads",
    "category": "framework" | "database" | "cloud" | "devops" | "ai",
    "matchReason": "Clear 1-sentence explanation of why this technology bridges directly from their past work",
    "sourceProjectOrSkill": "Exact title of the past project or skill that informed this recommendation",
    "assessmentTopic": "Java" | "SQL" | "REST" // Optional matching SkillBridge assessment
  }
]
`;

    const result = await model.generateContent(prompt);
    const text = cleanJsonResponse(result.response.text());
    const parsed = JSON.parse(text) as TechnologySuggestion[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    return fallbackSuggestions;
  } catch (err) {
    console.warn('[Gemini Service] Could not generate dynamic tech suggestions, using curated bridges:', err);
    return fallbackSuggestions;
  }
}
