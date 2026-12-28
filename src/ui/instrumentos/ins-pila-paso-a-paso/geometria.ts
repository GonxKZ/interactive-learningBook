/** Qué va en cada renglón del dibujo de la pila. Lo que dice cada sitio lo sabe el motor; aquí se abrevia. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { valorDe } from '#dominio/instrumentos/ins-paso-a-paso/maquina.ts';
import { comoDireccion, enPocoSitio } from '#dominio/instrumentos/ins-paso-a-paso/numeros.ts';
import { registro64 } from '#dominio/instrumentos/ins-decodificador/x86-nombres.ts';
import { mesaDeLaPila, TECHO } from '#dominio/instrumentos/ins-pila-paso-a-paso/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-pila-paso-a-paso/instrumento.ts';
import { zonaDeLaPila } from '#dominio/instrumentos/ins-pila-paso-a-paso/marcos.ts';
import type { Contenido } from '#dominio/instrumentos/ins-pila-paso-a-paso/marcos.ts';

export interface Byte {
  readonly id: IdPieza;
  /** Dos cifras hexadecimales. */
  readonly escrito: string;
  /** Si es una letra, cuál. */
  readonly letra: string | null;
}
export interface Palabra {
  readonly id: IdPieza;
  readonly direccion: number;
  /** El de más peso, a la izquierda: así se lee como un número. */
  readonly bytes: readonly Byte[];
  /** Qué se guardó, en una palabra, o nada si no hay nada que decir. */
  readonly rotulo: string;
  readonly clase: Contenido['tipo'] | 'vacia';
  readonly pisada: boolean;
}
export interface Grupo {
  readonly id: IdPieza;
  /** La función a la que pertenece. `null` en lo que está libre. */
  readonly funcion: string | null;
  readonly palabras: readonly Palabra[];
}

const partesDe = (estado: Estado, id: IdPieza): readonly IdPieza[] =>
  mesaDeLaPila.motor.examinar(estado, id)?.partes ?? [];

const abreviar = (contenido: Contenido): string => {
  switch (contenido.tipo) {
    case 'vuelta':
      return 'vuelta';
    case 'registro':
      return contenido.registro;
    case 'canario':
      return 'canario';
    case 'datos':
      return '';
  }
};

const esLetra = (byte: number): boolean => byte > 32 && byte < 127;

function palabraDe(estado: Estado, id: IdPieza, libre: boolean): Palabra {
  const { base = 0, bytes = [] } = zonaDeLaPila(estado.maquina) ?? {};
  const direccion = TECHO - 8 * Number(id.replace('palabra-', ''));
  const nota = libre ? undefined : estado.notas.find((una) => una.direccion === direccion);
  return {
    id,
    direccion,
    bytes: partesDe(estado, id)
      .toReversed()
      .map((suyo, cual) => {
        const byte = bytes[direccion - base + 7 - cual] ?? 0;
        return {
          id: suyo,
          escrito: byte.toString(16).padStart(2, '0'),
          letra: esLetra(byte) ? String.fromCodePoint(byte) : null,
        };
      }),
    rotulo: nota === undefined ? '' : abreviar(nota.contenido),
    clase: nota?.contenido.tipo ?? 'vacia',
    pisada: nota?.pisado ?? false,
  };
}

/** La pila de arriba abajo: un grupo por marco, del más antiguo al más reciente, y lo libre al final. */
export const gruposDe = (estado: Estado): readonly Grupo[] =>
  partesDe(estado, 'pila').map((id) => ({
    id,
    funcion: estado.marcos.find(({ numero }) => id === `marco-${numero}`)?.funcion ?? null,
    palabras: partesDe(estado, id).map((suya) => palabraDe(estado, suya, id === 'libre')),
  }));

/** Si por encima y por debajo de lo que se ve hay más sitios que se puedan llegar a ver. */
export function siguePor(
  { maquina }: Estado,
  grupos: readonly Grupo[],
): {
  readonly arriba: boolean;
  readonly abajo: boolean;
} {
  const { base = 0 } = zonaDeLaPila(maquina) ?? {};
  const direcciones = grupos.flatMap(({ palabras }) => palabras.map(({ direccion }) => direccion));
  return {
    arriba: Math.max(...direcciones) + 8 < TECHO,
    abajo: Math.min(...direcciones) > base,
  };
}

export interface Registro {
  readonly id: IdPieza;
  readonly valor: string;
  /** Las tres últimas cifras, como las direcciones de la pila, para cuando no cabe más. */
  readonly corto: string;
  /** La palabra que señala, si es uno de los dos que se dibujan como una flecha. */
  readonly senala: IdPieza | null;
}

/**
 * Las instrucciones que se ven en una hoja muy estrecha: la que toca y la siguiente, o la de antes si no hay más. Con el
 * programa parado, solo la última, porque a su lado va el nombre de la función.
 */
export function lasDeCerca(cual: number, cuantas: number, parado: boolean): readonly number[] {
  if (parado) return [Math.max(0, cual)];
  const primera = Math.max(0, Math.min(cual, cuantas - 2));
  return [primera, primera + 1];
}

/** Cómo se reparten los registros sueltos en una hoja muy estrecha: hasta cuatro en una fila, y si son más, de tres en tres. */
export const enFila = (sueltos: number): number => (sueltos <= 4 ? Math.max(1, sueltos) : 3);

/** `rsp` y `rbp` se dibujan al lado del sitio que señalan. Si se han perdido, van con los demás. */
export function registrosDe(estado: Estado): readonly Registro[] {
  const palabras = gruposDe(estado).flatMap((grupo) => grupo.palabras);
  return estado.enJuego.map((numero) => {
    const id = registro64(numero);
    const valor = valorDe(estado.maquina, numero);
    const senalada = palabras.find(({ direccion }) => BigInt(direccion) === valor);
    const esCorto = valor < 10_000n;
    return {
      id,
      valor: esCorto ? String(valor) : enPocoSitio(comoDireccion(valor)),
      corto: esCorto ? String(valor) : `…${valor.toString(16).slice(-3)}`,
      senala: id === 'rsp' || id === 'rbp' ? (senalada?.id ?? null) : null,
    };
  });
}
