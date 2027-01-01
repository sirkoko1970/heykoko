export interface ToolSource {
  url: string;
  title: string;
}

export interface ToolExecutionResult {
  output: Record<string, unknown>;
  sources: ToolSource[];
}

export const KOKO_TOOL_DECLARATIONS = [
  {
    type: 'function' as const,
    name: 'get_weather',
    description:
      'Get real-time current weather and 3-day forecast for a city name or GPS coordinates.',
    parameters: {
      type: 'object',
      properties: {
        city: {
          type: 'string',
          description: 'City name (e.g. "Paris", "Montreal", "New York"). Optional if coordinates are given.',
        },
        latitude: {
          type: 'number',
          description: 'Latitude in decimal degrees.',
        },
        longitude: {
          type: 'number',
          description: 'Longitude in decimal degrees.',
        },
        language: {
          type: 'string',
          description: 'Language code ("en" or "fr").',
        },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'search_wikipedia',
    description:
      'Search Wikipedia for verified encyclopedic facts, history, science, biographies, definitions, and current summaries. Returns real source links.',
    parameters: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Search query (concise topic or entity name).',
        },
        language: {
          type: 'string',
          description: 'Wikipedia edition: "en" or "fr".',
        },
      },
      required: ['query'],
    },
  },
  {
    type: 'function' as const,
    name: 'calculate_math',
    description:
      'Safely compute exact arithmetic, powers, roots, percentages, and trigonometry expressions. Always use this tool for non-trivial calculations.',
    parameters: {
      type: 'object',
      properties: {
        expression: {
          type: 'string',
          description:
            'Math expression using digits, + - * / ^ % ( ), and functions sqrt, abs, sin, cos, tan, log, ln, exp, round, floor, ceil, plus constants pi and e.',
        },
      },
      required: ['expression'],
    },
  },
  {
    type: 'function' as const,
    name: 'get_current_datetime',
    description: 'Get the exact current date, day of week, and live clock time in any IANA timezone.',
    parameters: {
      type: 'object',
      properties: {
        timezone: {
          type: 'string',
          description:
            'IANA timezone name such as "UTC", "America/New_York", "America/Toronto", "Europe/Paris", "Asia/Tokyo".',
        },
        language: {
          type: 'string',
          description: 'Formatting locale: "en" or "fr".',
        },
      },
    },
  },
  {
    type: 'function' as const,
    name: 'fetch_webpage',
    description:
      'Fetch and extract readable plain text from a public HTTP/HTTPS webpage URL provided by the user.',
    parameters: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'Full public http:// or https:// URL to read.',
        },
      },
      required: ['url'],
    },
  },
];

// Safe recursive-descent math parser (no eval / Function)
function evaluateMathExpression(raw: string): number {
  const expr = raw
    .replace(/\s+/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/(\d+)%/g, '($1/100)')
    .toLowerCase();

  if (expr.length === 0 || expr.length > 200) {
    throw new Error('Expression length out of bounds');
  }

  let pos = 0;

  const peek = () => expr[pos] ?? '';
  const consume = () => expr[pos++] ?? '';

  function parseExpression(): number {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = consume();
      const right = parsePower();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('Division by zero');
        left /= right;
      } else {
        if (right === 0) throw new Error('Modulo by zero');
        left %= right;
      }
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek() === '^') {
      consume();
      const exp = parsePower();
      return Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    if (peek() === '(') {
      consume();
      const val = parseExpression();
      if (consume() !== ')') throw new Error('Missing closing parenthesis');
      return val;
    }

    if (/[a-z]/.test(peek())) {
      let name = '';
      while (/[a-z]/.test(peek())) name += consume();
      if (name === 'pi') return Math.PI;
      if (name === 'e') return Math.E;
      if (consume() !== '(') throw new Error(`Expected "(" after function ${name}`);
      const arg = parseExpression();
      if (consume() !== ')') throw new Error(`Missing ")" for function ${name}`);
      switch (name) {
        case 'sqrt':
          return Math.sqrt(arg);
        case 'abs':
          return Math.abs(arg);
        case 'sin':
          return Math.sin(arg);
        case 'cos':
          return Math.cos(arg);
        case 'tan':
          return Math.tan(arg);
        case 'log':
          return Math.log10(arg);
        case 'ln':
          return Math.log(arg);
        case 'exp':
          return Math.exp(arg);
        case 'round':
          return Math.round(arg);
        case 'floor':
          return Math.floor(arg);
        case 'ceil':
          return Math.ceil(arg);
        default:
          throw new Error(`Unsupported math function: ${name}`);
      }
    }

    let numStr = '';
    while (/[0-9.]/.test(peek())) numStr += consume();
    if (!numStr) throw new Error(`Unexpected character "${peek()}"`);
    const num = Number(numStr);
    if (!Number.isFinite(num)) throw new Error(`Invalid number "${numStr}"`);
    return num;
  }

  const result = parseExpression();
  if (pos !== expr.length) {
    throw new Error(`Unexpected trailing input "${expr.slice(pos)}"`);
  }
  if (!Number.isFinite(result)) {
    throw new Error('Result is not a finite number');
  }
  return result;
}

const WMO_WEATHER_EN: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Rime fog',
  51: 'Light drizzle',
  53: 'Drizzle',
  55: 'Dense drizzle',
  61: 'Light rain',
  63: 'Rain',
  65: 'Heavy rain',
  71: 'Light snow',
  73: 'Snow',
  75: 'Heavy snow',
  80: 'Rain showers',
  81: 'Heavy rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
};

const WMO_WEATHER_FR: Record<number, string> = {
  0: 'Ciel dégagé',
  1: 'Plutôt dégagé',
  2: 'Partiellement nuageux',
  3: 'Couvert',
  45: 'Brouillard',
  48: 'Brouillard givrant',
  51: 'Bruine légère',
  53: 'Bruine',
  55: 'Bruine dense',
  61: 'Pluie légère',
  63: 'Pluie',
  65: 'Forte pluie',
  71: 'Neige légère',
  73: 'Neige',
  75: 'Forte neige',
  80: 'Averses de pluie',
  81: 'Fortes averses',
  82: 'Averses violentes',
  95: 'Orage',
};

function isBlockedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === 'localhost' ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h === '[::1]' ||
    h === 'metadata.google.internal'
  ) {
    return true;
  }
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }
  return false;
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 4500): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {'User-Agent': 'heykoko-assistant/1.0'},
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function executeKokoTool(
  name: string,
  rawArgs: unknown,
  defaultLanguage: string
): Promise<ToolExecutionResult> {
  const args = (rawArgs && typeof rawArgs === 'object' ? rawArgs : {}) as Record<string, unknown>;
  const lang =
    args.language === 'fr' || defaultLanguage === 'fr' ? 'fr' : 'en';

  try {
    if (name === 'calculate_math') {
      const expr = typeof args.expression === 'string' ? args.expression : '';
      const result = evaluateMathExpression(expr);
      return {
        output: {expression: expr, result: Number(result.toPrecision(12))},
        sources: [],
      };
    }

    if (name === 'get_current_datetime') {
      const tz =
        typeof args.timezone === 'string' && args.timezone.trim() ? args.timezone.trim() : 'UTC';
      const now = new Date();
      let formatted = '';
      try {
        formatted = new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-US', {
          dateStyle: 'full',
          timeStyle: 'medium',
          timeZone: tz,
        }).format(now);
      } catch {
        formatted = now.toISOString();
      }
      return {
        output: {timezone: tz, formatted, iso: now.toISOString()},
        sources: [],
      };
    }

    if (name === 'get_weather') {
      let lat = typeof args.latitude === 'number' ? args.latitude : null;
      let lon = typeof args.longitude === 'number' ? args.longitude : null;
      let placeLabel = typeof args.city === 'string' ? args.city.trim() : '';

      if ((lat === null || lon === null) && placeLabel) {
        const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(placeLabel)}&count=1&language=${lang}&format=json`;
        const geo = (await fetchJsonWithTimeout(geoUrl)) as {
          results?: Array<{
            name: string;
            admin1?: string;
            country?: string;
            latitude: number;
            longitude: number;
          }>;
        };
        const hit = geo.results?.[0];
        if (!hit) {
          return {output: {error: `City not found: ${placeLabel}`}, sources: []};
        }
        lat = hit.latitude;
        lon = hit.longitude;
        placeLabel = [hit.name, hit.admin1, hit.country].filter(Boolean).join(', ');
      }

      if (lat === null || lon === null || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
        return {output: {error: 'Please provide a city name or valid coordinates.'}, sources: []};
      }

      const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3&timezone=auto`;
      const wx = (await fetchJsonWithTimeout(wxUrl)) as {
        timezone?: string;
        current?: {
          temperature_2m: number;
          apparent_temperature: number;
          relative_humidity_2m: number;
          wind_speed_10m: number;
          weather_code: number;
        };
        daily?: {
          time: string[];
          weather_code: number[];
          temperature_2m_max: number[];
          temperature_2m_min: number[];
          precipitation_probability_max?: number[];
        };
      };

      const codeMap = lang === 'fr' ? WMO_WEATHER_FR : WMO_WEATHER_EN;
      const forecast = (wx.daily?.time ?? []).map((date, i) => ({
        date,
        condition: codeMap[wx.daily?.weather_code[i] ?? -1] ?? 'Unknown',
        minC: wx.daily?.temperature_2m_min[i],
        maxC: wx.daily?.temperature_2m_max[i],
        rainChancePct: wx.daily?.precipitation_probability_max?.[i] ?? null,
      }));

      return {
        output: {
          location: placeLabel || `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
          timezone: wx.timezone,
          current: wx.current
            ? {
                tempC: wx.current.temperature_2m,
                feelsLikeC: wx.current.apparent_temperature,
                humidityPct: wx.current.relative_humidity_2m,
                windKmh: wx.current.wind_speed_10m,
                condition: codeMap[wx.current.weather_code] ?? 'Unknown',
              }
            : null,
          forecast3Days: forecast,
        },
        sources: [{url: 'https://open-meteo.com/', title: 'Open-Meteo Weather'}],
      };
    }

    if (name === 'search_wikipedia') {
      const query = typeof args.query === 'string' ? args.query.trim() : '';
      if (!query) return {output: {error: 'Search query required.'}, sources: []};

      const wikiHost = lang === 'fr' ? 'fr.wikipedia.org' : 'en.wikipedia.org';
      const searchUrl = `https://${wikiHost}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&utf8=&format=json&srlimit=3`;
      const data = (await fetchJsonWithTimeout(searchUrl)) as {
        query?: {search?: Array<{title: string; snippet: string}>};
      };
      const hits = data.query?.search ?? [];
      if (hits.length === 0) {
        return {output: {results: [], note: 'No Wikipedia article matched.'}, sources: []};
      }

      const topTitle = hits[0].title;
      const summaryUrl = `https://${wikiHost}/api/rest_v1/page/summary/${encodeURIComponent(topTitle.replace(/ /g, '_'))}`;
      let summaryText = '';
      let articleUrl = `https://${wikiHost}/wiki/${encodeURIComponent(topTitle.replace(/ /g, '_'))}`;

      try {
        const sum = (await fetchJsonWithTimeout(summaryUrl, 3500)) as {
          extract?: string;
          content_urls?: {desktop?: {page?: string}};
        };
        summaryText = (sum.extract || '').slice(0, 1200);
        if (sum.content_urls?.desktop?.page) articleUrl = sum.content_urls.desktop.page;
      } catch {
        // Fallback to snippet only
      }

      const sources: ToolSource[] = [
        {url: articleUrl, title: `Wikipedia — ${topTitle}`},
      ];

      return {
        output: {
          topArticle: topTitle,
          summary: summaryText,
          otherMatches: hits.slice(1).map((h) => ({
            title: h.title,
            snippet: h.snippet.replace(/<[^>]+>/g, ''),
          })),
        },
        sources,
      };
    }

    if (name === 'fetch_webpage') {
      const rawUrl = typeof args.url === 'string' ? args.url.trim() : '';
      let parsed: URL;
      try {
        parsed = new URL(rawUrl);
      } catch {
        return {output: {error: 'Invalid URL.'}, sources: []};
      }
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return {output: {error: 'Only HTTP/HTTPS URLs are allowed.'}, sources: []};
      }
      if (isBlockedHostname(parsed.hostname)) {
        return {output: {error: 'Private or local addresses are not allowed.'}, sources: []};
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      try {
        const res = await fetch(parsed.toString(), {
          signal: controller.signal,
          redirect: 'follow',
          headers: {'User-Agent': 'heykoko-assistant/1.0'},
        });
        if (!res.ok) return {output: {error: `Could not fetch URL (HTTP ${res.status})`}, sources: []};
        const html = (await res.text()).slice(0, 200_000);
        const text = html
          .replace(/<script[\s\S]*?<\/script>/gi, ' ')
          .replace(/<style[\s\S]*?<\/style>/gi, ' ')
          .replace(/<[^>]+>/g, ' ')
          .replace(/&nbsp;/g, ' ')
          .replace(/&amp;/g, '&')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 4000);

        return {
          output: {url: parsed.toString(), textExcerpt: text},
          sources: [{url: parsed.toString(), title: parsed.hostname.replace(/^www\./, '')}],
        };
      } finally {
        clearTimeout(timer);
      }
    }

    return {output: {error: `Unknown tool: ${name}`}, sources: []};
  } catch (err) {
    return {
      output: {error: err instanceof Error ? err.message : String(err)},
      sources: [],
    };
  }
}

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function searchGoogleNews(
  query: string,
  lang: 'en' | 'fr'
): Promise<ToolExecutionResult> {
  const cleanQ = query.trim().slice(0, 140) || (lang === 'fr' ? 'actualités monde' : 'world news');
  const hl = lang === 'fr' ? 'fr' : 'en-US';
  const gl = lang === 'fr' ? 'FR' : 'US';
  const ceid = lang === 'fr' ? 'FR:fr' : 'US:en';
  const url = `https://news.google.com/rss/search?q=${encodeURIComponent(cleanQ)}&hl=${hl}&gl=${gl}&ceid=${ceid}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1800);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {'User-Agent': 'Mozilla/5.0 heykoko/1.0'},
    });
    if (!res.ok) return {output: {items: []}, sources: []};
    const xml = await res.text();

    const items: Array<{title: string; source: string; pubDate: string; url: string}> = [];
    const sources: ToolSource[] = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
    let match: RegExpExecArray | null;
    while ((match = itemRegex.exec(xml)) !== null && items.length < 5) {
      const block = match[1];
      const titleRaw = block.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '';
      const linkRaw = block.match(/<link>([\s\S]*?)<\/link>/i)?.[1] ?? '';
      const pubRaw = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1] ?? '';
      const sourceRaw = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i)?.[1] ?? '';

      const rawTitle = decodeXmlEntities(titleRaw);
      const link = decodeXmlEntities(linkRaw);
      const source = decodeXmlEntities(sourceRaw) || 'Google News';
      if (!rawTitle || !link.startsWith('http')) continue;

      const suffix = ` - ${source}`;
      const title = rawTitle.endsWith(suffix) ? rawTitle.slice(0, -suffix.length).trim() : rawTitle;

      items.push({title, source, pubDate: decodeXmlEntities(pubRaw), url: link});
      sources.push({url: link, title: `${source} — ${title}`.slice(0, 120)});
    }

    return {output: {query: cleanQ, items}, sources};
  } catch {
    return {output: {items: []}, sources: []};
  } finally {
    clearTimeout(timer);
  }
}

function extractCityForWeather(question: string): string | null {
  const m =
    question.match(
      /(?:^|\s)(?:in|at|for|near|à|au|aux|pour)\s+([A-ZÀ-Ÿ][a-zà-ÿ'-]+(?:\s+[A-ZÀ-Ÿ][a-zà-ÿ'-]+){0,2})/
    ) ||
    question.match(
      /(?:weather|forecast|météo|température)\s+(?:in|at|for|à|de|du|en)\s+([a-zà-ÿA-ZÀ-Ÿ'-]+(?:\s+[a-zà-ÿA-ZÀ-Ÿ'-]+){0,2})/i
    );
  if (!m?.[1]) return null;
  const candidate = m[1].replace(/[?!.,;:]+$/, '').trim();
  const ignore = new Set([
    'today',
    'tomorrow',
    'now',
    'right',
    'this',
    'the',
    'my',
    'aujourd',
    'demain',
    'maintenant',
    'ce',
  ]);
  if (candidate.length < 2 || ignore.has(candidate.toLowerCase())) return null;
  return candidate;
}

function extractMathExpr(question: string): string | null {
  const cleaned = question.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  const direct = cleaned.match(
    /(?:(?:sqrt|abs|sin|cos|tan|log|ln|exp|round|floor|ceil)\s*\([^)]+\)|[\d.]+)\s*(?:[+\-*/^%]\s*(?:(?:sqrt|abs|sin|cos|tan|log|ln|exp|round|floor|ceil)\s*\([^)]+\)|[\d.()]+))+/i
  );
  if (direct?.[0]) return direct[0].trim();
  const fnOnly = cleaned.match(/(?:sqrt|sin|cos|tan|log|ln|exp|abs)\s*\([^)]+\)/i);
  return fnOnly?.[0]?.trim() || null;
}

function extractWikiTopic(question: string): string {
  return question
    .replace(/^(who is|who was|what is|what are|when was|where is|tell me about|explain|define|qui est|qui était|qu'est-ce que|c'est quoi|parle-moi de|explique|où est|quand est)\s+/i, '')
    .replace(/\b(in \d+ sentences?|simply|briefly|please|s'il te plaît|en bref|en \d+ phrases?)\b/gi, '')
    .replace(/[?!.,;:]+$/g, '')
    .trim()
    .slice(0, 90);
}

export interface LiveWebContext {
  contextBlock: string;
  sources: ToolSource[];
  toolsUsed: string[];
}

export async function gatherLiveWebContext(
  question: string,
  language: string,
  location?: {latitude: number; longitude: number} | null
): Promise<LiveWebContext> {
  const lang: 'en' | 'fr' =
    language === 'fr' ||
    (language === 'auto' &&
      /\b(bonjour|salut|quel|quelle|quels|pourquoi|comment|qui est|météo|actualités|aujourd'hui|heure)\b/i.test(
        question
      ))
      ? 'fr'
      : 'en';

  const q = question.toLowerCase();
  const tasks: Array<{name: string; promise: Promise<ToolExecutionResult>}> = [];

  // 1. Exact local math (0.05ms)
  const mathExpr = extractMathExpr(question);
  if (mathExpr) {
    tasks.push({
      name: 'calculate_math',
      promise: executeKokoTool('calculate_math', {expression: mathExpr}, lang),
    });
  }

  // 2. Live clock/date (0.1ms)
  if (
    /\b(what time|current time|what day|today's date|date today|quelle heure|quel jour|quelle date|date d'aujourd'hui)\b/.test(
      q
    )
  ) {
    const tz =
      q.includes('tokyo') ? 'Asia/Tokyo' :
      q.includes('paris') || q.includes('france') ? 'Europe/Paris' :
      q.includes('london') || q.includes('londres') ? 'Europe/London' :
      q.includes('montreal') || q.includes('montréal') || q.includes('toronto') ? 'America/Toronto' :
      q.includes('new york') ? 'America/New_York' :
      q.includes('los angeles') ? 'America/Los_Angeles' :
      'UTC';
    tasks.push({
      name: 'get_current_datetime',
      promise: executeKokoTool('get_current_datetime', {timezone: tz, language: lang}, lang),
    });
  }

  // 3. Live weather (~350ms)
  if (
    /\b(weather|forecast|temperature|rain|snow|raining|cold|hot outside|météo|température|pluie|neige|prévision|quel temps)\b/.test(
      q
    )
  ) {
    const city = extractCityForWeather(question);
    if (city) {
      tasks.push({
        name: 'get_weather',
        promise: executeKokoTool('get_weather', {city, language: lang}, lang),
      });
    } else if (location) {
      tasks.push({
        name: 'get_weather',
        promise: executeKokoTool(
          'get_weather',
          {latitude: location.latitude, longitude: location.longitude, language: lang},
          lang
        ),
      });
    }
  }

  // 4. Pasted webpage URL reader
  const urlMatch = question.match(/https?:\/\/[^\s)]+/i);
  if (urlMatch?.[0]) {
    tasks.push({
      name: 'fetch_webpage',
      promise: executeKokoTool('fetch_webpage', {url: urlMatch[0]}, lang),
    });
  }

  // 5. Live Google News web headlines (~350ms) for news, current events, sports, prices, releases
  if (
    /(?:^|[\s'’])(news|latest|today|yesterday|breaking|score|match|game|price|stock|crypto|bitcoin|release|election|winner|won|update|current|right now|actualité|actualités|nouvelles|dernier|dernière|aujourd'hui|hier|prix|bourse|résultat|gagnant|gagné|2026|2027)(?=$|[\s?!.,;:])/i.test(
      q
    )
  ) {
    const cleanedNewsQuery = question
      .replace(/^(what is|what are|tell me|give me|any|show me|quelles sont|donne-moi|dis-moi)\s+/i, '')
      .replace(/\b(the latest|latest|today|right now|les dernières|d'aujourd'hui)\b/gi, ' ')
      .replace(/[?!.,;:]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    tasks.push({
      name: 'google_news',
      promise: searchGoogleNews(cleanedNewsQuery || (lang === 'fr' ? 'actualités monde' : 'world news'), lang),
    });
  }

  // 6. Fast Wikipedia lookup (~250ms) for factual / knowledge questions
  if (
    tasks.length === 0 &&
    /(?:^|[\s'’])(who is|who was|when was|where is|capital of|population of|history of|tallest|biggest|largest|oldest|deepest|invented|discovered|president of|meaning of|qui est|qui était|quand|où est|capitale de|population|histoire de|inventé|découvert|président de|définition)(?=$|[\s?!.,;:])/i.test(
      q
    )
  ) {
    const topic = extractWikiTopic(question);
    if (topic.length >= 2) {
      tasks.push({
        name: 'search_wikipedia',
        promise: executeKokoTool('search_wikipedia', {query: topic, language: lang}, lang),
      });
    }
  }

  if (tasks.length === 0) {
    return {contextBlock: '', sources: [], toolsUsed: []};
  }

  const settled = await Promise.all(
    tasks.map(async (t) => ({
      name: t.name,
      result: await t.promise.catch(() => ({output: {}, sources: [] as ToolSource[]})),
    }))
  );

  const sourceMap = new Map<string, ToolSource>();
  const toolsUsed: string[] = [];
  const snippets: string[] = [];

  for (const entry of settled) {
    const out = entry.result.output;
    if (!out || ('error' in out && Object.keys(out).length === 1)) continue;
    toolsUsed.push(entry.name);
    snippets.push(`[${entry.name}] ${JSON.stringify(out).slice(0, 1800)}`);
    for (const s of entry.result.sources) {
      if (!sourceMap.has(s.url)) sourceMap.set(s.url, s);
    }
  }

  return {
    contextBlock: snippets.length
      ? `\n\nLIVE WEB & TOOL DATA (fetched just now — use this for accurate real-time facts):\n${snippets.join('\n')}`
      : '',
    sources: Array.from(sourceMap.values()).slice(0, 6),
    toolsUsed,
  };
}
