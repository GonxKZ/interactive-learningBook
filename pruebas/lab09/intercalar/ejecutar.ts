/**
 * Compila programas de la mesa con GCC y los ejecuta en esta máquina:
 *
 *   nice -n 10 node pruebas/lab09/intercalar/ejecutar.ts --vueltas 20000 --programas 60
 *
 * - Sin carreras según el motor: cada final observado tiene que estar entre los que permite C++, y también
 *   entre los que permite x86-TSO.
 * - Con ThreadSanitizer: si el motor dice que no hay carrera, no puede avisar de ninguna. Si dice que la
 *   hay, se cuenta cuántas veces la encuentra. ThreadSanitizer no entiende `atomic_thread_fence`, así que
 *   los programas con vallas se quedan fuera de esta parte.
 *
 * El C++ que se compila es, línea a línea, el que la mesa enseña al lector. Cada vuelta usa variables
 * nuevas y los hilos se juntan cada 64 vueltas, para que vayan a la par, como en litmus7. Cada programa se
 * repite hasta que han salido todos los finales de x86-TSO, con un tope de intentos. El resumen queda en
 * `resultados/ejecuciones.json`.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { CARRERA } from '#dominio/laboratorios/lab09/intercalar/ejecucion.ts';
import { compararFinales, explorar } from '#dominio/laboratorios/lab09/intercalar/exploracion.ts';
import { codigo, registrosDe, type Programa } from '#dominio/laboratorios/lab09/intercalar/programa.ts';
import { programasAlAzar } from './al-azar.ts';
import { PUBLICADOS } from './publicados.ts';

interface Caso {
  readonly nombre: string;
  readonly programa: Programa;
  readonly carrera: boolean;
}

const PRINCIPIO = `#include <atomic>
#include <cstdio>
#include <cstdlib>
#include <map>
#include <mutex>
#include <sched.h>
#include <string>
#include <thread>
#include <vector>
using namespace std;
struct Registro {
  int v = 0; bool hay = false;
  Registro& operator=(int n) { v = n; hay = true; return *this; }
  operator int() const { return v; }
};
struct Salida {
  atomic<int> llegados{0}; int hilos; explicit Salida(int n) : hilos(n) {}
  void esperar(int vuelta) {
    llegados.fetch_add(1);
    for (int giros = 0; llegados.load() < hilos * (vuelta + 1); ++giros) if (giros > 300) { sched_yield(); giros = 0; }
  }
};
static void anotar(string& s, const char* nombre, const Registro& r) {
  if (r.hay) { if (!s.empty()) s += ", "; s += string(nombre) + " = " + to_string(r.v); }
}
`;

/** Una función que ejecuta el programa `vueltas` veces y escribe cada final con las veces que ha salido. */
function funcionDe(programa: Programa, numero: number): string {
  const registros = registrosDe(programa.hilos.flat());
  const campos = programa.variables.map(({ nombre, atomica, inicial = 0 }) =>
    atomica ? `alignas(64) atomic<int> ${nombre}{${inicial}};` : `alignas(64) int ${nombre} = ${inicial};`,
  );
  const observados = programa.observar ?? registros;
  const hilos = programa.hilos.map((lineas) => {
    const suyos = registrosDe(lineas);
    return `    hilos.emplace_back([&] {
      for (int i = 0; i < vueltas; ++i) {
        ${programa.variables.map(({ nombre }) => `auto& ${nombre} = v[i].${nombre}; (void)${nombre};`).join(' ')}
        ${suyos.map((registro) => `Registro ${registro};`).join(' ')}
        if (i % 64 == 0) salida.esperar(i / 64);
        ${lineas.map((linea) => codigo(programa, linea)).join('\n        ')}
        ${suyos.map((registro) => `r[i].${registro} = ${registro};`).join(' ')}
      } });`;
  });
  const anotaciones = observados.map((nombre) =>
    registros.includes(nombre)
      ? `anotar(s, "${nombre}", r[i].${nombre});`
      : `{ Registro f; f = v[i].${nombre}; anotar(s, "${nombre}", f); }`,
  );
  return `static void programa_${numero}(int vueltas) {
  struct Variables { ${campos.join(' ')} };
  struct Registros { ${registros.map((registro) => `Registro ${registro};`).join(' ')} };
  vector<Variables> v(vueltas); vector<Registros> r(vueltas); Salida salida(${programa.hilos.length});
  { vector<jthread> hilos;
${hilos.join('\n')}
  }
  map<string, long> finales;
  for (int i = 0; i < vueltas; ++i) { string s; ${anotaciones.join(' ')} ++finales[s.empty() ? "terminan" : s]; }
  for (auto& [s, n] : finales) printf("%ld\\t%s\\n", n, s.c_str());
}
`;
}

function compilar(casos: readonly Caso[], destino: string, opciones: readonly string[]): void {
  const funciones = casos.map(({ programa }, i) => funcionDe(programa, i));
  const tabla = casos.map((_, i) => `programa_${i}`).join(', ');
  const fuente = `${PRINCIPIO}${funciones.join('\n')}
int main(int, char** a) { void (*todos[])(int) = {${tabla}}; todos[atoi(a[1])](atoi(a[2])); }
`;
  execFileSync('g++', ['-std=c++20', '-pthread', ...opciones, '-x', 'c++', '-', '-o', destino], {
    input: fuente,
  });
}

/** Lo observado en una prueba: cada final con las veces que ha salido. */
type Observado = ReadonlyMap<string, number>;

function ejecutar(binario: string, numero: number, vueltas: number): Observado {
  const { stdout } = spawnSync(binario, [String(numero), String(vueltas)], { encoding: 'utf8' });
  return new Map(
    stdout
      .trim()
      .split('\n')
      .map((linea): [string, number] => {
        const [veces = '0', final = ''] = linea.split('\t');
        return [final, Number(veces)];
      }),
  );
}

/** Repite hasta que hayan salido todos los finales que se esperan, o hasta que se acaben los intentos. */
function insistir(binario: string, numero: number, esperados: readonly string[]): Observado {
  const juntos = new Map<string, number>();
  for (let intento = 0; intento < INTENTOS; intento += 1) {
    for (const [final, veces] of ejecutar(binario, numero, vueltas)) {
      juntos.set(final, (juntos.get(final) ?? 0) + veces);
    }
    if (esperados.every((final) => juntos.has(final))) break;
  }
  return juntos;
}

const { values } = parseArgs({
  options: {
    vueltas: { type: 'string', default: '20000' },
    programas: { type: 'string', default: '60' },
    semilla: { type: 'string', default: '15' },
  },
});
const VUELTAS_CON_TSAN = 2000;
const INTENTOS = 12;
const vueltas = Number(values.vueltas);
const semilla = Number(values.semilla);

const publicados = [...new Map(PUBLICADOS.map((uno) => [JSON.stringify(uno.programa), uno])).values()];
const casos: readonly Caso[] = [
  ...publicados.map(({ nombre, programa }) => ({ nombre, programa })),
  ...[...programasAlAzar(semilla, Number(values.programas))].map((programa, i) => ({
    nombre: `al azar ${i + 1}`,
    programa,
  })),
].map(({ nombre, programa }) => ({
  nombre,
  programa,
  carrera: explorar(programa, 'cpp')?.finales.includes(CARRERA) ?? false,
}));

const carpeta = mkdtempSync(join(tmpdir(), 'lab09-'));
try {
  const [nativo, conTsan] = [join(carpeta, 'nativo'), join(carpeta, 'tsan')];
  const limpios = casos.filter(({ carrera }) => !carrera);
  const sinVallas = casos.filter(
    ({ programa }) => !programa.hilos.flat().some(({ tipo }) => tipo === 'valla'),
  );
  compilar(limpios, nativo, ['-O2']);
  compilar(sinVallas, conTsan, ['-O1', '-g', '-fsanitize=thread']);

  const pruebas = limpios.map(({ nombre, programa }, i) => {
    const enX86 = explorar(programa, 'x86')?.finales ?? [];
    const observados = insistir(nativo, i, enX86);
    const fuera = (regla: 'cpp' | 'x86'): readonly string[] => {
      const permitidos = explorar(programa, regla)?.finales ?? [];
      return [...observados.keys()].filter((final) => !permitidos.includes(final));
    };
    return {
      nombre,
      permitidos: {
        cpp: explorar(programa, 'cpp')?.finales.length ?? 0,
        x86: enX86.length,
      },
      observados: Object.fromEntries([...observados].sort(([a], [b]) => compararFinales(a, b))),
      fueraDeCpp: fuera('cpp'),
      fueraDeX86: fuera('x86'),
    };
  });

  const avisa = sinVallas.map(({ carrera }, i) => {
    const { status } = spawnSync(conTsan, [String(i), String(VUELTAS_CON_TSAN)], {
      env: { ...process.env, TSAN_OPTIONS: 'halt_on_error=1 exitcode=66' },
      stdio: 'ignore',
    });
    return { carrera, aviso: status === 66 };
  });
  const cuantos = (carrera: boolean, aviso: boolean): number =>
    avisa.filter((uno) => uno.carrera === carrera && uno.aviso === aviso).length;

  const resumen = {
    compilador: execFileSync('g++', ['--version'], { encoding: 'utf8' }).split('\n')[0],
    procesador: cpus()[0]?.model.trim(),
    semilla,
    vueltasPorIntento: vueltas,
    intentosComoMucho: INTENTOS,
    programas: limpios.length,
    finalesObservados: pruebas.reduce((suma, { observados }) => suma + Object.keys(observados).length, 0),
    finalesPermitidosEnX86: pruebas.reduce((suma, { permitidos }) => suma + permitidos.x86, 0),
    fueraDeCpp: pruebas.flatMap(({ nombre, fueraDeCpp }) => fueraDeCpp.map((final) => `${nombre}: ${final}`)),
    fueraDeX86: pruebas.flatMap(({ nombre, fueraDeX86 }) => fueraDeX86.map((final) => `${nombre}: ${final}`)),
    threadSanitizer: {
      programas: avisa.length,
      vueltas: VUELTAS_CON_TSAN,
      sinCarreraYCalla: cuantos(false, false),
      sinCarreraYAvisa: cuantos(false, true),
      conCarreraYAvisa: cuantos(true, true),
      conCarreraYCalla: cuantos(true, false),
    },
    clasicas: pruebas
      .filter(({ nombre }) => !nombre.startsWith('al azar'))
      .map(({ nombre, observados }) => ({ nombre, observados })),
  };
  const texto = `${JSON.stringify(resumen, null, 2)}\n`;
  writeFileSync(new URL('resultados/ejecuciones.json', import.meta.url), texto);
  process.stdout.write(texto);
} finally {
  rmSync(carpeta, { recursive: true });
}
