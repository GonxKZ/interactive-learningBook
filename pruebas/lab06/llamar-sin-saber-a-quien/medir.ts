/**
 * Crea las mismas listas de figuras con GCC, G++, `rustc` y HotSpot, lee su memoria palabra por palabra y
 * la compara con la de la mesa. Guarda en `medidas.json` lo que ha salido, para que la CI lo compruebe
 * sin compiladores.
 *
 *     node pruebas/lab06/llamar-sin-saber-a-quien/medir.ts
 */
import { execFile, execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { casosDe, MODOS, MONTON_DE_JAVA, SEMILLA, VARIANTES } from './casos.ts';
import type { Variante } from './casos.ts';
import { distancias, escribirLinea, huellaDe, imagenDe, NUMERO_DE_TIPO, situar } from './imagen.ts';
import type { Caso, Imagen } from './imagen.ts';
import { nombreDeVariante, programaDeJava, programaDeRust } from './programas.ts';

const ejecutar = promisify(execFile);
const carpeta = mkdtempSync(join(tmpdir(), 'lab06-mesa-'));
const A_LA_VEZ = 4;

const correr = (orden: string, ...argumentos: readonly string[]) =>
  ejecutar('nice', ['-n', '10', orden, ...argumentos], { cwd: carpeta, maxBuffer: 1 << 28 });

function preguntar(orden: string, argumentos: readonly string[], entrada: string): Promise<string> {
  return new Promise((resolver, fallar) => {
    const proceso = spawn('nice', ['-n', '10', orden, ...argumentos], {
      cwd: carpeta,
      stdio: ['pipe', 'pipe', 'inherit'],
    });
    let salida = '';
    proceso.stdout.setEncoding('utf8').on('data', (trozo: string) => (salida += trozo));
    proceso.on('error', fallar);
    proceso.on('close', (codigo) => {
      if (codigo === 0) resolver(salida);
      else fallar(new Error(`${orden} ha acabado con ${String(codigo)}`));
    });
    proceso.stdin.end(entrada);
  });
}

const version = (orden: string): string =>
  execFileSync(orden, ['--version'], { encoding: 'utf8' }).split('\n')[0]?.trim() ?? '';

const fuente = (archivo: string): string =>
  readFileSync(new URL(`programas/${archivo}`, import.meta.url), 'utf8');

/** `_ZThn16_NK7Circulo4areaEv` → `ajuste-circulo-area`, y así con lo que puede salir en una tabla. */
function nombreDeSimbolo(simbolo: string): string {
  // `_ZNSt17_Function_handlerIFdvE6LlamarI7CirculoEE9_M_invokeE…` → `funcion-circulo-llamar`.
  const [, figura = '', papel] =
    /^_ZNSt17_Function_handlerIFdvE6LlamarI\d+(\w+?)EE\d+_M_(invoke|manager)/u.exec(simbolo) ?? [];
  if (papel !== undefined) {
    return `funcion-${figura.toLowerCase()}-${papel === 'invoke' ? 'llamar' : 'gestor'}`;
  }
  const tipo = /^_ZTI\d+(\w+)$/u.exec(simbolo)?.[1];
  if (tipo !== undefined) return `tipo-${tipo.toLowerCase()}+0`;
  const [, ajuste, clase = '', resto = ''] = /^_Z(Thn\d+_)?NK?\d+?([A-Z][a-z]+)(.*)Ev$/u.exec(simbolo) ?? [];
  const que =
    resto === 'D0' ? 'destruir-y-liberar' : /^D[12]/u.test(resto) ? 'destruir' : resto.replace(/^\d+/u, '');
  if (clase === 'Nombrado') return `funcion-${que}`;
  return `${ajuste === undefined ? 'funcion' : 'ajuste'}-${clase.toLowerCase()}-${que}`;
}

const escribirCaso = ({ figuras }: Caso, { lineas }: Imagen): string =>
  [
    figuras.length,
    ...figuras.flatMap(({ tipo, medidas: [una = 0, otra = 0] }) => [NUMERO_DE_TIPO[tipo], una, otra]),
    ...lineas.flatMap(({ bloque, desplazamiento, octetos }) => [bloque, desplazamiento, octetos]),
  ].join(' ');

/** Lo que ha contestado un programa, con el mismo formato que la imagen del modelo. */
function leerRespuesta(
  imagen: Imagen,
  sitios: ReadonlyMap<string, number>,
  valores: readonly string[],
  baseDeClases: number,
): readonly string[] {
  const lineas = imagen.lineas.map((linea, posicion) => {
    const [bruto = '?', simbolo] = (valores[posicion] ?? '?').split(' ');
    const leer = (): string => {
      switch (linea.lectura) {
        case 'numero':
          return bruto;
        case 'direccion':
          return simbolo === undefined || simbolo.startsWith('_ZTV')
            ? situar(Number(bruto), sitios, imagen.tamanos)
            : nombreDeSimbolo(simbolo);
        case 'referencia':
          return situar(Number(bruto) * 8, sitios, imagen.tamanos);
        case 'clase':
          return situar(Number(bruto) + baseDeClases, sitios, imagen.tamanos);
      }
    };
    return escribirLinea(linea, leer());
  });
  // Los objetos que van dentro de su lista no son un bloque aparte: ya se han comparado con ella.
  const delMonton = [...sitios].filter(
    ([nombre]) => nombre.startsWith('lista') || (nombre.startsWith('objeto') && imagen.tamanos.has(nombre)),
  );
  return [...distancias(delMonton).toSorted(), ...lineas];
}

const leerSitios = (pares: readonly (readonly string[])[]): ReadonlyMap<string, number> =>
  new Map(pares.map(([nombre = '', direccion = '']) => [nombre, Number(direccion)]));

const FAMILIA = { forma: 0, 'forma-y-nombrado': 1, 'nombrado-y-forma': 2 } as const;
const MODO: Readonly<Record<string, number>> = {
  tabla: 0,
  'funcion-en-el-objeto': 1,
  directa: 2,
  virtual: 0,
  final: 1,
  plantilla: 2,
  function: 3,
};

async function compilar(variante: Variante): Promise<string> {
  const nombre = nombreDeVariante(variante);
  const { modo, familia, operaciones } = variante;
  const marcas = [
    `-DFAMILIA=${FAMILIA[familia]}`,
    `-DOPERACIONES=${operaciones}`,
    `-DMODO=${MODO[modo.llamada] ?? 0}`,
  ];
  if (modo.lenguaje === 'rust') {
    writeFileSync(join(carpeta, `${nombre}.rs`), programaDeRust(fuente('figuras.rs'), variante));
    await correr(
      'rustc',
      '--edition=2024',
      '-Ccodegen-units=1',
      '-Cdebuginfo=0',
      `${nombre}.rs`,
      '-o',
      nombre,
    );
  } else if (modo.lenguaje === 'c') {
    await correr('gcc', '-std=c23', '-O0', '-w', ...marcas, 'figuras.c', '-o', nombre);
  } else {
    await correr(
      'g++',
      '-std=c++23',
      '-O0',
      '-w',
      '-rdynamic',
      ...marcas,
      'figuras.cpp',
      '-o',
      nombre,
      '-ldl',
    );
  }
  return `./${nombre}`;
}

async function medirConPrograma(
  variante: Variante,
  casos: readonly Caso[],
): Promise<readonly (readonly string[])[]> {
  const programa = await compilar(variante);
  const respuestas: (readonly string[])[] = [];
  for (const caso of casos) {
    const imagen = imagenDe(caso);
    const salida = await preguntar(programa, [], escribirCaso(caso, imagen));
    const [sitios = '', valores = ''] = salida.split(/^-\n/mu);
    const pares = sitios
      .trim()
      .split('\n')
      .map((linea) => linea.split(' '));
    respuestas.push(leerRespuesta(imagen, leerSitios(pares), valores.trim().split('\n'), 0));
  }
  return respuestas;
}

async function medirJava(
  variantes: readonly Variante[],
  casos: readonly Caso[],
): Promise<readonly (readonly string[])[]> {
  const exportar = ['hotspot', 'runtime', 'meta'].map(
    (parte) => `--add-exports=jdk.internal.vm.ci/jdk.vm.ci.${parte}=ALL-UNNAMED`,
  );
  const jvmci = ['--add-modules=jdk.internal.vm.ci', ...exportar];
  writeFileSync(join(carpeta, 'Figuras.java'), programaDeJava(variantes));
  await correr('javac', '-nowarn', '-XDignore.symbol.file', ...jvmci, '-d', 'clases', 'Figuras.java');
  const imagenes = casos.map(imagenDe);
  const entrada = casos.map((caso, indice) => {
    const imagen = imagenes[indice];
    return imagen === undefined ? '' : `${nombreDeVariante(caso)} ${escribirCaso(caso, imagen)}\n`;
  });
  const salida = await preguntar(
    'java',
    [
      MONTON_DE_JAVA,
      '-XX:+UnlockExperimentalVMOptions',
      '-XX:+EnableJVMCI',
      ...jvmci,
      '--add-opens=jdk.internal.vm.ci/jdk.vm.ci.hotspot=ALL-UNNAMED',
      '-cp',
      'clases',
      'Figuras',
    ],
    entrada.join(''),
  );
  const [base = '0', ...lineas] = salida.trim().split('\n');
  return imagenes.map((imagen, indice) => {
    const [sitios = '', valores = ''] = (lineas[indice] ?? '').split('|');
    const partes = sitios.split(' ');
    const pares = partes.flatMap((nombre, posicion) =>
      posicion % 2 === 0 ? [[nombre, partes[posicion + 1] ?? '0']] : [],
    );
    return leerRespuesta(imagen, leerSitios(pares), valores.split(' '), Number(base));
  });
}

for (const archivo of ['figuras.c', 'figuras.cpp']) writeFileSync(join(carpeta, archivo), fuente(archivo));

interface Medida {
  readonly caso: Caso;
  readonly lineas: readonly string[];
}

const numeradas = VARIANTES.map((variante, indice) => ({ variante, casos: casosDe(variante, indice) }));
const conPrograma = numeradas.filter(({ variante }) => variante.modo.lenguaje !== 'java');
const medidas: Medida[] = [];
const cola = conPrograma.values();
await Promise.all(
  Array.from({ length: A_LA_VEZ }, async () => {
    for (const { variante, casos } of cola) {
      const respuestas = await medirConPrograma(variante, casos);
      casos.forEach((caso, indice) => medidas.push({ caso, lineas: respuestas[indice] ?? [] }));
    }
  }),
);
const deJava = numeradas.filter(({ variante }) => variante.modo.lenguaje === 'java');
const casosDeJava = deJava.flatMap(({ casos }) => casos);
const respuestasDeJava = await medirJava(
  deJava.map(({ variante }) => variante),
  casosDeJava,
);
casosDeJava.forEach((caso, indice) => medidas.push({ caso, lineas: respuestasDeJava[indice] ?? [] }));

const HERRAMIENTA = { c: version('gcc'), cpp: version('g++'), java: version('java'), rust: version('rustc') };
const clave = ({ lenguaje, llamada }: Caso['modo']): string => `${lenguaje}/${llamada}`;
const resumen = MODOS.map((modo) => {
  const suyas = medidas.filter(({ caso }) => clave(caso.modo) === clave(modo));
  const distintas = suyas.filter(({ caso, lineas }) => huellaDe(caso, lineas) !== huellaDe(caso));
  const palabras = suyas.reduce((suma, { lineas }) => suma + lineas.length, 0);
  process.stdout.write(
    `${clave(modo)}: ${suyas.length} listas, ${palabras} palabras, ${distintas.length} distintas (${HERRAMIENTA[modo.lenguaje]})\n`,
  );
  const [mala] = distintas;
  if (mala !== undefined) {
    const { lineas, sitios } = imagenDe(mala.caso);
    const esperadas = [...sitios.toSorted(), ...lineas.map((linea) => escribirLinea(linea, linea.valor))];
    esperadas.forEach((esperada, posicion) => {
      const medida = mala.lineas[posicion];
      if (medida !== esperada) process.stdout.write(`  modelo ${esperada}   medido ${medida ?? 'nada'}\n`);
    });
  }
  return {
    modo,
    herramienta: HERRAMIENTA[modo.lenguaje],
    listas: suyas.length,
    palabras,
    diferencias: distintas.length,
  };
});
writeFileSync(join(carpeta, 'sin-ajuste.cpp'), fuente('sin-ajuste.cpp'));
await correr('g++', '-std=c++23', '-O2', '-w', 'sin-ajuste.cpp', '-o', 'sin-ajuste');
const [conAjuste, sinAjuste, conReinterpretCast] = (await correr('./sin-ajuste')).stdout.trim().split(' ');
process.stdout.write(
  `sin ajuste: ${conAjuste ?? ''} pasa a ${sinAjuste ?? ''}; con reinterpret_cast se llama a ${conReinterpretCast ?? ''}\n`,
);
rmSync(carpeta, { recursive: true });
writeFileSync(
  new URL('medidas.json', import.meta.url),
  JSON.stringify({
    semilla: SEMILLA,
    resumen,
    ajuste: { con: Number(conAjuste), sin: Number(sinAjuste), conReinterpretCast },
    huellas: medidas.map(({ caso, lineas }) => huellaDe(caso, lineas)).toSorted(),
  }),
);
