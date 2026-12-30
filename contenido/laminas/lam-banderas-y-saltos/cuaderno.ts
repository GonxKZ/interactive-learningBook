/**
 * La resta, escrita como en un cuaderno: los dos números, lo que debe cada columna y el resultado. A la derecha, lo que
 * vale cada fila con signo y sin él, y la misma cuenta hecha con números de verdad. La «y» de `test` no debe nada, y deja
 * vacía la fila de las deudas.
 */
import type { Solido } from '#dominio/montaje/montaje.ts';
import {
  abajo,
  ALTO_DE_ALU,
  BORDE_DE_LOS_BITS,
  conLetra,
  DE_CODIGO,
  FONDO_DE_FILA,
  NOMBRE,
  papel,
  PEANA,
  queQuepan,
  SUBE,
  TACO,
  VALE,
  xDeColumna,
  Z,
} from './escena.ts';
import type { Escena, Suyo } from './escena.ts';
import { bitDe, COLUMNAS, cuentas, deudas, lecturas } from './saltos.ts';
import type { Bit } from './saltos.ts';

const DE_DIL: Suyo = { pieza: 'dil', aparte: [0, SUBE.dil, 0], turno: 0 };
const DE_SIL: Suyo = { pieza: 'sil', aparte: [0, SUBE.sil, 0], turno: 0 };
const DE_LA_ALU: Suyo = { pieza: 'alu', aparte: [0, SUBE.alu, 0], turno: 0.5 };
const DEL_RESULTADO = abajo('resultado');

/** Los ocho tacos de un número. Los que llevan `null` todavía no se han calculado. */
const tacos = (de: string, suyo: Suyo, z: number, bits: readonly (Bit | null)[]): readonly Solido[] =>
  bits.map((bit, columna): Solido => ({
    id: `${de}-bit-${columna}`,
    ...suyo,
    forma: 'caja',
    en: [xDeColumna(columna), PEANA, z],
    mide: [TACO.ancho, bit === 1 ? TACO.uno : TACO.cero, TACO.fondo],
    material: 'papel',
    luz: bit ?? 0,
    impresos: bit === null ? [] : [conLetra(String(bit), 0, 0, TACO.cuerpo, DE_CODIGO)],
  }));
const enBits = (numero: number): readonly Bit[] =>
  Array.from({ length: COLUMNAS }, (_, columna) => bitDe(numero, columna));

/** Un papel con dos renglones: arriba, los números con signo, y abajo, los mismos bits sin signo. */
const RENGLONES = [-0.4, 0.4] as const;
function deDosManeras(id: string, suyo: Suyo, z: number, textos: readonly [string, string] | null): Solido {
  const cuerpo = queQuepan(textos ?? [], 0.8, VALE.ancho - 0.3, 'interfaz');
  const impresos = (textos ?? []).map((texto, cual) => conLetra(texto, 0, RENGLONES[cual] ?? 0, cuerpo));
  return papel(id, suyo, [VALE.x, 0, z], [VALE.ancho, FONDO_DE_FILA], impresos);
}

/** La peana de una fila, con su nombre, y el papel de lo que vale. */
function fila(
  de: string,
  suyo: Suyo,
  z: number,
  { nombre, vale }: { readonly nombre: string; readonly vale: readonly [string, string] | null },
): readonly Solido[] {
  const desde = nombre === '' ? xDeColumna(COLUMNAS - 1) - 0.55 : NOMBRE.borde;
  const centro = (desde + BORDE_DE_LOS_BITS) / 2;
  return [
    {
      id: `peana-${de}`,
      ...suyo,
      forma: 'caja',
      en: [centro, 0, z],
      mide: [BORDE_DE_LOS_BITS - desde, PEANA, FONDO_DE_FILA],
      // Los registros son de cobre. Un número escrito en la instrucción y el resultado de `cmp` no están en ninguno.
      material: /^[a-z]/u.test(nombre) ? 'cobre' : 'carton',
      impresos: nombre === '' ? [] : [conLetra(nombre, NOMBRE.x - centro, 0, 0.9, DE_CODIGO)],
    },
    deDosManeras(
      `vale-${de}`,
      suyo,
      z,
      vale === null ? null : [`con signo ${vale[0]}`, `sin signo ${vale[1]}`],
    ),
  ];
}

/** Los dos números que se comparan. En RISC-V no hay nada más que restar. */
export function losDosNumeros({ estado, programa, resultado }: Escena): readonly Solido[] {
  const { a, b } = estado;
  const { isa, numeros } = programa;
  const guardado = estado.resultado === 'guardado';
  return [
    ...fila('dil', DE_DIL, Z.dil, { nombre: numeros[0], vale: lecturas(isa, guardado ? resultado : a) }),
    // `sub` deja el resultado en el primer registro: son sus mismos tacos, y se les ve llegar.
    ...(guardado
      ? tacos('resultado', DE_DIL, Z.dil, enBits(resultado))
      : tacos('dil', DE_DIL, Z.dil, enBits(a))),
    ...fila('sil', DE_SIL, Z.sil, { nombre: numeros[1], vale: lecturas(isa, b) }),
    ...tacos('sil', DE_SIL, Z.sil, enBits(b)),
  ];
}

export function elResultado({ estado, programa, resultado }: Escena): readonly Solido[] {
  const { columnas } = estado;
  const seVe = estado.resultado === 'a la vista';
  const suyos = enBits(resultado).map((bit, columna) => (seVe && columna < columnas ? bit : null));
  return [
    ...fila('resultado', DEL_RESULTADO, Z.resultado, {
      nombre: '',
      vale: seVe && columnas === COLUMNAS ? lecturas(programa.isa, resultado) : null,
    }),
    ...(estado.resultado === 'guardado' ? [] : tacos('resultado', DEL_RESULTADO, Z.resultado, suyos)),
  ];
}

/**
 * Lo que debe cada columna, encima de la ALU. A la primera no le ha pedido nada nadie, y a la izquierda de la octava
 * queda una casilla que no es de ninguna: la de CF.
 */
export function laAlu({ estado, programa }: Escena): readonly Solido[] {
  const { a, b, columnas, trasXor } = estado;
  const { isa, cuenta, numeros } = programa;
  const desde = NOMBRE.borde - 0.2;
  const seResta = !trasXor && cuenta === 'resta';
  const seSabe = (columna: number): boolean => seResta && columnas >= columna && columnas > 0;
  const enCodigo = trasXor ? 'eax xor eax' : numeros.join(cuenta === 'y' ? ' y ' : ' − ');
  return [
    {
      id: 'alu',
      ...DE_LA_ALU,
      forma: 'caja',
      en: [(desde + BORDE_DE_LOS_BITS) / 2, 0, Z.alu],
      mide: [BORDE_DE_LOS_BITS - desde, ALTO_DE_ALU, 1.9],
      material: 'silicio',
    },
    papel(
      'alu-debe',
      DE_LA_ALU,
      [NOMBRE.x - 0.45, ALTO_DE_ALU, Z.alu],
      [1.9, TACO.fondo],
      [conLetra('debe', 0, 0, 0.8)],
    ),
    ...deudas(a, b).map((debe, columna): Solido => {
      const sabida = seSabe(columna);
      return papel(
        `deuda-${columna}`,
        DE_LA_ALU,
        [xDeColumna(columna), ALTO_DE_ALU, Z.alu],
        [TACO.ancho, TACO.fondo],
        sabida ? [conLetra(String(debe), 0, 0, TACO.cuerpo, DE_CODIGO)] : [],
        { luz: sabida ? debe : 0 },
      );
    }),
    !trasXor && columnas === COLUMNAS
      ? deDosManeras('alu-cuenta', DE_LA_ALU, Z.alu, cuentas(isa, a, b, cuenta))
      : papel(
          'alu-cuenta',
          DE_LA_ALU,
          [VALE.x, 0, Z.alu],
          [VALE.ancho, FONDO_DE_FILA],
          [conLetra(enCodigo, 0, 0, queQuepan([enCodigo], 0.9, VALE.ancho - 0.3, 'codigo'), DE_CODIGO)],
        ),
  ];
}
