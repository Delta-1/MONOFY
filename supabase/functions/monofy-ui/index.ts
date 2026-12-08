import { makeEdge } from './handler.mjs';
const settings=['MONOFY_AI_RELAY_SECRET','MONOFY_GEMINI_KEY','MONOFY_GEMINI_MODEL','SUPABASE_URL','SUPABASE_SECRET_KEYS','SUPABASE_SERVICE_ROLE_KEY'];
Deno.serve(makeEdge(Object.fromEntries(settings.map(k=>[k,Deno.env.get(k)]))));

