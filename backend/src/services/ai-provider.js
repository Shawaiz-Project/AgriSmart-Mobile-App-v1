const fs = require('fs/promises');

function cleanJson(text) {
  const stripped = String(text || '').replace(/```json/gi, '').replace(/```/g, '').trim();
  const start = stripped.indexOf('{');
  const end = stripped.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error('AI returned invalid JSON');
  return JSON.parse(stripped.slice(start, end + 1));
}

async function geminiGenerate(parts, { json = false } = {}) {
  const key = process.env.AI_API_KEY;
  if (!key) throw new Error('AI_API_KEY is not configured');
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.25, maxOutputTokens: 1800, ...(json ? { responseMimeType: 'application/json' } : {}) },
    }),
    signal: AbortSignal.timeout(45000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body?.error?.message || `Gemini request failed (${response.status})`);
  const text = body?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  if (!text) throw new Error('Gemini returned an empty response');
  return text;
}

async function openAiGenerate(messages) {
  const key = process.env.AI_API_KEY;
  if (!key) throw new Error('AI_API_KEY is not configured');
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({ model: process.env.OPENAI_MODEL || 'gpt-4o-mini', messages, temperature: 0.25 }),
    signal: AbortSignal.timeout(45000),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body?.error?.message || `OpenAI request failed (${response.status})`);
  return body?.choices?.[0]?.message?.content || '';
}

async function chat(message, context = {}) {
  const system = 'You are AgriSmart, a careful agricultural advisor for farmers in Pakistan. Give practical, concise advice. Never claim certainty about diagnosis. For pesticides, advise following the product label and consulting a qualified local agronomist. Mention urgent safety risks clearly.';
  const prompt = `${system}\nContext: ${JSON.stringify(context)}\nFarmer question: ${message}`;
  if ((process.env.AI_PROVIDER || 'gemini').toLowerCase() === 'openai') return openAiGenerate([{ role: 'system', content: system }, { role: 'user', content: `Context: ${JSON.stringify(context)}\n${message}` }]);
  return geminiGenerate([{ text: prompt }]);
}

async function diagnoseImage(filePath, mimeType = 'image/jpeg', cropContext = '') {
  const bytes = await fs.readFile(filePath);
  const prompt = `Analyze this crop image as an agricultural decision-support tool. ${cropContext ? `Crop context: ${cropContext}.` : ''} Return ONLY JSON with keys: disease (string), confidence (integer 0-100), severity (low|moderate|high|unknown), symptoms (string array), treatment (string array), prevention (string array), organic_recommendations (string array), chemical_recommendations (string array), disclaimer (string). If the image is not a crop/leaf or is insufficient, set disease to "Unable to determine", confidence below 40, and explain in symptoms. Do not invent a definitive diagnosis.`;
  if ((process.env.AI_PROVIDER || 'gemini').toLowerCase() === 'openai') {
    const content = await openAiGenerate([{ role:'user', content:[{type:'text',text:prompt},{type:'image_url',image_url:{url:`data:${mimeType};base64,${bytes.toString('base64')}`}}] }]);
    return cleanJson(content);
  }
  const content = await geminiGenerate([{ text: prompt }, { inlineData: { mimeType, data: bytes.toString('base64') } }], { json: true });
  return cleanJson(content);
}

async function extractMarketDocument(filePath, mimeType) {
  const bytes = await fs.readFile(filePath);
  const prompt = `Extract proposed agricultural market price records from this source document.
Return ONLY JSON with this shape:
{"confidence":0-100,"notes":["..."],"records":[{"commodity":"","variety":"","province":"","district":"","city":"","market":"","minimum_price":null,"maximum_price":null,"average_price":null,"unit":"","price_date":"YYYY-MM-DD","source_name":""}]}.
Do not infer values that are not visible. Use null for missing numeric values. This is an untrusted proposal for human review and must not be described as published.`;
  const provider = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
  if (provider !== 'gemini') throw new Error('Document extraction currently requires the Gemini provider');
  const content = await geminiGenerate([{ text: prompt }, { inlineData: { mimeType, data: bytes.toString('base64') } }], { json: true });
  const parsed = cleanJson(content);
  return {
    confidence: Math.max(0, Math.min(100, Number(parsed.confidence || 0))),
    notes: Array.isArray(parsed.notes) ? parsed.notes.map(String) : [],
    records: Array.isArray(parsed.records) ? parsed.records : [],
  };
}

module.exports = { chat, diagnoseImage, extractMarketDocument };
