/**
 * Un programa de C++ hecho con las mismas líneas que enseña la mesa: cada operación de cada estructura, con cada
 * manera de liberar, tal como sale de `escribirOperacion`. Si la mesa enseña algo que no compila, o que pierde
 * un valor, se nota aquí. Lo que esas líneas dan por hecho está en `apoyo.hpp`.
 */
import { escribirOperacion } from '#dominio/laboratorios/lab09/sin-cerrojos/codigo.ts';
import type {
  Configuracion,
  Estructura,
  NombreDePaso,
  Operacion,
  Recuperacion,
} from '#dominio/laboratorios/lab09/sin-cerrojos/tipos.ts';

const ESPACIO: Readonly<Record<Recuperacion, string>> = {
  nunca: 'con_direcciones',
  inmediata: 'con_direcciones',
  contador: 'con_contador',
  peligro: 'con_peligro',
  epocas: 'con_epocas',
  rcu: 'con_rcu',
};

/** Un valor que se reconoce en el código, para cambiarlo por el que recibe la función. */
const VALOR = 4;

const volverA: readonly NombreDePaso[] = ['leer-cabeza', 'leer-final'];

function funcion(configuracion: Configuracion, operacion: Operacion): string {
  const recibe = 'valor' in operacion ? 'long valor' : '';
  const pasos = escribirOperacion(configuracion, operacion);
  const otra = pasos.findIndex(({ paso }) => volverA.includes(paso));
  const cuerpo = pasos.flatMap(({ paso, codigo }, orden) => [
    ...(orden === otra ? ['otra:'] : []),
    ...(paso === 'salir' ? ['fuera:'] : []),
    ...codigo.map((renglon) => `  ${renglon.replace(`nodo{${VALOR}}`, 'nodo{valor}')}`),
  ]);
  return [
    `long ${operacion.tipo}(${recibe}) {`,
    '  [[maybe_unused]] nodo* nuevo = nullptr;',
    '  [[maybe_unused]] puntero viejo{}, ultimo{}, sig{};',
    '  [[maybe_unused]] long v = vacia;',
    ...cuerpo,
    '  return v;',
    '}',
  ].join('\n');
}

export interface Combinacion {
  readonly estructura: Estructura;
  readonly recuperacion: Recuperacion;
}

const RECUPERACIONES: readonly Recuperacion[] = [
  'nunca',
  'inmediata',
  'contador',
  'peligro',
  'epocas',
  'rcu',
];

/** Todo lo que la mesa puede enseñar. El puntero publicado se cambia sin comparar, y el contador no pinta nada. */
export const COMBINACIONES: readonly Combinacion[] = (['pila', 'cola', 'publicado'] as const).flatMap(
  (estructura) =>
    RECUPERACIONES.filter((recuperacion) => estructura !== 'publicado' || recuperacion !== 'contador').map(
      (recuperacion) => ({ estructura, recuperacion }),
    ),
);

function clase({ estructura, recuperacion }: Combinacion): string {
  const configuracion: Configuracion = { estructura, recuperacion, hilos: [], inicial: [], turnos: [] };
  const operaciones: readonly Operacion[] =
    estructura === 'publicado'
      ? [{ tipo: 'publicar', valor: VALOR }, { tipo: 'leer' }]
      : [{ tipo: 'meter', valor: VALOR }, { tipo: 'sacar' }];
  const primero = recuperacion === 'contador' ? '{puntero{new nodo{0}, 0}}' : '{new nodo{0}}';
  const campos = {
    pila: 'std::atomic<puntero> cabeza{};',
    cola: `std::atomic<puntero> cabeza${primero}; std::atomic<puntero> final{cabeza.load()};`,
    publicado: `std::atomic<puntero> actual${primero};`,
  };
  return [
    `namespace ${estructura}_${recuperacion} {`,
    `using namespace ${ESPACIO[recuperacion]};`,
    'struct Estructura {',
    campos[estructura],
    ...operaciones.map((operacion) => funcion(configuracion, operacion)),
    '};',
    '}',
  ].join('\n');
}

function llamar({ estructura, recuperacion }: Combinacion): string {
  const suya = `${estructura}_${recuperacion}::Estructura`;
  // Liberando en el acto, con varios hilos se leería memoria liberada: eso es lo que cuenta la mesa.
  const aLaVez = recuperacion !== 'inmediata';
  const [seguidas, juntas] =
    estructura === 'publicado'
      ? ['true', `unoPublica<${suya}>(vueltas)`]
      : [`deUnoEnUno<${suya}>(${estructura === 'pila'})`, `todosALaVez<${suya}>(vueltas)`];
  return `if (que == "${estructura}_${recuperacion}") std::printf("{\\"bienDeUnaEnUna\\":%s,\\"mal\\":%ld}\\n", ${seguidas} ? "true" : "false", ${aLaVez ? juntas : '0L'});`;
}

export const generar = (): string =>
  [
    '#include "apoyo.hpp"',
    '#include <cstdlib>',
    '#include <string>',
    ...COMBINACIONES.map(clase),
    'int main(int, char** argumentos) {',
    'const std::string que = argumentos[1]; const long vueltas = std::atol(argumentos[2]);',
    ...COMBINACIONES.map(llamar),
    '}',
    '',
  ].join('\n');
