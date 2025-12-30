"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a, _b, _c;
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const TORRE_SEARCH_URL = 'https://search.torre.co/opportunities/_search?currency=USD&periodicity=hourly&lang=en&size=10&contextFeature=job_feed';
const app = (0, express_1.default)();
const PORT = parseInt((_a = process.env.PORT) !== null && _a !== void 0 ? _a : '4000', 10);
const allowedOrigins = (_c = (_b = process.env.CLIENT_ORIGIN) === null || _b === void 0 ? void 0 : _b.split(',').map((origin) => origin.trim()).filter(Boolean)) !== null && _c !== void 0 ? _c : ['http://localhost:3000'];
app.use((0, cors_1.default)({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'OPTIONS'],
}));
app.use(express_1.default.json({ limit: '1mb' }));
const buildSearchPayload = (preferences) => {
    const { keywordTerm = 'Designer', keywordLocale = 'en', languageTerm = 'English', languageFluency = 'fully-fluent', statusCode = 'open', skills = [
        { text: 'Design systems', proficiency: 'expert' },
        { text: 'Product design', proficiency: 'expert' },
    ], } = preferences;
    const skillFilters = skills
        .filter((skill) => { var _a; return Boolean((_a = skill.text) === null || _a === void 0 ? void 0 : _a.trim()); })
        .map((skill) => {
        var _a;
        return ({
            'skill/role': {
                text: skill.text.trim(),
                proficiency: (_a = skill.proficiency) !== null && _a !== void 0 ? _a : 'proficient',
            },
        });
    });
    return {
        and: [
            { keywords: { term: keywordTerm.trim(), locale: keywordLocale.trim() } },
            { language: { term: languageTerm.trim(), fluency: languageFluency } },
            ...skillFilters,
            { status: { code: statusCode } },
        ],
    };
};
app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});
app.post('/api/opportunities/search', async (req, res) => {
    var _a;
    try {
        const payload = buildSearchPayload((_a = req.body) !== null && _a !== void 0 ? _a : {});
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
    }
    catch (error) {
        console.error('Failed to query Torre API', error);
        res.status(500).json({ message: 'Unexpected error fetching opportunities' });
    }
});
app.listen(PORT, () => {
    console.log(`API server listening on http://localhost:${PORT}`);
});
//# sourceMappingURL=server.js.map