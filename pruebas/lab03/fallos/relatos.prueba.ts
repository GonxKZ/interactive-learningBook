/** Los textos de la mesa, de corrido y tal como los oye el lector. Se guardan en `relatos/`. */
import { describe, expect, it } from 'vitest';
import { mesaDeFallos } from '#dominio/laboratorios/lab03/fallos/mesa.ts';
import {
  configurar,
  type AccionDeFallos,
  type ConfiguracionDeFallos,
  type Orden,
  type Region,
} from '#dominio/laboratorios/lab03/fallos/motor.ts';
import { contarEscena, contarPaso, contarPiezas } from '../relato.ts';

const { motor, escenarios } = mesaDeFallos;

describe('las escenas', () => {
  it.each(escenarios.map((escena) => [escena.id, escena] as const))('%s', async (id, escena) => {
    await expect(contarEscena(mesaDeFallos, escena)).toMatchFileSnapshot(`relatos/${id}.txt`);
  });
});

const P = 0x7_f3a0_0000;
const datos: Region = {
  nombre: 'datos',
  inicio: P,
  paginas: 4,
  archivo: null,
  compartida: false,
  escribir: true,
};
const region = (nombre: string, donde: number, resto: Partial<Region>): Region => ({
  ...datos,
  nombre,
  inicio: P + donde,
  ...resto,
});
const comun = region('comun', 0x100, { compartida: true, paginas: 3 });
const copia = region('copia', 0x200, { archivo: { nombre: 'notas.txt', desde: 1 }, paginas: 3 });
const fijas = region('fijas', 0x300, { archivo: { nombre: 'notas.txt', desde: 0 }, escribir: false });
const lista = region('lista', 0x400, {
  archivo: { nombre: 'notas.txt', desde: 0 },
  compartida: true,
  paginas: 1,
});
const enorme = region('enorme', 0x1000, { paginas: 100 });

const mandar = (orden: Orden): AccionDeFallos => ({ tipo: 'mandar', orden });
const reservar = (una: Region, proceso = 'A') => mandar({ tipo: 'reservar', proceso, region: una });
const leer = ({ inicio }: Region, indice: number, proceso = 'A') =>
  mandar({ tipo: 'leer', proceso, pagina: inicio + indice });
const escribir = ({ inicio }: Region, indice: number, contenido: string, proceso = 'A') =>
  mandar({ tipo: 'escribir', proceso, pagina: inicio + indice, contenido });
const fork = (hijo: string, proceso = 'A') => mandar({ tipo: 'fork', proceso, hijo });
const olvidar = ({ inicio }: Region, indice: number, cuantas: number, proceso = 'A') =>
  mandar({ tipo: 'olvidar', proceso, pagina: inicio + indice, cuantas });
const soltar = (una: string, proceso = 'A') => mandar({ tipo: 'soltar', proceso, region: una });
const terminar = (proceso: string) => mandar({ tipo: 'terminar', proceso });
const deFuera = (pagina: number, archivo = 'notas.txt') => mandar({ tipo: 'leer-de-fuera', archivo, pagina });
const PASO: AccionDeFallos = { tipo: 'paso' };
const ENTERA: AccionDeFallos = { tipo: 'orden-entera' };

/** Cumple las acciones seguidas, cuenta cada una y, al final, cómo está todo. */
function contar(resto: Partial<ConfiguracionDeFallos>, acciones: readonly AccionDeFallos[]): string {
  let estado = motor.iniciar(
    configurar({
      procesos: ['A'],
      marcos: 6,
      archivos: [{ nombre: 'notas.txt', paginas: ['pan', 'vino', 'queso'], enMemoria: [0, 1] }],
      guion: [],
      ...resto,
    }),
  );
  const pasos = acciones.map((accion) => {
    const contado = contarPaso(motor, estado, accion);
    ({ estado } = contado);
    return contado.texto;
  });
  return `${pasos.join('\n')}\n\n${contarPiezas(motor, estado)}\n`;
}

describe('lo que hace el lector', () => {
  it.each<readonly [string, Partial<ConfiguracionDeFallos>, readonly AccionDeFallos[]]>([
    [
      'de-donde-sale-cada-marco',
      { marcos: 12 },
      [
        ...[reservar(datos), reservar(comun), reservar(copia), reservar(fijas), reservar(lista)],
        ...[leer(datos, 0), PASO, PASO, PASO, PASO, escribir(datos, 0, 'uno'), PASO, PASO, PASO, PASO],
        ...[escribir(datos, 1, 'dos'), ENTERA, leer(datos, 1), escribir(datos, 1, 'dos y medio')],
        ...[leer(comun, 0), PASO, PASO, PASO, PASO, escribir(comun, 1, 'de todos'), ENTERA],
        ...[escribir(copia, 0, 'vino tinto'), PASO, PASO, PASO, PASO],
        ...[escribir(copia, 1, 'queso curado'), PASO, PASO, PASO, PASO],
        ...[leer(fijas, 0), PASO, PASO, PASO, PASO, leer(fijas, 2)],
        ...[leer(lista, 0), ENTERA, escribir(lista, 0, 'pan de ayer'), PASO, PASO, PASO, PASO],
        ...[fork('B'), leer(comun, 1, 'B'), PASO, PASO, PASO, PASO],
        ...[escribir(datos, 0, 'del hijo', 'B'), PASO, PASO, PASO, PASO],
        ...[escribir(datos, 0, 'del padre'), PASO, PASO, PASO, PASO, escribir(copia, 0, 'blanco', 'B'), PASO],
      ],
    ],
    [
      'devolver-lo-que-se-tiene',
      { marcos: 12, compromiso: 'siempre' },
      [
        ...[reservar(datos), reservar(comun), reservar(enorme), escribir(datos, 0, 'uno'), ENTERA],
        ...[escribir(datos, 1, 'dos'), ENTERA, escribir(comun, 0, 'tres'), ENTERA],
        ...[escribir(enorme, 70, 'lejos'), ENTERA],
        ...[olvidar(datos, 0, 2), olvidar(datos, 0, 1), olvidar(datos, 2, 2), olvidar(comun, 0, 1)],
        ...[escribir(datos, 0, 'otra vez'), ENTERA, fork('B'), soltar('datos'), soltar('enorme', 'B')],
        ...[terminar('B'), soltar('comun'), terminar('A')],
      ],
    ],
    [
      'accesos-que-acaban-mal',
      { procesos: ['A', 'B', 'C'], marcos: 8 },
      [
        ...[reservar(fijas), escribir(fijas, 0, 'algo'), PASO],
        ...[reservar(fijas, 'B'), leer(fijas, 3, 'B'), ENTERA],
        ...[leer(datos, 0, 'C'), PASO, leer(datos, 0, 'C')],
      ],
    ],
    [
      'quedarse-sin-marcos',
      { procesos: ['A', 'B'], marcos: 3 },
      [
        ...[reservar(lista), escribir(lista, 0, 'pan duro'), ENTERA, soltar('lista')],
        ...[reservar(region('datos', 0, { paginas: 3 })), reservar(region('datos', 0, { paginas: 3 }), 'B')],
        ...[escribir(datos, 0, 'a'), ENTERA, escribir(datos, 0, 'x', 'B'), PASO, PASO, PASO, PASO],
        ...[escribir(datos, 1, 'b'), PASO, PASO, deFuera(1), escribir(datos, 1, 'y', 'B')],
        ...[ENTERA, ENTERA, deFuera(1), escribir(datos, 1, 'y', 'B'), ENTERA, deFuera(1), deFuera(1)],
        ...[escribir(datos, 2, 'z', 'B'), ENTERA],
      ],
    ],
    [
      'fork-copiandolo-todo',
      { fork: 'todo', marcos: 5, compromiso: 'siempre' },
      [
        ...[fork('Z'), reservar(datos), reservar(copia), escribir(datos, 0, 'uno'), ENTERA],
        ...[leer(copia, 0), ENTERA, fork('B'), escribir(datos, 1, 'dos'), ENTERA, fork('C'), fork('D', 'B')],
      ],
    ],
    [
      'pedir-de-mas',
      { compromiso: 'nunca', marcos: 6 },
      [
        ...[reservar(region('datos', 0, { paginas: 7 })), reservar(datos), reservar(comun), fork('B')],
        ...[escribir(datos, 0, 'uno'), ENTERA],
      ],
    ],
    [
      'lo-que-no-procede',
      {},
      [
        ...[PASO, ENTERA, leer(datos, 0, 'Z'), reservar(datos), reservar(datos)],
        ...[reservar(region('otra', 1, {})), reservar(region('Otra', 0x50, {}))],
        ...[reservar(region('vacia', 0x50, { paginas: 0 })), fork('hijo'), fork('A')],
        ...[soltar('nada'), leer(datos, 0.5), olvidar(datos, 0, 0), deFuera(9), deFuera(0, 'otro.txt')],
        ...[reservar(region('mapa', 0x60, { archivo: { nombre: 'otro.txt', desde: 0 } }))],
        ...[leer(datos, 0), leer(datos, 1), PASO, PASO, PASO, PASO, leer(datos, 9), PASO, leer(datos, 0)],
      ],
    ],
  ])('%s', async (nombre, resto, acciones) => {
    await expect(contar(resto, acciones)).toMatchFileSnapshot(`relatos/${nombre}.txt`);
  });
});
