import { timingSafeEqual } from 'node:crypto'

/** Compare deux textes en temps constant (évite de deviner un code lettre par lettre). */
export function memeSecret(fourni: string | null | undefined, attendu: string | undefined): boolean {
  if (!attendu || !fourni) return false
  const a = Buffer.from(fourni)
  const b = Buffer.from(attendu)
  if (a.length !== b.length) {
    // On fait quand même une comparaison pour garder un temps proche.
    timingSafeEqual(b, b)
    return false
  }
  return timingSafeEqual(a, b)
}

export function codeAccesValide(request: Request, attendu: string | undefined): boolean {
  return memeSecret(request.headers.get('x-chefline-code'), attendu)
}
