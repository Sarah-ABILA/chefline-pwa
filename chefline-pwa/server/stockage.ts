// Petit stockage clé-valeur + listes, avec deux versions : mémoire (tests) et Upstash Redis (production).
// On parle à Redis par son API HTTP, sans bibliothèque : une seule requête POST par commande.

export interface Stockage {
  /** Ajoute 1 à un compteur et renvoie la nouvelle valeur ; le compteur expire après `ttlSecondes`. */
  incr(cle: string, ttlSecondes: number): Promise<number>
  get(cle: string): Promise<string | null>
  set(cle: string, valeur: string, ttlSecondes?: number): Promise<void>
  /** Ajoute au début d'une liste. */
  lpush(cle: string, valeur: string): Promise<void>
  /** Éléments de la liste, du plus récent au plus ancien. */
  lrange(cle: string, debut: number, fin: number): Promise<string[]>
  /** Retire les occurrences d'une valeur de la liste. */
  lrem(cle: string, valeur: string): Promise<void>
  /** Garde seulement les `max` éléments les plus récents. */
  ltrim(cle: string, max: number): Promise<void>
}

export function stockageMemoire(): Stockage {
  const valeurs = new Map<string, string>()
  const compteurs = new Map<string, number>()
  const listes = new Map<string, string[]>()
  return {
    async incr(cle) {
      const n = (compteurs.get(cle) ?? 0) + 1
      compteurs.set(cle, n)
      return n
    },
    async get(cle) {
      return valeurs.get(cle) ?? null
    },
    async set(cle, valeur) {
      valeurs.set(cle, valeur)
    },
    async lpush(cle, valeur) {
      listes.set(cle, [valeur, ...(listes.get(cle) ?? [])])
    },
    async lrange(cle, debut, fin) {
      const l = listes.get(cle) ?? []
      return l.slice(debut, fin === -1 ? undefined : fin + 1)
    },
    async lrem(cle, valeur) {
      listes.set(cle, (listes.get(cle) ?? []).filter((v) => v !== valeur))
    },
    async ltrim(cle, max) {
      listes.set(cle, (listes.get(cle) ?? []).slice(0, max))
    },
  }
}

export function stockageRedis(url: string, token: string, fetchImpl: typeof fetch = fetch): Stockage {
  async function commande(args: (string | number)[]): Promise<unknown> {
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) throw new Error(`Redis a répondu ${res.status}`)
    const json = (await res.json()) as { result?: unknown; error?: string }
    if (json.error) throw new Error('Redis a refusé la commande')
    return json.result
  }
  return {
    async incr(cle, ttlSecondes) {
      const n = Number(await commande(['INCR', cle]))
      if (n === 1) await commande(['EXPIRE', cle, ttlSecondes])
      return n
    },
    async get(cle) {
      const r = await commande(['GET', cle])
      return typeof r === 'string' ? r : null
    },
    async set(cle, valeur, ttlSecondes) {
      await commande(ttlSecondes ? ['SET', cle, valeur, 'EX', ttlSecondes] : ['SET', cle, valeur])
    },
    async lpush(cle, valeur) {
      await commande(['LPUSH', cle, valeur])
    },
    async lrange(cle, debut, fin) {
      const r = await commande(['LRANGE', cle, debut, fin])
      return Array.isArray(r) ? (r as string[]) : []
    },
    async lrem(cle, valeur) {
      await commande(['LREM', cle, 0, valeur])
    },
    async ltrim(cle, max) {
      await commande(['LTRIM', cle, 0, max - 1])
    },
  }
}
