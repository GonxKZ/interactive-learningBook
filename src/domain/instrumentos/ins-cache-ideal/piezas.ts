import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { dentro, total } from './estado.ts';
import type { Estado } from './estado.ts';
import { comoSeParte, lineas } from './narracion.ts';
import { LADO, MATRICES } from './producto.ts';
import type { Matriz } from './producto.ts';

export const piezas = (): readonly IdPieza[] => ['cache', ...MATRICES, 'cuenta'];

const RECORRIDO: Readonly<Record<Matriz, string>> = {
  a: 'En el bucle de dentro se avanza por una de sus filas, y una línea sirve ocho veces seguidas.',
  b: 'En el bucle de dentro se baja por una de sus columnas, y cada número está en otra línea.',
  c: 'En el bucle de dentro no se mueve. Es el número en el que se va sumando.',
};

const NOMBRE: Readonly<Record<Matriz, string>> = {
  a: 'La matriz a',
  b: 'La matriz b',
  c: 'La matriz c, el resultado',
};

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const hay = dentro(estado);
  const { traidas, tesela, cabida, hechas } = estado;
  const matriz = MATRICES.find((cual) => cual === id);
  if (matriz !== undefined)
    return {
      id,
      padre: null,
      nombre: NOMBRE[matriz],
      valor: `${lineas(traidas[matriz])} de la memoria, ${numeroEscrito(hay[matriz])} ahora en la caché`,
      explicacion: `Son ${LADO} filas de ${LADO} números y ocupa 32 líneas. ${RECORRIDO[matriz]}`,
      partes: [],
      relaciones: [],
    };
  if (id === 'cache')
    return {
      id,
      padre: null,
      nombre: 'La caché',
      valor: `${numeroEscrito(total(hay))} de ${lineas(cabida)}: ${hay.a} de a, ${hay.b} de b y ${hay.c} de c`,
      explicacion:
        'Una línea puede ir a cualquier hueco. Si está llena, sale la que lleva más tiempo sin usarse.',
      partes: [],
      relaciones: [],
      termino: 'modelo-de-cache-ideal',
    };
  if (id === 'cuenta')
    return {
      id,
      padre: null,
      nombre: 'Lo que se ha traído',
      valor: `${lineas(total(traidas))} para ${numeroEscrito(hechas)} multiplicaciones`,
      explicacion: `Se va ${comoSeParte(tesela)}. Una línea que sale y vuelve cuenta otra vez.`,
      partes: [],
      relaciones: [],
    };
  return null;
}
