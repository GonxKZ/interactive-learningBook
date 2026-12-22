import type { InstruccionX86 } from '../ins-decodificador/x86-tipos.ts';
import { registro64 } from '../ins-decodificador/x86-nombres.ts';
import type { Cambio, Maquina, Paso, Zona } from '../ins-paso-a-paso/maquina.ts';
import { valorDe } from '../ins-paso-a-paso/maquina.ts';
import { aHex, deHex } from '../ins-paso-a-paso/numeros.ts';

/** A qué llamada pertenece cada trozo de la pila, y qué se guardó en cada sitio. */

export const RSP = 4;

export interface Marco {
  /** No se repite: si se entra dos veces en la misma función, son dos marcos. */
  readonly numero: number;
  readonly funcion: string;
  /** Dónde está su dirección de vuelta, que es donde empieza el marco. `null` en el primero. */
  readonly techo: number | null;
  /** La dirección de vuelta que apiló el `call`. */
  readonly vuelta: string;
}

export type Contenido =
  | { readonly tipo: 'vuelta'; readonly funcion: string }
  | { readonly tipo: 'registro'; readonly registro: string }
  | { readonly tipo: 'canario' }
  | { readonly tipo: 'datos' };

/** Lo que se guardó en 8 bytes de la pila, y si después les ha caído encima otra cosa. */
export interface Nota {
  readonly direccion: number;
  readonly contenido: Contenido;
  readonly pisado: boolean;
}

const enNumero = (bytes: readonly number[]): bigint =>
  bytes.reduce((suma, byte, lugar) => suma + (BigInt(byte) << BigInt(8 * lugar)), 0n);

export const zonaDeLaPila = ({ zonas }: Maquina): Zona | null =>
  zonas.find(({ id }) => id === 'pila') ?? null;

export function palabraEn(maquina: Maquina, direccion: number): bigint {
  const zona = zonaDeLaPila(maquina);
  const lugar = direccion - (zona?.base ?? 0);
  return enNumero(zona?.bytes.slice(lugar, lugar + 8) ?? []);
}

/** El marco al que pertenece un sitio de la pila: el último en entrar de los que lo contienen. */
export const marcoDe = (marcos: readonly Marco[], direccion: number): Marco | null =>
  marcos.findLast(({ techo }) => techo === null || techo >= direccion) ?? null;

type Escritura = Extract<Cambio, { tipo: 'memoria' }>;
const escrituras = (cambios: readonly Cambio[]): readonly Escritura[] =>
  cambios.filter((cambio) => cambio.tipo === 'memoria');

function queGuarda(
  instruccion: InstruccionX86,
  funcion: string,
  valor: bigint,
  canario: bigint | null,
): Contenido {
  const [a] = instruccion.operandos;
  if (instruccion.operacion === 'call') return { tipo: 'vuelta', funcion };
  if (instruccion.operacion === 'push' && a?.tipo === 'registro') {
    return { tipo: 'registro', registro: registro64(a.numero) };
  }
  return valor === canario ? { tipo: 'canario' } : { tipo: 'datos' };
}

function canarioDe({ zonas }: Maquina): bigint | null {
  const zona = zonas.find(({ id }) => id === 'hilo');
  return zona === undefined ? null : enNumero(zona.bytes.slice(40, 48));
}

export interface Seguimiento {
  readonly marcos: readonly Marco[];
  readonly notas: readonly Nota[];
  /** Cuántas llamadas ha habido. */
  readonly llamadas: number;
}

/** Si alguno de los 8 bytes que empiezan en `sitio` ha dejado de valer lo que valía. */
function cambia({ direccion, antes, ahora }: Escritura, sitio: number): boolean {
  const desde = Number(deHex(direccion));
  return ahora.some((byte, lugar) => {
    const donde = desde + lugar;
    return donde >= sitio && donde < sitio + 8 && byte !== antes[lugar];
  });
}

/** Pone al día los marcos y las notas después de una instrucción. `funcion` es a la que se ha entrado. */
export function seguir(antes: Seguimiento, paso: Paso, funcion: string): Seguimiento {
  const { maquina, instruccion, cambios } = paso;
  const zona = zonaDeLaPila(maquina);
  if (instruccion === null || zona === null) {
    return { marcos: antes.marcos, notas: antes.notas, llamadas: antes.llamadas };
  }
  const cima = Number(valorDe(maquina, RSP));
  const canario = canarioDe(maquina);

  let notas = antes.notas;
  for (const escritura of escrituras(cambios)) {
    const desde = Number(deHex(escritura.direccion));
    if (desde < zona.base || desde >= zona.base + zona.bytes.length) continue;
    const largo = escritura.ahora.length;
    const primera = desde - (desde % 8);
    // Lo que se guarda de 8 en 8 y en su sitio es una cosa nueva. Lo demás cae encima de lo que hubiera.
    const entera = largo === 8 && desde === primera;
    for (let sitio = primera; sitio < desde + largo; sitio += 8) {
      const vieja = notas.find((nota) => nota.direccion === sitio);
      const nueva = ((): Nota => {
        if (entera) {
          const contenido = queGuarda(instruccion, funcion, palabraEn(maquina, sitio), canario);
          return { direccion: sitio, contenido, pisado: false };
        }
        if (vieja === undefined) return { direccion: sitio, contenido: { tipo: 'datos' }, pisado: false };
        const esDato = vieja.contenido.tipo === 'datos';
        return { ...vieja, pisado: !esDato && (vieja.pisado || cambia(escritura, sitio)) };
      })();
      notas = [...notas.filter((nota) => nota !== vieja), nueva];
    }
  }
  // Lo que queda por debajo de la cima ya no es de nadie.
  notas = notas.filter((nota) => nota.direccion >= cima).toSorted((a, b) => a.direccion - b.direccion);

  if (instruccion.operacion === 'call') {
    const llamadas = antes.llamadas + 1;
    const marco = { numero: llamadas, funcion, techo: cima, vuelta: aHex(palabraEn(maquina, cima)) };
    return { marcos: [...antes.marcos, marco], notas, llamadas };
  }
  const marcos = antes.marcos.filter(({ techo }) => techo === null || techo >= cima);
  return { marcos, notas, llamadas: antes.llamadas };
}
