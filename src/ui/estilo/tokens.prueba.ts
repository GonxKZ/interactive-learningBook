/**
 * Contrato de color: qué tinta puede ir sobre qué papel, y con cuánto contraste, en los dos temas
 * y con la tinta de cada volumen. Se calcula sobre tokens.css tal cual está escrito.
 *
 * Umbrales: WCAG 2.2 (AA 4,5:1 para texto, 3:1 para gráficos y bordes de controles; AAA 7:1) y
 * APCA W3 0.0.98G: Lc 75 para el cuerpo del texto, 60 para cualquier otro texto, 45 para lo que no
 * es texto pero hay que ver (el anillo de foco) y 15 para las líneas. Se mide en valor absoluto, que es
 * lo que cuenta en APCA.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { apca, desdeOklch, enGamaSrgb, wcag } from './contraste.ts';
import type { Oklch } from './contraste.ts';
import { evaluarTokens } from './evaluar-tokens.ts';
import type { Tema } from './evaluar-tokens.ts';

const CSS = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');
const TEMAS: readonly Tema[] = ['claro', 'oscuro'];
const VOLUMENES = [null, 1, 2, 3, 4, 5, 6, 7, 8] as const;
const PAPELES = ['papel', 'papel-hundido', 'papel-elevado'] as const;

/**
 * Las variables que el tema `css-variables` de Shiki 4.6 pone en el código coloreado
 * (createCssVariablesTheme, con el prefijo --astro-code- que le da Astro). Si falta una, ese trozo de
 * código sale sin color.
 */
const VARIABLES_DE_SHIKI = [
  'foreground',
  'background',
  ...[
    'keyword',
    'constant',
    'string',
    'string-expression',
    'comment',
    'function',
    'parameter',
    'punctuation',
    'link',
    'inserted',
    'deleted',
    'changed',
  ].map((token) => `token-${token}`),
  ...['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'].flatMap((color) => [
    `ansi-${color}`,
    `ansi-bright-${color}`,
  ]),
].map((nombre) => `astro-code-${nombre}`);

const TROZOS_DE_CODIGO = VARIABLES_DE_SHIKI.filter(
  (nombre) => nombre !== 'astro-code-foreground' && nombre !== 'astro-code-background',
);

interface Par {
  readonly tinta: string;
  readonly fondos: readonly string[];
  readonly wcag: number;
  readonly apca: number;
  readonly uso: string;
}

const CUERPO = { wcag: 7, apca: 75 } as const;
const TEXTO = { wcag: 4.5, apca: 60 } as const;

/** Las combinaciones permitidas. Cualquier otra no está garantizada. */
export const PARES: readonly Par[] = [
  {
    tinta: 'tinta',
    fondos: [...PAPELES, 'acento-tenue', 'acento-suave'],
    ...CUERPO,
    uso: 'cuerpo del texto',
  },
  {
    tinta: 'tinta-secundaria',
    fondos: [...PAPELES, 'acento-tenue', 'acento-suave'],
    ...TEXTO,
    uso: 'rótulos, pies y comentarios',
  },
  { tinta: 'tinta-tenue', fondos: [...PAPELES, 'acento-tenue'], ...TEXTO, uso: 'años y números de página' },
  {
    tinta: 'acento',
    fondos: [...PAPELES, 'acento-tenue', 'acento-suave'],
    ...TEXTO,
    uso: 'texto en la tinta del volumen',
  },
  { tinta: 'sobre-acento', fondos: ['acento'], ...TEXTO, uso: 'texto sobre un relleno de acento' },
  {
    tinta: 'foco',
    fondos: [...PAPELES, 'acento-tenue', 'acento-suave'],
    wcag: 3,
    apca: 45,
    uso: 'anillo de foco',
  },
  { tinta: 'linea-firme', fondos: PAPELES, wcag: 3, apca: 15, uso: 'borde de un control' },
  { tinta: 'linea', fondos: PAPELES, wcag: 1.3, apca: 15, uso: 'separador' },
  { tinta: 'astro-code-foreground', fondos: ['astro-code-background'], ...CUERPO, uso: 'código' },
  ...TROZOS_DE_CODIGO.map((tinta) => ({
    tinta,
    fondos: ['astro-code-background'],
    ...TEXTO,
    uso: 'código coloreado',
  })),
];

const casos = TEMAS.flatMap((tema) => VOLUMENES.map((volumen) => ({ tema, volumen })));

describe.each(casos)('tema $tema, volumen $volumen', ({ tema, volumen }) => {
  const tokens = evaluarTokens(CSS, tema, volumen);
  const color = (nombre: string): Oklch => {
    const encontrado = tokens.get(nombre);
    if (encontrado === undefined) throw new Error(`No hay token de color --${nombre}`);
    return encontrado;
  };

  it('todos los colores caben en sRGB, así que ningún navegador tiene que recortarlos', () => {
    const fuera = [...tokens].filter(([, valor]) => !enGamaSrgb(desdeOklch(valor))).map(([nombre]) => nombre);
    expect(fuera).toEqual([]);
  });

  for (const par of PARES) {
    for (const fondo of par.fondos) {
      it(`--${par.tinta} sobre --${fondo} (${par.uso})`, () => {
        const tinta = desdeOklch(color(par.tinta));
        const papel = desdeOklch(color(fondo));
        expect(wcag(tinta, papel), 'WCAG').toBeGreaterThanOrEqual(par.wcag);
        expect(Math.abs(apca(tinta, papel)), 'APCA').toBeGreaterThanOrEqual(par.apca);
      });
    }
  }
});

describe('la tinta de cada volumen se puede pedir por su número desde cualquier sitio', () => {
  it.each(casos.filter(({ volumen }) => volumen !== null))(
    'tema $tema, volumen $volumen',
    ({ tema, volumen }) => {
      expect(evaluarTokens(CSS, tema, null).get(`acento-v${volumen}`)).toEqual(
        evaluarTokens(CSS, tema, volumen).get('acento'),
      );
    },
  );
});

describe('las ocho tintas pesan lo mismo (ADR 0009)', () => {
  it.each(TEMAS)('en el tema %s comparten luminosidad', (tema) => {
    const luminosidades = new Set(
      VOLUMENES.map((volumen) => evaluarTokens(CSS, tema, volumen).get('acento')?.l),
    );
    expect(luminosidades.size).toBe(1);
  });

  it.each(TEMAS)('en el tema %s comparten croma', (tema) => {
    const cromas = new Set(
      VOLUMENES.filter((volumen) => volumen !== null).map(
        (volumen) => evaluarTokens(CSS, tema, volumen).get('acento')?.c,
      ),
    );
    expect(cromas.size).toBe(1);
  });
});

describe('colores del código', () => {
  it.each(TEMAS)('en el tema %s están todas las variables que usa Shiki', (tema) => {
    const tokens = evaluarTokens(CSS, tema, null);
    expect(VARIABLES_DE_SHIKI.filter((nombre) => !tokens.has(nombre))).toEqual([]);
  });

  it.each(casos.filter(({ volumen }) => volumen !== null))(
    'tema $tema, volumen $volumen: las palabras clave van en la tinta del volumen',
    ({ tema, volumen }) => {
      const tokens = evaluarTokens(CSS, tema, volumen);
      expect(tokens.get('astro-code-token-keyword')).toEqual(tokens.get('acento'));
    },
  );
});
