// node compara.ts cuantos [otro-emisor.ts] [opciones de clang]
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { writeFileSync } from 'node:fs';
import { azarDe, programaAlAzar } from './azar.ts';
import { Fallo } from './fallo.ts';
import { cargar, cuenta, evaluar, llamar } from './interprete.ts';
import { leer } from './leer.ts';

const [cuantos = '1000', otro = 'emisor.ts', ...opciones] =
  process.argv.slice(2);
const { emite }: typeof import('./emisor.ts') = await import(`./${otro}`);

/** Lo que escribe el intérprete, con el fallo y el gasto al final. */
function conElArbol(fuente: string): string {
  const lineas: string[] = [];
  cuenta.escribe = (linea) => lineas.push(linea);
  const { declaraciones } = leer(fuente);
  const entorno = cargar(declaraciones, { RADIO: 1, LADO: 100 });
  cuenta.gastado = 0;
  const sitio = { linea: 1, columna: 1 };
  const nombre = { clase: 'nombre', nombre: 'principal', sitio } as const;
  try {
    llamar(evaluar(nombre, entorno), [], sitio);
  } catch (error) {
    if (!(error instanceof Fallo)) throw error;
    lineas.push(error.message);
  }
  return [...lineas, `gastado: ${cuenta.gastado}\n`].join('\n');
}

// region: con-llvm
/** Junta todos los programas en un módulo, lo compila y lo ejecuta. */
function conLLVM(fuentes: string[]): string[] {
  const modulos = fuentes.map((f, i) => emite(leer(f), `p${i}.`));
  const llamadas = fuentes.map(
    (_, i) =>
      `  call i32 @l_ejecuta(ptr @p${i}.l.carga, ptr @p${i}.f.principal)`,
  );
  const carpeta = mkdtempSync('lote-');
  writeFileSync(
    `${carpeta}/lote.ll`,
    [
      readFileSync('preludio.ll', 'utf8'),
      ...modulos,
      'define i32 @main() {',
      ...llamadas,
      '  ret i32 0\n}',
    ].join('\n'),
  );
  const orden = [`${carpeta}/lote.ll`, 'l_rt.c', '-lm', '-o'];
  execFileSync('clang', ['-w', ...opciones, ...orden, `${carpeta}/lote`]);
  const salida = execFileSync(`${carpeta}/lote`, {
    encoding: 'utf8',
    env: { CUENTA: '1' },
    maxBuffer: 2 ** 28,
  });
  rmSync(carpeta, { recursive: true });
  return salida.split(/(?<=^gastado: \d+\n)/m);
}
// endregion

const azar = azarDe(2026);
const programas = Array.from({ length: Number(cuantos) }, () =>
  programaAlAzar(azar),
);
const salidas = conLLVM(programas);
const distintos = programas.flatMap((fuente, i) => {
  const [arbol, llvm] = [conElArbol(fuente), salidas[i] ?? ''];
  return arbol === llvm ? [] : [{ fuente, arbol, llvm }];
});
console.log(`programas: ${cuantos}, distintos: ${distintos.length}`);
distintos.sort((a, b) => a.fuente.length - b.fuente.length);
const [corto] = distintos;
if (corto !== undefined) {
  console.log(`\nel más corto de los distintos:\n${corto.fuente}`);
  console.log(`árbol:\n${corto.arbol}\nLLVM:\n${corto.llvm}`);
}
