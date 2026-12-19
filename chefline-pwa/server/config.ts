// Lecture des variables d'environnement, avec des valeurs sûres par défaut.
// Aucune clé n'est jamais écrite dans le code : tout vient de Vercel (Settings > Environment Variables).

export interface Config {
  groqKey: string | undefined
  anthropicKey: string | undefined
  anthropicModel: string
  /** Code d'accès saisi une fois sur le téléphone de Dan. */
  codeAcces: string | undefined
  /** Jeton placé dans l'URL configurée sur l'imprimante. */
  jetonImprimante: string | undefined
  redisUrl: string | undefined
  redisToken: string | undefined
  autoriserMenuExemple: boolean
  colonnesTicket: number
  ticketSansAccents: boolean
}

type Env = Record<string, string | undefined>

export function lireConfig(env: Env = process.env): Config {
  const colonnes = Number.parseInt(env.TICKET_COLUMNS ?? '', 10)
  return {
    groqKey: env.GROQ_API_KEY,
    anthropicKey: env.ANTHROPIC_API_KEY,
    anthropicModel: env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
    codeAcces: env.CHEFLINE_CODE,
    jetonImprimante: env.PRINTER_TOKEN,
    redisUrl: env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL,
    redisToken: env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN,
    autoriserMenuExemple: env.ALLOW_SAMPLE_MENU === '1',
    colonnesTicket: colonnes >= 24 && colonnes <= 64 ? colonnes : 48,
    ticketSansAccents: env.TICKET_STRIP_ACCENTS === '1',
  }
}
