/**
 * Le pregunta a Linux lo mismo que al laboratorio y guarda sus respuestas en `resultados.json`. La prueba
 * `contraste.prueba.ts` las compara con el motor sin necesitar compilador, ni epoll, ni io_uring.
 *
 *   node pruebas/lab11/sucesos/generar.ts
 *   pnpm exec prettier --write pruebas/lab11/sucesos/resultados.json
 *
 * Hace falta un Linux con gcc y con io_uring permitido. Aquí no se guarda ningún tiempo: `programas/costes.c`
 * los mide aparte, porque dependen de la máquina y de cómo tenga el reloj ese día.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { release, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ESCENAS } from '#dominio/laboratorios/lab11/sucesos/escenas.ts';
import { escribirCaso, inventarCaso, responder } from './avisos.ts';
import type { Montaje, Resultado } from './montajes.ts';
import {
  MONTAJES_DE_LAS_ESCENAS,
  enElLaboratorio,
  inventarMontaje,
  leerResultado,
  paraElPrograma,
} from './montajes.ts';

const CARPETA = dirname(fileURLToPath(import.meta.url));

const CASOS = 3000;
/** De los casos que se comprueban, los que se guardan con la respuesta de Linux. */
const CASOS_GUARDADOS = 150;
const ORDENES = 60;

/** Como mucho. Con cinco iguales ya hay mayoría y no hace falta seguir. */
const REPETICIONES = 9;
const MONTAJES_AL_AZAR = 40;
/**
 * Cuántas veces más despacio que en el laboratorio. Entre dos tandas pasan 20 ms: con 4 ms, en una máquina
 * ocupada, lo que tarda en llegarle el turno al servidor cambió el orden en una de sesenta historias.
 */
const ESCALA = 200;

function compilar(taller: string, programa: string): string {
  const salida = join(taller, programa);
  execFileSync('gcc', [
    ...['-O2', '-Wall', '-Wextra', '-Werror', '-pthread', '-o', salida],
    join(CARPETA, 'programas', `${programa}.c`),
  ]);
  return salida;
}

/** Lo que contesta Linux a cada caso, con las conexiones hechas de una de las dos maneras. */
function preguntarPorAvisos(programa: string, por: 'unix' | 'tcp'): readonly string[] {
  const casos = Array.from({ length: CASOS }, (_, i) => escribirCaso(inventarCaso(i + 1, ORDENES)));
  const salida = execFileSync(programa, [por], {
    input: `${casos.join('\n')}\n`,
    encoding: 'utf8',
    maxBuffer: 2 ** 28,
  });
  return salida.trimEnd().split('\n');
}

/** Lo que hace el servidor de verdad la mayoría de las veces. Deja de repetir en cuanto eso está claro. */
function preguntarAlServidor(
  programa: string,
  montaje: Montaje,
): { readonly linux: Resultado; readonly veces: number; readonly probadas: number } {
  const { argumentos, entrada } = paraElPrograma(montaje, ESCALA);
  const vistos = new Map<string, { readonly linux: Resultado; readonly veces: number }>();
  const elMasVisto = (): { readonly linux: Resultado; readonly veces: number } | undefined =>
    [...vistos.values()].toSorted((una, otra) => otra.veces - una.veces)[0];
  for (let probadas = 1; ; probadas += 1) {
    const linea = execFileSync(programa, argumentos, { input: entrada, encoding: 'utf8' });
    const linux = leerResultado(linea, montaje.configuracion.modo);
    const clave = JSON.stringify(linux);
    vistos.set(clave, { linux, veces: (vistos.get(clave)?.veces ?? 0) + 1 });
    const mejor = elMasVisto() ?? { linux, veces: 0 };
    if (mejor.veces * 2 > REPETICIONES || probadas === REPETICIONES) return { ...mejor, probadas };
  }
}

const taller = mkdtempSync(join(tmpdir(), 'estratos-sucesos-'));
try {
  const avisos = compilar(taller, 'avisos');
  const servidor = compilar(taller, 'servidor');

  const porUnix = preguntarPorAvisos(avisos, 'unix');
  const porTcp = preguntarPorAvisos(avisos, 'tcp');
  const distintos = (respuestas: readonly string[]): number =>
    respuestas.filter((una, i) => una !== responder(inventarCaso(i + 1, ORDENES))).length;
  process.stdout.write(
    `Avisos: ${String(CASOS)} casos; distintos por socketpair, ${String(distintos(porUnix))}; por TCP, ${String(distintos(porTcp))}\n`,
  );

  const montajes = [
    ...MONTAJES_DE_LAS_ESCENAS,
    ...Array.from({ length: MONTAJES_AL_AZAR }, (_, i) => inventarMontaje(i + 1)),
  ].map((montaje) => {
    const { linux, veces, probadas } = preguntarAlServidor(servidor, montaje);
    const laboratorio = enElLaboratorio(montaje);
    const igual = JSON.stringify(linux) === JSON.stringify(laboratorio);
    const detalle = `  Linux ${JSON.stringify(linux)}\n  laboratorio ${JSON.stringify(laboratorio)}\n`;
    process.stdout.write(
      `${igual ? 'igual   ' : 'DISTINTO'} ${String(veces)}/${String(probadas)} ${montaje.nombre}\n${igual ? '' : detalle}`,
    );
    return { nombre: montaje.nombre, veces, probadas, linux };
  });

  const pila = /pila (?<bytes>\d+)/u.exec(
    execFileSync(
      servidor,
      paraElPrograma({ nombre: '', configuracion: ESCENAS[0].configuracion }, 1).argumentos,
      {
        input: '',
        encoding: 'utf8',
      },
    ),
  )?.groups?.['bytes'];

  const resultado = {
    sistema: `Linux ${release()}`,
    avisos: {
      casos: CASOS,
      ordenesPorCaso: ORDENES,
      distintosPorSocketpair: distintos(porUnix),
      distintosPorTcp: distintos(porTcp),
      respuestas: porUnix.slice(0, CASOS_GUARDADOS),
    },
    archivos: execFileSync(avisos, ['archivo', fileURLToPath(import.meta.url)], { encoding: 'utf8' })
      .trimEnd()
      .split('\n'),
    servidor: { repeticiones: REPETICIONES, escala: ESCALA, montajes },
    pilaEnBytes: Number(pila),
  };
  writeFileSync(join(CARPETA, 'resultados.json'), `${JSON.stringify(resultado, null, 2)}\n`);
} finally {
  rmSync(taller, { recursive: true, force: true });
}
