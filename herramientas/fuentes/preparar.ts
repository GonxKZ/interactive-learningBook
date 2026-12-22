/**
 * `pnpm fuentes`: prepara la letra del libro a partir de las fuentes libres que instala pnpm.
 *
 * Para cada cara recorta dos archivos, el núcleo y la ampliación (ver caracteres.ts), les cambia el
 * nombre como pide la licencia, los comprime en WOFF2 con un resumen de su contenido en el nombre y
 * escribe las reglas `@font-face` con sus respaldos del sistema ya ajustados. Falla si la letra
 * esencial de la página de lectura pasa del presupuesto.
 *
 * Escribe en public/fuentes/ (archivos y licencias), src/ui/estilo/letra.css y src/ui/estilo/letra.ts.
 */
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import subsetFont from 'subset-font';
import { AMPLIACIONES, EXPONENTES, NUCLEO, rangoUnicode } from './caracteres.ts';
import { reglaDeCara, reglaDeRespaldo } from './css.ts';
import type { CaraDeRespaldo, CaraWeb } from './css.ts';
import { textoDeLicencia } from './licencias.ts';
import { cambiosDeNombre, nombresReservados, usosDeNombresReservados } from './nombres.ts';
import { ajustesDeRespaldo, anchoMedio, RESPALDOS, TEXTO_DE_REFERENCIA, varianteDe } from './respaldos.ts';
import type { MetricasDeLetra, Respaldo } from './respaldos.ts';
import { abrirSfnt, caracteres, conNombres, ejes, escribirSfnt, leerNombres, medir } from './sfnt.ts';
import type { Sfnt } from './sfnt.ts';

/** Bytes de letra que la página de lectura descarga antes de pintar. */
const PRESUPUESTO_ESENCIAL = 120_000;

const raiz = new URL('../../', import.meta.url);
const enRaiz = (ruta: string): string => fileURLToPath(new URL(ruta, raiz));
const CARPETA_PUBLICA = 'public/fuentes/';

type Estilo = 'normal' | 'italic';
type Parte = 'nucleo' | 'europeo' | 'latin' | 'griego' | 'signos' | 'cajas';
const PARTES: ReadonlyMap<Parte, ReadonlySet<number>> = new Map([['nucleo', NUCLEO], ...AMPLIACIONES]);

interface Cara {
  readonly peso: number | readonly [number, number];
  readonly estilo: Estilo;
  /** Archivo del paquete del que sale el núcleo y, si es otro, del que salen las ampliaciones. */
  readonly origenes: { readonly nucleo: string; readonly ampliaciones: string };
  /** La pide la página de lectura al cargar: se precarga y cuenta en el presupuesto. */
  readonly esencial: boolean;
}

interface Familia {
  readonly clave: keyof typeof RESPALDOS;
  readonly familia: string;
  readonly archivo: string;
  readonly paquete: string;
  readonly rasgos: readonly string[];
  /** Rasgos OpenType encendidos por defecto en el `@font-face` de esta familia. */
  readonly rasgosActivos?: readonly string[];
  /** Partes que no se recortan de esta familia: esos caracteres salen del respaldo. */
  readonly sinPartes?: readonly Parte[];
  readonly ejes?: Readonly<Record<string, number | { readonly min: number; readonly max: number }>>;
  readonly caras: readonly Cara[];
}

const MARCAS = ['ccmp', 'locl', 'mark', 'mkmk'];

const FAMILIAS: readonly Familia[] = [
  {
    clave: 'texto',
    familia: 'Estratos Texto',
    archivo: 'estratos-texto',
    paquete: '@fontsource/charis',
    // Versalitas de verdad para las siglas; las cifras de Charis ya son de caja alta y de ancho fijo.
    rasgos: [...MARCAS, 'kern', 'liga', 'smcp', 'c2sc'],
    // Charis solo trae la mitad del griego, la que usa el alfabeto fonético (α, β, θ, λ, π…, pero no ε,
    // Σ ni τ). En una fórmula se nota más mezclar letras de dos fuentes que tomarlas todas del respaldo.
    sinPartes: ['griego'],
    caras: (
      [
        [400, 'normal', true],
        [400, 'italic', true],
        [600, 'normal', true],
        [600, 'italic', false],
      ] as const
    ).map(([peso, estilo, esencial]) => {
      const archivo = `files/charis-latin-${peso}-${estilo}.woff`;
      return { peso, estilo, esencial, origenes: { nucleo: archivo, ampliaciones: archivo } };
    }),
  },
  {
    clave: 'interfaz',
    familia: 'Estratos Interfaz',
    archivo: 'estratos-interfaz',
    paquete: '@fontsource-variable/archivo',
    rasgos: [...MARCAS, 'kern', 'liga', 'rvrn', 'tnum', 'pnum'],
    // Anchura fija algo estrecha para que las etiquetas quepan en la barra y el testigo.
    ejes: { wdth: 88, wght: { min: 400, max: 700 } },
    caras: [
      {
        peso: [400, 700],
        estilo: 'normal',
        esencial: true,
        origenes: {
          nucleo: 'files/archivo-latin-wdth-normal.woff2',
          ampliaciones: 'files/archivo-latin-ext-wdth-normal.woff2',
        },
      },
    ],
  },
  {
    clave: 'codigo',
    familia: 'Estratos Código',
    archivo: 'estratos-codigo',
    paquete: '@fontsource/iosevka',
    // Sin `calt`, `liga` ni `dlig`: en el código cada carácter se ve tal cual se escribe.
    // `NWID` deja las flechas, los puntos suspensivos y las rayas en una sola columna, como las letras.
    rasgos: [...MARCAS, 'NWID'],
    rasgosActivos: ['NWID'],
    caras: [
      {
        peso: 400,
        estilo: 'normal',
        esencial: true,
        origenes: {
          nucleo: 'files/iosevka-latin-400-normal.woff',
          ampliaciones: 'files/iosevka-latin-400-normal.woff',
        },
      },
    ],
  },
];

const IDENTIFICADORES_DE_NOMBRE = Array.from({ length: 26 }, (_, id) => id);

const aBuffer = (bytes: Uint8Array): Buffer => Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const textoDe = (puntos: ReadonlySet<number>): string => String.fromCodePoint(...puntos);
const kB = (bytes: number): string => `${(bytes / 1000).toFixed(1).replace('.', ',')} kB`;

/** Abre un WOFF2 a través de harfbuzz, que es quien sabe descomprimirlo. */
async function abrirWoff2(bytes: Buffer): Promise<Sfnt> {
  return abrirSfnt(
    await subsetFont(bytes, '', {
      targetFormat: 'sfnt',
      keepAllGlyphs: true,
      preserveNameIds: IDENTIFICADORES_DE_NOMBRE,
    }),
  );
}

interface Generado {
  readonly familia: Familia;
  readonly cara: Cara;
  readonly parte: Parte;
  readonly ruta: string;
  readonly bytes: number;
  readonly fuente: Sfnt;
}

async function generar(
  familia: Familia,
  cara: Cara,
  parte: Parte,
  reservados: readonly string[],
): Promise<Generado | null> {
  const archivo = parte === 'nucleo' ? cara.origenes.nucleo : cara.origenes.ampliaciones;
  const original = await readFile(enRaiz(`node_modules/${familia.paquete}/${archivo}`));
  const recorte = abrirSfnt(
    await subsetFont(original, textoDe(PARTES.get(parte) ?? new Set()), {
      targetFormat: 'sfnt',
      keepFeatures: familia.rasgos,
      noHinting: true,
      preserveNameIds: IDENTIFICADORES_DE_NOMBRE,
      ...(familia.ejes === undefined ? {} : { variationAxes: familia.ejes }),
    }),
  );
  if (caracteres(recorte).size === 0) return null;

  const pesoDelNombre =
    typeof cara.peso === 'number'
      ? cara.peso
      : (ejes(recorte).find((eje) => eje.etiqueta === 'wght')?.defecto ?? 400);
  const anteriores = leerNombres(recorte);
  const version = /\d+(?:\.\d+)*/u.exec(anteriores.find(({ id }) => id === 5)?.texto ?? '')?.[0] ?? '';
  const metadatos: unknown = JSON.parse(
    await readFile(enRaiz(`node_modules/${familia.paquete}/metadata.json`), 'utf8'),
  );
  const nombreOriginal =
    typeof metadatos === 'object' &&
    metadatos !== null &&
    'family' in metadatos &&
    typeof metadatos.family === 'string'
      ? metadatos.family
      : familia.paquete;
  const renombrada = conNombres(
    recorte,
    cambiosDeNombre(anteriores, {
      familia: familia.familia,
      peso: Math.round(pesoDelNombre),
      estilo: cara.estilo,
      origen: `${nombreOriginal} ${version}`.trim(),
    }),
  );

  const woff2 = await subsetFont(aBuffer(escribirSfnt(renombrada)), '', {
    targetFormat: 'woff2',
    keepAllGlyphs: true,
    preserveNameIds: [...new Set(leerNombres(renombrada).map(({ id }) => id))],
  });

  // Comprobación de lo que de verdad se publica, no de lo que se quería publicar.
  const publicada = await abrirWoff2(woff2);
  const nombres = leerNombres(publicada);
  const usos = usosDeNombresReservados(nombres, reservados);
  if (usos.length > 0) {
    throw new Error(
      `${familia.familia}: sigue presentándose como ${usos.map((uso) => `«${uso.texto}»`).join(', ')}`,
    );
  }
  if (!nombres.some(({ id, texto }) => id === 16 && texto === familia.familia)) {
    throw new Error(`${familia.familia}: la familia tipográfica no quedó escrita`);
  }
  if (familia.ejes !== undefined) {
    const anchura = ejes(publicada).find((eje) => eje.etiqueta === 'wdth');
    if (anchura !== undefined) throw new Error(`${familia.familia}: la anchura debía quedar fija`);
  }

  const pesoEnNombre = typeof cara.peso === 'number' ? String(cara.peso) : cara.peso.join('-');
  const resumen = createHash('sha256').update(woff2).digest('hex').slice(0, 10);
  const nombre = `${familia.archivo}-${pesoEnNombre}${cara.estilo === 'italic' ? '-cursiva' : ''}-${parte}.${resumen}.woff2`;
  await writeFile(enRaiz(`${CARPETA_PUBLICA}${nombre}`), woff2);
  return { familia, cara, parte, ruta: `/fuentes/${nombre}`, bytes: woff2.length, fuente: publicada };
}

function metricas(fuente: Sfnt): MetricasDeLetra {
  const medidas = medir(fuente);
  return {
    unidadesPorEm: medidas.unidadesPorEm,
    ascendente: medidas.ascendente,
    descendente: medidas.descendente,
    separacion: medidas.separacion,
    anchoMedio: anchoMedio(medidas, TEXTO_DE_REFERENCIA),
  };
}

/** Una instancia fija de una fuente variable, solo para medir cuánto ocupa a ese peso. */
async function anchoAlPeso(familia: Familia, cara: Cara, peso: number): Promise<number> {
  const original = await readFile(enRaiz(`node_modules/${familia.paquete}/${cara.origenes.nucleo}`));
  const instancia = await subsetFont(original, TEXTO_DE_REFERENCIA, {
    targetFormat: 'sfnt',
    variationAxes: { ...familia.ejes, wght: peso },
  });
  return anchoMedio(medir(abrirSfnt(instancia)), TEXTO_DE_REFERENCIA);
}

async function respaldosDe(
  familia: Familia,
  cara: Cara,
  base: MetricasDeLetra,
): Promise<readonly CaraDeRespaldo[]> {
  const respaldos: readonly Respaldo[] = RESPALDOS[familia.clave];
  const buscar = (peso: number): Respaldo | undefined =>
    respaldos.find((respaldo) => respaldo.variante === varianteDe(peso, cara.estilo));
  const pesos = typeof cara.peso === 'number' ? [cara.peso] : [cara.peso[0], cara.peso[1]];
  const caras: CaraDeRespaldo[] = [];
  for (const peso of pesos) {
    const respaldo = buscar(peso);
    if (respaldo === undefined) continue;
    const ancho = typeof cara.peso === 'number' ? base.anchoMedio : await anchoAlPeso(familia, cara, peso);
    caras.push({
      familia: `${familia.familia} respaldo`,
      peso,
      estilo: cara.estilo,
      locales: respaldo.locales,
      ajustes: ajustesDeRespaldo({ ...base, anchoMedio: ancho }, respaldo.anchoMedio),
    });
  }
  return caras;
}

/** Hasta qué peso de la interfaz sirve cada peso de la letra de lectura para sus exponentes. */
const PESOS_DE_EXPONENTES = new Map([
  [400, [400, 500]],
  [600, [600, 700]],
] as const);

/**
 * La letra de la interfaz solo trae «¹», «²» y «³»: el resto lo pondría el sistema, a otra altura. Sus exponentes y
 * subíndices salen todos de la letra de lectura, de los mismos archivos que ya usa la prosa. Las métricas son las de
 * la interfaz, para que un exponente no abra el renglón.
 */
function reglasDeExponentes(
  generados: readonly Generado[],
  metricas: CaraWeb['metricas'],
): readonly string[] {
  return generados.flatMap(({ familia, cara: { peso, estilo }, ruta, fuente }) => {
    const pesos = peso === 400 || peso === 600 ? PESOS_DE_EXPONENTES.get(peso) : undefined;
    const suyos = [...caracteres(fuente)].filter((codigo) => EXPONENTES.has(codigo));
    if (familia.clave !== 'texto' || estilo !== 'normal' || pesos === undefined || suyos.length === 0)
      return [];
    const rango = rangoUnicode(suyos);
    return [
      reglaDeCara({ familia: 'Estratos Exponentes', peso: pesos, estilo, archivo: ruta, rango, metricas }),
    ];
  });
}

async function formatear(texto: string, ruta: string): Promise<string> {
  const opciones = await resolveConfig(ruta);
  return format(texto, { ...opciones, filepath: ruta });
}

async function preparar(): Promise<void> {
  await mkdir(enRaiz(CARPETA_PUBLICA), { recursive: true });
  const anteriores = (await readdir(enRaiz(CARPETA_PUBLICA))).filter((nombre) =>
    /^estratos-.+\.woff2$/u.test(nombre),
  );
  await Promise.all(anteriores.map((nombre) => rm(enRaiz(`${CARPETA_PUBLICA}${nombre}`))));

  const reglas: string[] = [];
  const respaldos: string[] = [];
  const generados: Generado[] = [];
  for (const familia of FAMILIAS) {
    const licencia = await readFile(enRaiz(`node_modules/${familia.paquete}/LICENSE`), 'utf8');
    const reservados = nombresReservados(licencia);
    let origen = familia.paquete;
    for (const cara of familia.caras) {
      for (const parte of PARTES.keys()) {
        if (familia.sinPartes?.includes(parte) === true) continue;
        const generado = await generar(familia, cara, parte, reservados);
        if (generado === null) continue;
        generados.push(generado);
        const medidas = metricas(
          parte === 'nucleo'
            ? generado.fuente
            : (generados.find((g) => g.cara === cara && g.parte === 'nucleo')?.fuente ?? generado.fuente),
        );
        const web: CaraWeb = {
          familia: familia.familia,
          peso: cara.peso,
          estilo: cara.estilo,
          archivo: generado.ruta,
          rango: rangoUnicode(caracteres(generado.fuente)),
          ...(familia.rasgosActivos === undefined ? {} : { rasgosActivos: familia.rasgosActivos }),
          metricas: {
            ascendente: medidas.ascendente / medidas.unidadesPorEm,
            descendente: medidas.descendente / medidas.unidadesPorEm,
            separacion: medidas.separacion / medidas.unidadesPorEm,
          },
        };
        reglas.push(reglaDeCara(web));
        // El «+» de la letra de lectura es tan ancho que «C++» parece «C + +»: el del texto sale de aquí.
        if (familia.clave === 'interfaz' && parte === 'nucleo') {
          reglas.push(reglaDeCara({ ...web, familia: 'Estratos Signos', rango: rangoUnicode([0x2b]) }));
          reglas.push(...reglasDeExponentes(generados, web.metricas));
        }
        if (parte === 'nucleo') {
          for (const respaldo of await respaldosDe(familia, cara, medidas))
            respaldos.push(reglaDeRespaldo(respaldo));
          origen =
            /Recorte de (.+) para el libro/u.exec(
              leerNombres(generado.fuente).find(({ id }) => id === 10)?.texto ?? '',
            )?.[1] ?? origen;
        }
      }
    }
    await writeFile(
      enRaiz(`${CARPETA_PUBLICA}LICENCIA-${familia.archivo}.txt`),
      textoDeLicencia({ familia: familia.familia, origen, reservados, licencia }),
    );
  }

  const css = [
    '/*',
    ' * Generado por `pnpm fuentes` (herramientas/fuentes/preparar.ts). No se edita a mano.',
    ' *',
    ' * La letra del libro, recortada a los caracteres que usa y renombrada, y sus respaldos del sistema',
    ' * ajustados para ocupar lo mismo. Las licencias están junto a los archivos, en public/fuentes/.',
    ' */',
    '',
    ...reglas,
    '',
    ...respaldos,
  ].join('\n');
  const rutaCss = enRaiz('src/ui/estilo/letra.css');
  await writeFile(rutaCss, await formatear(css, rutaCss));

  const esenciales = generados.filter(({ cara, parte }) => cara.esencial && parte === 'nucleo');
  const archivos = generados.map(({ familia, cara, parte, ruta, fuente }) => ({
    familia: familia.clave,
    peso: cara.peso,
    estilo: cara.estilo,
    parte,
    ruta,
    rango: rangoUnicode(caracteres(fuente)),
  }));
  const rutaTs = enRaiz('src/ui/estilo/letra.ts');
  const ts = [
    '/** Generado por `pnpm fuentes` (herramientas/fuentes/preparar.ts). No se edita a mano. */',
    '',
    '/** Archivos de letra que la página de lectura pide antes de pintar, para precargarlos. */',
    `export const LETRA_ESENCIAL = ${JSON.stringify(esenciales.map(({ ruta }) => ruta))} as const;`,
    '',
    '/**',
    ' * Todos los archivos, con los caracteres que trae cada uno. La página que lleve caracteres de una parte',
    ' * que no es esencial (una «ł», una flecha rara) puede precargar también ese archivo.',
    ' */',
    `export const ARCHIVOS_DE_LETRA = ${JSON.stringify(archivos)} as const;`,
  ].join('\n');
  await writeFile(rutaTs, await formatear(ts, rutaTs));

  for (const { familia, cara, parte, ruta, bytes } of generados) {
    const marca = cara.esencial && parte === 'nucleo' ? '•' : ' ';
    console.log(`${marca} ${kB(bytes).padStart(9)}  ${familia.familia.padEnd(18)} ${ruta}`);
  }
  const total = esenciales.reduce((suma, { bytes }) => suma + bytes, 0);
  console.log(`\nLetra esencial (•) de la página de lectura: ${kB(total)} de ${kB(PRESUPUESTO_ESENCIAL)}.`);
  if (total > PRESUPUESTO_ESENCIAL) {
    console.error('Se pasa del presupuesto.');
    process.exitCode = 1;
  }
}

await preparar();
