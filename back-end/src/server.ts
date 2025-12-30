import express, { Request, Response } from 'express';
import cors from 'cors';

type SkillPreference = {
  text?: string;
  proficiency?: 'no-experience-interested' | 'novice' | 'proficient' | 'expert';
};

type SearchPreferences = {
  keywordTerm?: string;
  keywordLocale?: string;
  languageTerm?: string;
  languageFluency?: string;
  statusCode?: string;
  skills?: SkillPreference[];
};

type TorreQueryClause =
  | { keywords: { term: string; locale: string } }
  | { language: { term: string; fluency: string } }
  | { 'skill/role': { text: string; proficiency: string } }
  | { status: { code: string } };

interface TorreSearchRequestBody {
  and: TorreQueryClause[];
}

const TORRE_SEARCH_URL =
  'https://search.torre.co/opportunities/_search?currency=USD&periodicity=hourly&lang=en&size=10&contextFeature=job_feed';

const app = express();
const PORT = parseInt(process.env.PORT ?? '4000', 10);
const allowedOrigins =
  process.env.CLIENT_ORIGIN?.split(',').map((origin) => origin.trim()).filter(Boolean) ??
  ['http://localhost:3000'];

app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'OPTIONS'],
  }),
);
app.use(express.json({ limit: '1mb' }));

const buildSearchPayload = (preferences: SearchPreferences): TorreSearchRequestBody => {
  const {
    keywordTerm = 'Designer',
    keywordLocale = 'en',
    languageTerm = 'English',
    languageFluency = 'fully-fluent',
    statusCode = 'open',
    skills = [
      { text: 'Design systems', proficiency: 'expert' },
      { text: 'Product design', proficiency: 'expert' },
    ],
  } = preferences;

  const skillFilters: TorreQueryClause[] = skills
    .filter((skill): skill is SkillPreference & { text: string } => Boolean(skill.text?.trim()))
    .map((skill) => ({
      'skill/role': {
        text: skill.text!.trim(),
        proficiency: skill.proficiency ?? 'proficient',
      },
    }));

  return {
    and: [
      { keywords: { term: keywordTerm.trim(), locale: keywordLocale.trim() } },
      { language: { term: languageTerm.trim(), fluency: languageFluency } },
      ...skillFilters,
      { status: { code: statusCode } },
    ],
  };
};

app.get('/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.post('/api/opportunities/search', async (req: Request<{}, {}, SearchPreferences>, res: Response) => {
  try {
    const payload = buildSearchPayload(req.body ?? {});
    const torreResponse = await fetch(TORRE_SEARCH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!torreResponse.ok) {
      const errorText = await torreResponse.text();
      return res.status(torreResponse.status).json({
        message: 'Torre API request failed',
        details: errorText,
      });
    }

    const data = await torreResponse.json();
    res.json(data);
  } catch (error) {
    console.error('Failed to query Torre API', error);
    res.status(500).json({ message: 'Unexpected error fetching opportunities' });
  }
});

app.listen(PORT, () => {
  console.log(`API server listening on http://localhost:${PORT}`);
});
