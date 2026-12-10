/**
 * Reply Coach — AI proxy (Google Apps Script)
 * ------------------------------------------------------------
 * Keeps your AI key inside Google, never in the GitHub repo.
 *
 * Script properties (Project Settings → Script properties):
 *   APP_KEY            your own PIN; the app sends it with every request (required)
 *   ANTHROPIC_API_KEY  your Claude API key from console.anthropic.com   (use this OR the Gemini key)
 *   ANTHROPIC_MODEL    optional, default 'claude-sonnet-5-5'
 *   GEMINI_API_KEY     optional alternative: a Google AI Studio key
 *   GEMINI_MODEL       optional, the Gemini model name to use
 *
 * Deploy → New deployment → Web app → Execute as: Me → Who has access: Anyone.
 * Copy the /exec URL into js/config.js.
 */

const MAX_PROMPT_CHARS = 30000;   // guards against misuse
const DAILY_LIMIT = 300;          // requests per day, change if you need more

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const props = PropertiesService.getScriptProperties();

    const appKey = props.getProperty('APP_KEY');
    if (!appKey || body.key !== appKey) return out_({ error: 'bad_key' });

    const prompt = String(body.prompt || '');
    if (!prompt) return out_({ error: 'empty' });
    if (prompt.length > MAX_PROMPT_CHARS) return out_({ error: 'too_long' });

    if (!underDailyLimit_()) return out_({ error: 'rate_limited' });

    const anthropicKey = props.getProperty('ANTHROPIC_API_KEY');
    const geminiKey = props.getProperty('GEMINI_API_KEY');
    let text;
    if (anthropicKey) text = callClaude_(anthropicKey, props.getProperty('ANTHROPIC_MODEL') || 'claude-sonnet-5-5', prompt);
    else if (geminiKey) text = callGemini_(geminiKey, props.getProperty('GEMINI_MODEL'), prompt);
    else return out_({ error: 'no_ai_key' });

    return out_({ text: text });
  } catch (err) {
    if (String(err && err.message) === 'rate_limited') return out_({ error: 'rate_limited' });
    return out_({ error: 'server', detail: String(err && err.message || err).slice(0, 300) });
  }
}

function doGet() {
  return out_({ ok: true, app: 'Reply Coach API' });
}

function callClaude_(key, model, prompt) {
  const res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({ model: model, max_tokens: 1200, messages: [{ role: 'user', content: prompt }] }),
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  const j = JSON.parse(res.getContentText());
  if (code === 429) throw new Error('rate_limited');
  if (code >= 300) throw new Error('Claude API ' + code + ': ' + (j.error && j.error.message || ''));
  return (j.content || []).filter(function (b) { return b.type === 'text'; }).map(function (b) { return b.text; }).join('');
}

function callGemini_(key, model, prompt) {
  if (!model) throw new Error('Set GEMINI_MODEL in script properties');
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key);
  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] }),
    muteHttpExceptions: true
  });
  const code = res.getResponseCode();
  const j = JSON.parse(res.getContentText());
  if (code === 429) throw new Error('rate_limited');
  if (code >= 300) throw new Error('Gemini API ' + code + ': ' + (j.error && j.error.message || ''));
  const parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
  return parts.map(function (p) { return p.text || ''; }).join('');
}

function underDailyLimit_() {
  const cache = CacheService.getScriptCache();
  const day = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyyMMdd');
  const k = 'count_' + day;
  const n = Number(cache.get(k) || 0) + 1;
  cache.put(k, String(n), 21600);
  return n <= DAILY_LIMIT;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Run once from the editor to check your setup. */
function testSetup() {
  const props = PropertiesService.getScriptProperties();
  Logger.log('APP_KEY set: ' + !!props.getProperty('APP_KEY'));
  Logger.log('Claude key set: ' + !!props.getProperty('ANTHROPIC_API_KEY'));
  Logger.log('Gemini key set: ' + !!props.getProperty('GEMINI_API_KEY'));
  const r = doPost({ postData: { contents: JSON.stringify({ key: props.getProperty('APP_KEY'), prompt: 'Reply with the single word: ready' }) } });
  Logger.log(r.getContent());
}
