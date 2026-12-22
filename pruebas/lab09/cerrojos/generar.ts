/**
 * Convierte un algoritmo de la mesa en un programa de C++ que se puede compilar. Cada línea es, letra por
 * letra, la que lee el lector con su orden de memoria. Se añaden las etiquetas de los saltos, lo que se
 * comprueba dentro y un `yield` en los bucles, para que la prueba acabe aunque la máquina esté llena.
 */
import {
  cerrojosDe,
  escribirLinea,
  esDeUnoEnUno,
  registrosDe,
  type Algoritmo,
  type Guarda,
  type Linea,
} from '#dominio/laboratorios/lab09/cerrojos/programa.ts';

const CABECERA = `#include <atomic>
#include <chrono>
#include <condition_variable>
#include <cstdio>
#include <cstdlib>
#include <linux/futex.h>
#include <mutex>
#include <sys/syscall.h>
#include <thread>
#include <unistd.h>
#include <vector>
using namespace std;

// Una variable compartida, sola en su línea de caché.
struct alignas(64) Var {
  atomic<int> v{0};
  int load(memory_order o) { return v.load(o); }
  void store(int x, memory_order o) { v.store(x, o); }
  int exchange(int x, memory_order o) { return v.exchange(x, o); }
  int fetch_add(int x, memory_order o) { return v.fetch_add(x, o); }
  int fetch_sub(int x, memory_order o) { return v.fetch_sub(x, o); }
  void notify_one() { syscall(SYS_futex, &v, FUTEX_WAKE_PRIVATE, 1, nullptr, nullptr, 0); }
};
static int cas(Var& a, int esperado, int nuevo, memory_order o) {
  a.v.compare_exchange_strong(esperado, nuevo, o);
  return esperado;
}
static void futex_wait(Var& a, int esperado) {
  syscall(SYS_futex, &a.v, FUTEX_WAIT_PRIVATE, esperado, nullptr, nullptr, 0);
}

static long VUELTAS;
static atomic<long> choques{0}, entradas{0};
static atomic<bool> fin{false};
static Var ocupante;
static long cuenta;  // normal a propósito: si entran dos, se pierden sumas

static void seccion(int yo) {
  ocupante.store(yo, memory_order_relaxed);
  long antes = cuenta;
  for (int i = 0; i < 8; ++i)
    if (ocupante.load(memory_order_relaxed) != yo) { choques.fetch_add(1, memory_order_relaxed); break; }
  cuenta = antes + 1;
}
`;

const escribirSalto = (guardas: readonly Guarda[]): string =>
  guardas.map(({ registro, es, a }) => `${registro} ${es} ${a}`).join(' && ');

/** `quiere[2]` obliga a declarar `quiere` con sitio para el 2. */
function declararVariables({ inicio, hilos }: Algoritmo): readonly string[] {
  const listas = new Map<string, number>();
  for (const nombre of Object.keys(inicio)) {
    const [, lista = nombre, indice] = /^([a-z]+)(?:\[(\d+)\])?$/u.exec(nombre) ?? [];
    listas.set(lista, Math.max(listas.get(lista) ?? 0, indice === undefined ? 0 : Number(indice) + 1));
  }
  const avisos = hilos
    .flat()
    .flatMap((linea) => (linea.tipo === 'dormir' && linea.suelta !== undefined ? [linea.en] : []));
  return [
    ...[...listas].map(([lista, largo]) => `static Var ${lista}${largo === 0 ? '' : `[${largo}]`};`),
    ...[...new Set(avisos)].map((aviso) => `static condition_variable_any ${aviso};`),
  ];
}

function escribirPaso(linea: Linea, numero: number, yo: number, deUnoEnUno: boolean): string {
  // Al volver de `cv.wait(m)`, la biblioteca ya ha cogido otra vez el cerrojo.
  const cuerpo =
    linea.tipo === 'tomar' && linea.alDespertar === true
      ? ';'
      : linea.tipo === 'dentro'
        ? `${deUnoEnUno ? `seccion(${yo}); ` : ''}entradas.fetch_add(1, memory_order_relaxed);`
        : escribirLinea(linea, true).replace(/\{\}$/u, '{ this_thread::yield(); }');
  const salto =
    linea.vuelve === undefined ? '' : ` if (${escribirSalto(linea.vuelve.si)}) goto L${linea.vuelve.a};`;
  return `  L${numero}: ${cuerpo}${salto}`;
}

/**
 * El programa entero. Con `aLaPar`, los hilos se esperan en cada vuelta y las variables vuelven a su valor
 * inicial; sin ello, cada hilo da sus vueltas a su aire.
 */
export function generar(algoritmo: Algoritmo, aLaPar: boolean): string {
  const { hilos, inicio } = algoritmo;
  const deUnoEnUno = esDeUnoEnUno(algoritmo);
  const cerrojos = cerrojosDe(algoritmo);
  const poner = Object.entries(inicio).map(
    ([lugar, valor]) => `${lugar}.store(${valor}, memory_order_relaxed);`,
  );
  const cuerpos = hilos.map((lineas, orden) => {
    const registros = registrosDe(lineas);
    return `static void hilo${orden + 1}() {
  int ${['nada = 0', ...registros.map((registro) => `${registro} = 0`)].join(', ')}; (void)nada;
${registros.map((registro) => `  ${registro} = 0;`).join('')}
${lineas.map((linea, numero) => escribirPaso(linea, numero + 1, orden + 1, deUnoEnUno)).join('\n')}
  ;
}`;
  });
  return `${CABECERA}
${declararVariables(algoritmo).join('\n')}
${cerrojos.length === 0 ? '' : `static mutex ${cerrojos.join(', ')};`}
${cuerpos.join('\n')}

static atomic<int> listos{0};
static atomic<long> vuelta{0};
static void encontrarse(long cual, long yo) {
  if (listos.fetch_add(1) + 1 == ${hilos.length}) {
    ${poner.join(' ')}
    listos.store(0);
    vuelta.store(cual + 1);
  } else {
    // Cede el procesador solo si la espera se alarga: quien lo cede tarde en volver sale tarde.
    for (int i = 0; vuelta.load() <= cual; ++i)
      if (i > 2000) this_thread::yield();
  }
  // Un retraso corto, distinto en cada vuelta y para cada hilo, recorre todos los desfases.
  for (long i = (cual * (2 * yo + 1)) % 61; i > 0; --i) asm volatile("");
}

template <void (*cuerpo)(), long yo> static void repetir() {
  for (long i = 0; i < VUELTAS; ++i) {
    ${aLaPar ? 'encontrarse(i, yo);' : ''}
    cuerpo();
    if (${aLaPar ? 'true' : 'false'}) entradas.fetch_add(1, memory_order_relaxed);
  }
}

int main(int, char** argumentos) {
  VUELTAS = atol(argumentos[1]);
  ${poner.join(' ')}
  vector<thread> todos;
${hilos.map((_, orden) => `  todos.emplace_back(repetir<hilo${orden + 1}, ${orden + 1}>);`).join('\n')}
  // Si en cinco segundos no avanza nadie, se han quedado esperando para siempre.
  thread guardia([] {
    long antes = -1;
    int quietas = 0;
    while (!fin.load()) {
      this_thread::sleep_for(chrono::milliseconds(50));
      long ahora = entradas.load();
      quietas = ahora == antes ? quietas + 1 : 0;
      antes = ahora;
      if (quietas < 100) continue;
      printf("{\\"atasco\\":true,\\"entradas\\":%ld,\\"choques\\":%ld,\\"perdidas\\":0}\\n", ahora, choques.load());
      fflush(stdout);
      _Exit(0);
    }
  });
  for (auto& uno : todos) uno.join();
  fin.store(true);
  guardia.join();
  long seccionados = ${deUnoEnUno ? `VUELTAS * ${hilos.length}` : 'cuenta'};
  printf("{\\"atasco\\":false,\\"entradas\\":%ld,\\"choques\\":%ld,\\"perdidas\\":%ld}\\n", entradas.load(), choques.load(), seccionados - cuenta);
}
`;
}
