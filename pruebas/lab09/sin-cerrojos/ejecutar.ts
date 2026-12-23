/**
 * Compila `estructuras.cpp` con GCC y lo ejecuta en esta máquina, solo y con los comprobadores de memoria y de
 * carreras:
 *
 *   node pruebas/lab09/sin-cerrojos/ejecutar.ts [--operaciones 4000000] [--hilos 4]
 *
 * Con cada manera de esperar no se pierde ni se repite nada, y ni AddressSanitizer ni ThreadSanitizer avisan. Al
 * final se borra todo, así que AddressSanitizer avisaría también de un nodo que se hubiera quedado sin dueño.
 * Liberando en el acto, AddressSanitizer tiene que avisar. La historia de `todo-parece-igual` se repite con la
 * memoria que da `malloc`, sin nada preparado. Y el código que enseña la mesa, línea a línea, se compila y se
 * ejecuta también (`generar.ts`).
 *
 * Deja el resumen en `resultados/ejecuciones.json`.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { z } from 'zod';
import { COMBINACIONES, generar } from './generar.ts';

const { values } = parseArgs({
  options: {
    operaciones: { type: 'string', default: '4000000' },
    hilos: { type: 'string', default: '4' },
    intentos: { type: 'string', default: '20' },
  },
});
const { operaciones, hilos } = values;
/** Con los comprobadores va entre diez y cien veces más despacio. */
const CON_COMPROBADOR = String(Math.ceil(Number(operaciones) / 20));

const numeros = z.record(z.string(), z.number());
const VUELTAS_DE_LO_QUE_ENSENA = '20000';
const resultadoDeLaMesa = z.object({ bienDeUnaEnUna: z.boolean(), mal: z.number() });
const historia = z.object({
  mismaDireccion: z.boolean(),
  elCasAcierta: z.boolean(),
  laCabezaQuedaEnUnoLiberado: z.boolean(),
});

/** Los programas compilados. Git no la mira, y cada vez se escribe encima. */
const carpeta = fileURLToPath(new URL('../../../.cache/lab09-sin-cerrojos', import.meta.url));
mkdirSync(carpeta, { recursive: true });

const fuente = fileURLToPath(new URL('estructuras.cpp', import.meta.url));
const compilar = (nombre: string, ...opciones: readonly string[]): string => {
  const binario = join(carpeta, nombre);
  execFileSync('g++', ['-std=c++20', '-Wall', '-Wextra', '-pthread', ...opciones, fuente, '-o', binario]);
  return binario;
};
const nativo = compilar('nativo', '-O2');
const conAsan = compilar('asan', '-O1', '-g', '-fsanitize=address');
const conTsan = compilar('tsan', '-O1', '-g', '-fsanitize=thread');

const lanzar = (binario: string, ...argumentos: readonly string[]) =>
  spawnSync(binario, argumentos, { encoding: 'utf8', timeout: 280_000, maxBuffer: 2 ** 26 });
const avisa = (binario: string, que: string, argumentos: readonly string[]): boolean => {
  const { stderr, status } = lanzar(binario, ...argumentos);
  // Liberando en el acto pueden avisar antes de otra cosa, como un nodo al que ya no llega nadie.
  if (status !== 0 && !stderr.includes('Sanitizer'))
    throw new Error(`${argumentos.join(' ')}: ${stderr.slice(0, 500)}`);
  return stderr.includes(que);
};

const estructuras = (['pila', 'cola', 'publicado'] as const).flatMap((estructura) =>
  (['contador', 'peligro', 'epocas', 'rcu'] as const)
    .filter((recuperacion) => estructura !== 'publicado' || recuperacion !== 'contador')
    .map((recuperacion) => {
      const { stdout, status, stderr } = lanzar(nativo, estructura, recuperacion, hilos, operaciones);
      if (status !== 0) throw new Error(`${estructura} ${recuperacion}: ${stderr}`);
      const breve = [estructura, recuperacion, hilos, CON_COMPROBADOR];
      const linea = {
        estructura,
        recuperacion,
        ...numeros.parse(JSON.parse(stdout)),
        avisaAddressSanitizer: avisa(conAsan, 'AddressSanitizer', breve),
        avisaThreadSanitizer: avisa(conTsan, 'ThreadSanitizer', breve),
      };
      process.stdout.write(`${JSON.stringify(linea)}\n`);
      return linea;
    }),
);

// Liberando en el acto, cuántas veces hay que probar hasta que AddressSanitizer ve leer memoria liberada.
const inmediata = (['pila', 'cola', 'publicado'] as const).map((estructura) => {
  let intentos = 0;
  let avisaAddressSanitizer = false;
  while (intentos < Number(values.intentos) && !avisaAddressSanitizer) {
    intentos += 1;
    avisaAddressSanitizer = avisa(conAsan, 'heap-use-after-free', [
      estructura,
      'inmediata',
      hilos,
      CON_COMPROBADOR,
    ]);
  }
  const linea = { estructura, avisaAddressSanitizer, intentos };
  process.stdout.write(`${JSON.stringify(linea)}\n`);
  return linea;
});

const { stdout: contada } = lanzar(nativo, 'historia');
const todoPareceIgual = historia.parse(JSON.parse(contada));
process.stdout.write(`${JSON.stringify(todoPareceIgual)}\n`);

const suyo = join(carpeta, 'mesa.cpp');
writeFileSync(suyo, generar());
const loQueEnsena = join(carpeta, 'mesa');
const opciones = ['-std=c++20', '-Wall', '-Wextra', '-Wno-unused-label', '-pthread', '-I', dirname(fuente)];
execFileSync('g++', [...opciones, '-O2', suyo, '-o', loQueEnsena, '-latomic']);
const codigoDeLaMesa = COMBINACIONES.map(({ estructura, recuperacion }) => {
  const { stdout } = lanzar(loQueEnsena, `${estructura}_${recuperacion}`, VUELTAS_DE_LO_QUE_ENSENA);
  const linea = { estructura, recuperacion, ...resultadoDeLaMesa.parse(JSON.parse(stdout)) };
  process.stdout.write(`${JSON.stringify(linea)}\n`);
  return linea;
});

const [compilador] = execFileSync('g++', ['--version'], { encoding: 'utf8' }).split('\n');
const [biblioteca] = execFileSync('ldd', ['--version'], { encoding: 'utf8' }).split('\n');
writeFileSync(
  new URL('resultados/ejecuciones.json', import.meta.url),
  `${JSON.stringify(
    {
      compilador,
      biblioteca,
      procesador: cpus()[0]?.model.trim(),
      hilos: Number(hilos),
      operacionesPedidas: Number(operaciones),
      operacionesConComprobador: Number(CON_COMPROBADOR),
      estructuras,
      inmediata,
      todoPareceIgual,
      codigoDeLaMesa,
    },
    null,
    2,
  )}\n`,
);
