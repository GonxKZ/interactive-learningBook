/**
 * Un libro pequeño con un defecto de cada clase, puesto a propósito. Es el de `limpio/` con unos cuantos
 * archivos cambiados, y la comprobación tiene que encontrarlos todos, cada uno en su línea, y nada más.
 */
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { informar } from '#herramientas/contenido/informe.ts';
import { leerContenido } from '#infra/contenido/contenido.ts';
import type { Lectura } from '#infra/contenido/contenido.ts';
import { mapaDeDependencias, revisarContenido } from '#infra/contenido/revision.ts';
import type { Hallazgo, Revision } from '#infra/contenido/revision.ts';
import { bibliotecaDePrueba, obraDePrueba } from './biblioteca.ts';

const LIMPIO = fileURLToPath(new URL('./limpio/', import.meta.url));

const biblioteca = bibliotecaDePrueba();

const COLA = 'una palabra más para que el tema ocupe lo suyo y nadie lo tome por una frase suelta de otro. ';

/** El capítulo «ambito», con defectos. */
const AMBITO = `Antes de empezar, un poco de <T id="hilo">hilos</T> y de <T id="memori">memoria</T>.

# Un titular de más

## El nombre y lo nombrado

<Desarrolla tema="ocultacion" />

Esto se queda corto.

## Lo demás

<Desarrolla tema="inventado" />

${COLA.repeat(5)}

La <T id="pila" adelanto="sitio de cada llamada">pila</T> y su <Define id="pila">definición</Define>.
Otra <Define id="pila">vez</Define>, y la <Define id="memoria">memoria</Define> de otro.
Y <T id="memoria" adelanto="bytes en fila">la memoria</T>, que ya se sabe.

Una obra <F id="r-c32" en="§1" />, una sin lugar <F id="r-c23" /> y una copia <F id="r-c23-otra" en="§2" />.

<Lamina id="lam-pila" pieza="marca" />

<Lamina id="lam-monton" />

<Lamina id="lam-marco" />

<Diseccion id="dis-estatic" />

<Secuencia id="sec-nueva" />

<Codigo ejemplo="ambito/colgantes" archivo="colgante.c" />

<Medicion id="ambito/colgante" />

<RayosX id="rx-nombre" capa="0" />

<Laboratorio id="lab01" escena="conflictos" />

<Laboratorio id="lab01" escena="tlb/entera" />

<Laboratorio id="lab01" escena="tbl/entera" />

<Instrumento id="ins-texto" escena="lunar" />

<Grafica id="g" />

Vuelve a <C id="memorias">otro sitio</C> o a <C id="memoria" a="bytes-con-direccion">los bytes</C>.
Más en <C id="sin-escribir" a="crear">hilos</C>.

<Mito n={7} />

<Epi c="opinion">Es lo mejor.</Epi>

<Ejercicio id="Sombra" titulo="Uno" tipo="lapiz">Mal nombre.</Ejercicio>

<Ejercicio id="tapar" titulo="Dos" tipo="lapiz">Bien.</Ejercicio>

<Ejercicio id="tapar" titulo="Tres" tipo="lapiz">Repetido.</Ejercicio>
`;

const PILA = `export default {
  id: 'pila',
  nombre: 'pila',
  ingles: 'stack',
  variantes: [],
  necesidad: 'Cada llamada necesita sitio.',
  definicion: 'Zona de [[memoria]] que crece.',
  frontera: '',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'memoria', vinculo: 'presupone', explicacion: 'Es parte de ella.' },
    { termino: 'monton', vinculo: 'se-distingue-de', explicacion: 'Va por su cuenta.' },
  ],
  citas: [{ recurso: 'r-c23-otra', lugar: '§6.7.5.4' }],
};
`;

const LAMINA_SUELTA = `export default {
  id: 'lam-suelta',
  titulo: 'Una lámina que no cuenta nada',
  pregunta: '¿Y qué?',
  omite: ['Casi todo.'],
  fuentes: [{ recurso: 'r-c23', lugar: '§1' }],
  piezas: [
    {
      id: 'caja',
      padre: null,
      nombre: 'Caja',
      categoria: 'ilustracion',
      queEs: 'Una caja.',
      porQue: 'Por poner algo.',
      abre: 'lam-suelta',
    },
  ],
  relaciones: [],
  recorridos: [],
};
`;

/** Un archivo del libro limpio con un trozo cambiado. */
async function cambiado(archivo: string, antes: string, despues: string): Promise<string> {
  const texto = await readFile(join(LIMPIO, archivo), 'utf8');
  if (!texto.includes(antes)) throw new Error(`${archivo} ya no contiene «${antes}»`);
  return texto.replace(antes, despues);
}

const CAMBIOS: Readonly<Record<string, string>> = {
  'src/domain/laboratorios/lab01/laboratorio.ts': await cambiado(
    'src/domain/laboratorios/lab01/laboratorio.ts',
    "mesas: ['cache'],",
    "mesas: ['cache'],\n  previstas: ['tlb'],",
  ),
  'contenido/v1/ambito.mdx': AMBITO,
  'contenido/v1/suelto/nota.mdx': 'Un texto fuera de sitio.\n',
  'contenido/v1/de-mas.mdx': '## Uno\n\nNo está en el plan.\n',
  'contenido/v2/roto.mdx': '## Uno\n\n<Nota>\n\nSe queda abierta.\n',
  'contenido/ontologia/pila.ts': PILA,
  'contenido/laminas/lam-suelta/lamina.ts': LAMINA_SUELTA,
  'contenido/secuencias/sec-otra.ts': await readFile(
    join(LIMPIO, 'contenido/secuencias/sec-llamada.ts'),
    'utf8',
  ),
  'contenido/plan/volumen-1.ts': await cambiado(
    'contenido/plan/volumen-1.ts',
    "  instrumentos: ['ins-texto'],",
    "  instrumentos: ['ins-texto'],\n  laminas: ['lam-marco'],",
  ),
  'contenido/plan/volumen-2.ts': (
    await cambiado('contenido/plan/volumen-2.ts', "prerrequisitos: ['ambito']", "prerrequisitos: ['ambitos']")
  ).replace('hitos: [],', "hitos: ['ms-1960-algo'],"),
};

let raiz: string;
let lectura: Lectura;
let revision: Revision;

beforeAll(async () => {
  raiz = await mkdtemp(join(tmpdir(), 'hilos-'));
  await cp(LIMPIO, raiz, { recursive: true });
  for (const [archivo, texto] of Object.entries(CAMBIOS)) {
    await mkdir(dirname(join(raiz, archivo)), { recursive: true });
    await writeFile(join(raiz, archivo), texto);
  }
  lectura = await leerContenido(biblioteca, { raiz });
  revision = revisarContenido(lectura, biblioteca);
});
afterAll(() => rm(raiz, { recursive: true, force: true }));

/** Cada defecto: el archivo, el trozo que está en su línea (`null` si es del archivo entero) y qué se dice. */
const esperar = (
  archivo: string,
  defectos: readonly (readonly [trozo: string | null, que: string])[],
): readonly string[] =>
  defectos.map(([trozo, que]) => {
    if (trozo === null) return `${archivo}:- ${que}`;
    const linea = (CAMBIOS[archivo] ?? '').split('\n').findIndex((una) => una.includes(trozo));
    if (linea === -1) throw new Error(`«${trozo}» no está en ${archivo}`);
    return `${archivo}:${linea + 1} ${que}`;
  });

const deClase = (clase: Hallazgo['clase']): readonly string[] =>
  revision.hallazgos
    .filter((hallazgo) => hallazgo.clase === clase)
    .map(({ archivo, linea, que }) => `${archivo}:${linea ?? '-'} ${que}`)
    .sort();

const ESPERADOS = [
  ...esperar('contenido/v1/ambito.mdx', [
    ['id="hilo"', 'Da por sabido «hilo» antes de construirlo (sin-escribir)'],
    ['id="memori"', 'Da por sabido «memori», que ningún capítulo construye'],
    ['# Un titular de más', 'El capítulo tiene un titular de nivel 1'],
    ['tema="ocultacion"', 'Despacha el tema «ocultacion» en 4 palabras'],
    ['tema="inventado"', 'Dice desarrollar «inventado», que no está en su plan'],
    ['>vez<', 'Define «pila», que ya estaba definido'],
    ['</Define> de otro', 'Define «memoria», que corresponde a memoria'],
    ['bytes en fila', 'Adelanta «memoria», que el lector ya conoce de memoria'],
    ['r-c32', 'No existe la obra «r-c32»'],
    ['sin lugar', '<F> no dice «en»'],
    ['r-c23-otra', '«r-c23-otra» es una copia de «r-c23», y la obra tiene su página en la original'],
    ['pieza="marca"', '«lam-pila» no tiene ninguna pieza «marca»'],
    ['lam-monton', 'No existe la lámina «lam-monton»'],
    ['dis-estatic', 'No existe la disección «dis-estatic»'],
    ['sec-nueva', 'No existe la secuencia «sec-nueva»'],
    ['ambito/colgantes', 'No existe el ejemplo «ambito/colgantes»'],
    ['<Medicion', 'El ejemplo «ambito/colgante» no tiene medidas'],
    ['capa="0"', '<RayosX> no admite «capa»'],
    [
      'conflictos',
      'En «lab01» no hay ninguna escena que se llame «conflictos». Si es de una mesa prevista, escribe «tlb/conflictos»',
    ],
    ['tbl/entera', '«lab01» no tiene ninguna mesa que se llame «tbl»'],
    ['lunar', '«ins-texto» no tiene ninguna escena que se llame «lunar»'],
    ['<Grafica', '<Grafica> no es un componente del libro'],
    ['id="memorias"', 'No existe el capítulo «memorias»'],
    ['bytes-con-direccion', '«memoria» no tiene ningún apartado «bytes-con-direccion»'],
    ['n={7}', 'No existe el mito «7»'],
    ['c="opinion"', '<Epi> no admite «opinion» en «c»'],
    ['id="Sombra"', 'El id «Sombra» no sirve como dirección'],
    ['Repetido.', 'Ya hay un ejercicio «tapar» en la línea 58'],
    [null, 'Promete mito:6 y no aparece en su texto'],
    [null, 'Promete recurso:r-cpp23 y no aparece en su texto'],
  ]),
  ...esperar('contenido/v1/de-mas.mdx', [
    [null, 'Tiene texto pero no figura en el plan'],
    [null, 'Desde este capítulo no se puede subir hacia la historia'],
    [null, 'Desde este capítulo no se puede bajar hacia la máquina'],
  ]),
  ...esperar('contenido/v1/suelto/nota.mdx', [
    [null, 'Este .mdx no es un capítulo, y con él la construcción se detiene'],
  ]),
  ...esperar('contenido/v2/roto.mdx', [
    ['<Nota>', 'El MDX no se puede leer: Expected a closing tag for `<Nota>` (3:1-3:7)'],
  ]),
  ...esperar('contenido/ontologia/pila.ts', [
    ["frontera: ''", 'El término «pila» no dice su frontera'],
    [
      "recurso: 'r-c23-otra'",
      '«r-c23-otra» es una copia de «r-c23», y la obra tiene su página en la original',
    ],
    ["'monton'", 'No existe el término «monton»'],
  ]),
  ...esperar('contenido/laminas/lam-suelta/lamina.ts', [
    ["id: 'caja'", '«caja» no se relaciona con nada'],
    [null, 'No cuenta ningún recorrido'],
    [null, 'Acercándose desde lam-suelta se vuelve a lam-suelta'],
  ]),
  ...esperar('contenido/secuencias/sec-otra.ts', [
    ["id: 'sec-llamada'", 'El id «sec-llamada» no es el que dice el nombre de su archivo, «sec-otra»'],
  ]),
  ...esperar('contenido/plan/volumen-2.ts', [
    ["['ambitos']", 'No existe el capítulo «ambitos»'],
    ['ms-1960-algo', 'No existe el hito «ms-1960-algo»'],
  ]),
];

describe('un libro con defectos puestos a propósito', () => {
  test('se encuentran todos, cada uno en su línea, y ninguno más', () => {
    expect(deClase('error')).toEqual([...ESPERADOS].sort());
    expect(ESPERADOS.length).toBeGreaterThan(25);
  });

  test('lo que falta y es del propio capítulo puede llegar después', () => {
    expect(deClase('por-hacer')).toEqual(
      esperar('contenido/v1/ambito.mdx', [
        ['lam-marco', 'Falta la lámina «lam-marco», que es de este capítulo'],
      ]),
    );
  });

  test('lo que tienen que escribir otros se espera', () => {
    expect(deClase('en-espera')).toEqual(
      esperar('contenido/v1/ambito.mdx', [
        ['id="hilo"', 'Todavía no existe el término «hilo»'],
        ['tlb/entera', 'Todavía no existe la mesa «tlb» de «lab01»'],
        ['id="sin-escribir"', 'Todavía no existe el apartado «crear» de «sin-escribir»'],
      ]).toSorted(),
    );
  });

  test('la mesa prevista la harán otros, y para publicar tiene que estar', () => {
    const elegidos = new Set(['ambito']);
    expect(informar(revision, { elegidos, publicar: false }).texto).toContain(
      'laboratorio lab01#tlb · Lo hará el equipo de los laboratorios',
    );
    expect(informar(revision, { elegidos, publicar: true }).texto).toContain(
      'Todavía no existe la mesa «tlb» de «lab01»\n  → Lo hará el equipo de los laboratorios',
    );
  });

  test('cada hallazgo dice de qué capítulo es, también los de sus datos', () => {
    const duenos = new Map(revision.hallazgos.map(({ archivo, capitulo }) => [archivo, capitulo]));
    expect(duenos.get('contenido/v1/ambito.mdx')).toBe('ambito');
    expect(duenos.get('contenido/ontologia/pila.ts')).toBe('ambito');
    expect(duenos.get('contenido/plan/volumen-2.ts')).toBe('sin-escribir');
    expect(duenos.get('contenido/laminas/lam-suelta/lamina.ts')).toBeNull();
  });

  test('todos los mensajes empiezan en mayúscula y dicen cómo se arregla', () => {
    for (const { que, arreglo } of revision.hallazgos) {
      expect(que).toMatch(/^[\p{Lu}«<]/u);
      expect(arreglo).not.toBe('');
      expect(`${que}${arreglo}`).not.toMatch(/undefined|null|\[object/u);
    }
  });

  test('la guía explica cada mensaje', async () => {
    const guia = await readFile(
      new URL('../../docs/guias/comprobar-el-contenido.md', import.meta.url),
      'utf8',
    );
    // De cada aviso, la frase que no cambia de uno a otro: sin nombres, cifras ni la clase de lo que falta.
    const frases = revision.hallazgos.map(({ que }) =>
      que
        .replace(/^(Promete|No existe|Todavía no existe|Acercándose desde) .*/u, '$1')
        .replace(/^(?:En )?«[^»]*» no (?:hay|tiene) (ninguna escena).*/u, '$1')
        .split(/«[^»]*»|<[^>]*>|\d+|:|\(|, /u)
        .map((trozo) => trozo.trim())
        .find((trozo) => trozo.length > 3),
    );
    expect([...new Set(frases)].filter((frase) => !guia.includes(frase ?? 'sin frase'))).toEqual([]);
  });

  test('el capítulo sin escribir sale aparte, con su sitio en el plan', () => {
    expect(revision.sinEscribir).toEqual([
      { capitulo: 'sin-escribir', volumen: 2, archivo: 'contenido/plan/volumen-2.ts', linea: 4 },
    ]);
  });
});

describe('el libro limpio', () => {
  test('no tiene ningún hilo suelto', async () => {
    const limpio = await leerContenido(biblioteca, { raiz: LIMPIO });
    expect(revisarContenido(limpio, biblioteca).hallazgos).toEqual([]);
  });

  test('una obra añadida la tiene que citar alguien, y espera si su capítulo está sin escribir', async () => {
    const con = async (id: string, ...capitulos: readonly string[]) => {
      const obra = { ...obraDePrueba(id), anadida: { edicion: 'la 1', abierta: '2026-12-22', capitulos } };
      const sumada = { ...biblioteca, recursos: new Map([...biblioteca.recursos, [id, obra]]) };
      const suya = await leerContenido(sumada, { raiz: LIMPIO });
      return revisarContenido(suya, sumada).hallazgos.map(({ clase, capitulo, archivo, que }) => ({
        clase,
        capitulo,
        archivo,
        que,
      }));
    };
    const archivo = 'datos/anadidas/r-nueva.json';
    expect(await con('r-c23', 'memoria')).toEqual([]);
    expect(await con('r-nueva', 'memoria')).toEqual([
      { clase: 'error', capitulo: null, archivo, que: 'Nadie cita «r-nueva»' },
    ]);
    expect(await con('r-nueva', 'memoria', 'sin-escribir')).toEqual([
      { clase: 'en-espera', capitulo: 'sin-escribir', archivo, que: 'Nadie cita todavía «r-nueva»' },
    ]);
    expect(await con('r-nueva', 'memorias')).toEqual([
      { clase: 'error', capitulo: null, archivo, que: 'La pide «memorias», que no es ningún capítulo' },
    ]);
  });

  test('el mapa dice qué hay que haber leído antes de cada capítulo y qué abre', async () => {
    expect(mapaDeDependencias(await leerContenido(biblioteca, { raiz: LIMPIO }))).toEqual([
      { capitulo: 'memoria', necesita: [], abre: [{ capitulo: 'ambito', terminos: ['memoria'] }] },
      { capitulo: 'ambito', necesita: [{ capitulo: 'memoria', terminos: ['memoria'] }], abre: [] },
    ]);
  });
});
