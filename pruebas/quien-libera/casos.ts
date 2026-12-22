/**
 * Las escenas de `ins-quien-libera` con todas las colocaciones posibles de `free`, escritas dos veces: como
 * configuración del instrumento y como programa de C.
 *
 * Son pocas, así que se prueban todas. El programa de C lleva cada `free` detrás de un `if` que mira un bit
 * de su argumento, y así se compila una vez y se ejecuta con cada colocación.
 *
 * LeakSanitizer no da por perdido un trozo si todavía encuentra su dirección en la pila, y la de una función que
 * ya ha terminado puede seguir ahí. Por eso el programa se ejecuta unos kilobytes más abajo y, cuando acaba, otra
 * función escribe ceros en toda esa zona. Así lo que se compara es lo que se ha quedado sin liberar.
 */
import { escenarios } from '#dominio/instrumentos/ins-quien-libera/escenas.ts';
import { aplicar, empezar, huecosDe } from '#dominio/instrumentos/ins-quien-libera/maquina.ts';
import type { Configuracion, Estado, Linea, Puesto } from '#dominio/instrumentos/ins-quien-libera/maquina.ts';
import { enC } from '#dominio/instrumentos/ins-quien-libera/textos.ts';

export interface Programa {
  readonly escena: string;
  readonly falla: boolean;
  readonly configuracion: Configuracion;
  /** Todos los sitios donde cabe un `free`. El número de una colocación tiene un bit por cada uno. */
  readonly lugares: readonly Puesto[];
}

export const programas: readonly Programa[] = escenarios.flatMap(({ id, configuracion }) => {
  const lugares = [...huecosDe(configuracion.lineas)].flatMap(([hueco, variables]) =>
    variables.map((variable) => ({ hueco, variable })),
  );
  const caminos = configuracion.lineas.some(({ hace }) => hace === 'si-falla') ? [false, true] : [false];
  return caminos.map((falla) => ({ escena: id, falla, configuracion, lugares }));
});

export const cuantasColocaciones = ({ lugares }: Programa): number => 2 ** lugares.length;

const correr = (estado: Estado): Estado =>
  estado.fin === null ? correr(aplicar(estado, { tipo: 'seguir' }).estado) : estado;

/** Lo que dice el instrumento, en una palabra: `limpio`, `doble`, `uso` o `pierde a b`. */
export function segunElMotor({ configuracion, falla, lugares }: Programa, colocacion: number): string {
  const puestos = lugares.filter((_, bit) => Math.floor(colocacion / 2 ** bit) % 2 === 1);
  const { fin } = correr(empezar({ ...configuracion, falla, puestos }));
  switch (fin?.como) {
    case 'fuga':
      return `pierde ${fin.trozos.join(' ')}`;
    case 'doble-liberacion':
      return 'doble';
    case 'uso-tras-liberar':
      return 'uso';
    case 'limpio':
    case undefined:
      return 'limpio';
  }
}

/** Cada trozo mide distinto, para reconocerlo en el informe de fugas: el primero 10 bytes, el segundo 20… */
export const trozosPorTamano = ({ lineas }: Configuracion): ReadonlyMap<number, string> =>
  new Map(
    lineas
      .flatMap((linea) => (linea.hace === 'crear' ? [linea.en] : []))
      .map((nombre, lugar) => [10 * (lugar + 1), nombre]),
  );

export function enUnProgramaDeC({ configuracion, lugares }: Programa): string {
  const tamanos = new Map([...trozosPorTamano(configuracion)].map(([bytes, nombre]) => [nombre, bytes]));
  const escribir = (linea: Linea): readonly string[] => {
    switch (linea.hace) {
      case 'hueco':
        return lugares.flatMap(({ hueco, variable }, bit) =>
          hueco === linea.id ? [`if (puestos >> ${bit} & 1) free(${variable});`] : [],
        );
      case 'si-falla':
        return ['if (falla) {', ...linea.dentro.flatMap(escribir), '}'];
      case 'crear':
        return [`char *${linea.en} = crear(${tamanos.get(linea.en) ?? 0});`];
      case 'copiar':
      case 'mirar':
      case 'guardar':
      case 'salir':
        return [enC(linea)];
    }
  };
  return `#include <stdlib.h>
#include <string.h>

static char *crear(size_t n) {
    char *nuevo = malloc(n);
    if (nuevo == nullptr) abort();
    return memset(nuevo, 'x', n);
}
static volatile char visto;
static void mirar(const char *trozo) { visto = trozo[0]; }
static void guardar(char *trozo) {
    visto = trozo[0];
    free(trozo);
}

static int programa(unsigned long puestos, [[maybe_unused]] bool falla) {
    ${[...configuracion.lineas.flatMap(escribir), 'return 0;'].join('\n    ')}
}
static int mas_abajo(unsigned long puestos, bool falla) {
    volatile char sitio[4096];
    sitio[0] = 0;
    return programa(puestos, falla) + sitio[0];
}
static void borrar_la_pila(void) {
    volatile char restos[65536];
    for (size_t i = 0; i < sizeof restos; i++) restos[i] = 0;
}

int main(int, char **argumentos) {
    int estado = mas_abajo(strtoul(argumentos[1], nullptr, 10), argumentos[2][0] == '1');
    borrar_la_pila();
    return estado;
}
`;
}
