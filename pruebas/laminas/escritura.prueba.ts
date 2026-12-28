/**
 * Los relatos de las láminas se leen seguidos, como un capítulo, y pasan la misma revisión de estilo. Aquí se
 * exigen los errores y los dos avisos que se oyen al leer una lámina entera: todas las frases cortas y todos
 * los títulos con el mismo comienzo. Los demás avisos los mira quien la lee.
 *
 * Lo que la revisión no lee no lo puede señalar, así que se comprueba también que lo ha leído todo.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Relato } from '#dominio/anatomia/relato.ts';
import type { Pieza } from '#dominio/prosa/documento.ts';
import { leerComentario } from '#dominio/prosa/excepciones.ts';
import { extraerTs } from '#herramientas/prosa/extraer-ts.ts';
import { ejecutar } from '#herramientas/prosa/orden.ts';
import { piezasDeMarcado, piezasDeRelato } from '#herramientas/prosa/piezas.ts';
import { HUECO_CITADO } from '#herramientas/prosa/plantillas.ts';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

const RAIZ = resolve(import.meta.dirname, '../..');
const EXIGIDOS: readonly string[] = ['faltan-frases-largas', 'titulos-con-la-misma-hechura'];
/** Con tantas piezas que llevan el mismo título, ninguno dice lo que se cuenta debajo. */
const DEMASIADOS_IGUALES = 3;

/** Las que se escribieron antes de que la revisión leyera los relatos. La lista solo puede menguar. */
const POR_REESCRIBIR: ReadonlySet<string> = new Set(['lam-organizacion-de-la-dram']);

const rutaDe = (lamina: string): string => `contenido/laminas/${lamina}/relatos.ts`;
const relatos = new Map(
  Object.entries(
    import.meta.glob<Readonly<Record<string, Relato>>>('/contenido/laminas/*/relatos.ts', {
      eager: true,
      import: 'RELATOS',
    }),
  ).map(([ruta, suyos]) => [ruta.split('/').at(-2) ?? '', Object.values(suyos)]),
);
const laminas = [...relatos.keys()];

const { hallazgos } = z
  .object({
    hallazgos: z.array(
      z.object({ ruta: z.string(), linea: z.number(), regla: z.string(), gravedad: z.string() }),
    ),
  })
  .parse(JSON.parse(ejecutar(['--json', ...laminas.map(rutaDe)], RAIZ).salida));

const seLee = (piezas: readonly Pieza[]): string =>
  piezas
    .map(({ texto }) => texto)
    .join('')
    .trim();

/** Si es el mismo texto. De una plantilla se conocen el principio y el final, y lo que saldrá en sus huecos no. */
function esElMismo(leido: string, escrito: string): boolean {
  const [principio = '', ...resto] = leido.split(HUECO_CITADO);
  const final = resto.at(-1);
  return final === undefined ? leido === escrito : escrito.startsWith(principio) && escrito.endsWith(final);
}

/** Lo que hay que arreglar en una lámina: lo que dice la revisión, con su línea, y lo que no puede ver ella. */
function porArreglar(lamina: string): string[] {
  const ruta = rutaDe(lamina);
  const { bloques, comentarios } = extraerTs(readFileSync(resolve(RAIZ, ruta), 'utf8'), ruta);
  const leidos = bloques.map(({ piezas }) => seLee(piezas));
  const apartados = (relatos.get(lamina) ?? []).flatMap((relato) => relato.apartados);
  const titulos = apartados.flatMap(({ titulo }) =>
    titulo === undefined ? [] : [seLee(piezasDeMarcado(titulo, titulo, 0))],
  );
  const parrafos = apartados.flatMap((apartado) =>
    apartado.parrafos.map((parrafo) => seLee(piezasDeRelato(parrafo, parrafo, 0))),
  );
  return [
    ...hallazgos
      .filter((hallazgo) => hallazgo.ruta === ruta)
      .filter(({ regla, gravedad }) => gravedad === 'error' || EXIGIDOS.includes(regla))
      .map(({ linea, regla }) => `línea ${String(linea)}: ${regla}`),
    ...comentarios
      .map(({ texto }) => leerComentario(texto))
      .flatMap((comentario) => (comentario.clase === 'permiso' ? comentario.reglas : []))
      .filter((regla) => EXIGIDOS.includes(regla))
      .map((regla) => `no vale un permiso para «${regla}»`),
    ...[...titulos, ...parrafos]
      .filter((escrito) => !leidos.some((leido) => esElMismo(leido, escrito)))
      .map((escrito) => `la revisión no lee «${escrito}»: escríbelo entero en su archivo`),
    ...[...new Set(titulos)]
      .map((titulo) => ({ titulo, veces: titulos.filter((otro) => otro === titulo).length }))
      .filter(({ veces }) => veces >= DEMASIADOS_IGUALES)
      .map(({ titulo, veces }) => `el título «${titulo}» sale ${String(veces)} veces`),
  ];
}

describe('cómo están escritos los relatos', () => {
  it.each(laminas.filter((lamina) => !POR_REESCRIBIR.has(lamina)))('%s', (lamina) => {
    expect(porArreglar(lamina)).toEqual([]);
  });

  it.each([...POR_REESCRIBIR])('%s sigue por reescribir: si ya no, se quita de la lista', (lamina) => {
    expect(laminas).toContain(lamina);
    expect(porArreglar(lamina)).not.toEqual([]);
  });
});
