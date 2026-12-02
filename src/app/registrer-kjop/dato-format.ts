// FR-12: delt dato-only-format ("YYYY-MM-DD") for Registrer kjøp-skjemaet —
// brukt av både handlinger.ts (server-side validering) og
// registrer-kjop-form.tsx (klient-side erTorsdagForDatoStreng). Egen fil
// (ikke eksportert fra handlinger.ts) siden handlinger.ts har 'use server' —
// en slik fil kan bare eksportere async-funksjoner, ikke en RegExp-konstant.
export const DATO_FORMAT = /^\d{4}-\d{2}-\d{2}$/;
