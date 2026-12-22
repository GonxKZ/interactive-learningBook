import { escritor } from '#dominio/texto/numeros.ts';

/** Cuánto mide lo que dibuja una lámina, escrito como lo diría una persona: «32 µm», «1,2 m». */
const UNIDADES = [
  { unidad: 'km', metros: 1e3 },
  { unidad: 'm', metros: 1 },
  { unidad: 'cm', metros: 1e-2 },
  { unidad: 'mm', metros: 1e-3 },
  { unidad: 'µm', metros: 1e-6 },
  { unidad: 'nm', metros: 1e-9 },
] as const;

const conTresCifras = escritor({ maximumSignificantDigits: 3 });

export function escribirMetros(metros: number): string {
  if (!(metros > 0) || !Number.isFinite(metros))
    throw new RangeError(`Un tamaño no puede ser ${String(metros)} m`);
  const { unidad, metros: base } = UNIDADES.find((candidata) => metros >= candidata.metros) ?? UNIDADES[5];
  return `${conTresCifras(metros / base)} ${unidad}`;
}
