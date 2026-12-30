/** El programa, con `rip` a la cabeza, `eax` cuando hace falta verlo y el salto de RISC-V, que compara él mismo. */
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  conLetra,
  DE_CODIGO,
  hilo,
  HOJA,
  papel,
  POR_LETRA,
  queQuepan,
  SUBE,
  Z,
  Z_DE_ARRIBA,
  Z_DE_RIP,
} from './escena.ts';
import type { Escena, Suyo } from './escena.ts';
import type { Programa } from './programas.ts';
import { lecturas, saltaEnRiscv } from './saltos.ts';

const PAPEL = 0.12;
const zDelRenglon = (lugar: number): number => HOJA.empieza + HOJA.renglon * (lugar + 0.5);
const enQueRenglon = ({ renglones }: Programa, direccion: number): number =>
  renglones.findIndex((uno) => uno.direccion === direccion && uno.bytes.length > 0);
/** Desde el borde izquierdo: el sitio de la bola y, detrás, la dirección y la instrucción. */
const SANGRIA = 0.75;
const xDelHilo = HOJA.x + HOJA.ancho / 2 - 0.12;
const DEL_DESTINO = { pieza: 'destino', aparte: [0, 0.5, 0], turno: 0.75 } as const satisfies Suyo;

export function elPrograma({ estado, programa, haSaltado }: Escena): readonly Solido[] {
  const { renglones, destino, salta } = programa;
  const largo = renglones.length * HOJA.renglon;
  const enteros = renglones.map(({ texto, direccion, bytes }) =>
    bytes.length === 0 ? texto : `${direccion} ${texto}`,
  );
  const cuerpo = queQuepan(enteros, 0.68, HOJA.ancho - SANGRIA - 0.2, 'codigo');
  const ocupa = (texto: string): number => texto.length * cuerpo * POR_LETRA.codigo;
  const desde = SANGRIA - HOJA.ancho / 2;
  return [
    {
      id: 'hoja-del-programa',
      pieza: 'programa',
      forma: 'caja',
      en: [HOJA.x, 0, HOJA.empieza + largo / 2],
      mide: [HOJA.ancho, PAPEL, largo + 0.2],
      material: 'carton',
    },
    ...renglones.map(({ texto, direccion, bytes }, lugar): Solido => {
      const esNombre = bytes.length === 0;
      const numero = conLetra(String(direccion), desde + ocupa('1000') / 2, 0, cuerpo, {
        ...DE_CODIGO,
        tinta: 'acento',
      });
      const x = desde + (esNombre ? 0 : ocupa('1000 ')) + ocupa(texto) / 2;
      return {
        id: `renglon-${lugar}`,
        ...(direccion === destino && !esNombre ? DEL_DESTINO : { pieza: 'programa' }),
        forma: 'caja',
        en: [HOJA.x, PAPEL, zDelRenglon(lugar)],
        mide: [HOJA.ancho - 0.2, PAPEL, HOJA.renglon - 0.1],
        material: 'papel',
        tono: esNombre ? -0.12 : 0,
        luz: !esNombre && direccion === estado.rip ? 0.6 : 0,
        impresos: [...(esNombre ? [] : [numero]), conLetra(texto, x, 0, cuerpo, DE_CODIGO)],
      };
    }),
    hilo(
      'hilo-del-salto',
      DEL_DESTINO,
      [xDelHilo, 2 * PAPEL, zDelRenglon(enQueRenglon(programa, salta))],
      [xDelHilo, 2 * PAPEL, zDelRenglon(enQueRenglon(programa, destino))],
      haSaltado ? 1 : 0,
      0.7,
    ),
  ];
}

/** Una placa de cobre con el nombre de un registro y lo que guarda. */
const PLACA = { alto: 0.4, fondo: 1.8, nombre: 2.2 } as const;
const registro = (id: string, suyo: Suyo, z: number, nombre: string, guarda: string): readonly Solido[] => [
  {
    id: `placa-de-${id}`,
    ...suyo,
    forma: 'caja',
    en: [HOJA.x, 0, z],
    mide: [HOJA.ancho, PLACA.alto, PLACA.fondo],
    material: 'cobre',
    impresos: [conLetra(nombre, (PLACA.nombre - HOJA.ancho) / 2, 0, 0.9, DE_CODIGO)],
  },
  papel(
    `numero-de-${id}`,
    suyo,
    [HOJA.x + PLACA.nombre / 2 - 0.1, PLACA.alto, z],
    [HOJA.ancho - PLACA.nombre - 0.2, 1.45],
    guarda === '' ? [] : [conLetra(guarda, 0, 0, 0.95)],
  ),
];

/** La dirección de lo que toca y, si se acaba de saltar, la suma que la ha dado. */
export function elContador({ estado, programa, haSaltado }: Escena): readonly Solido[] {
  const { rip } = estado;
  const { isa, siguiente, salta, destino } = programa;
  const suyo: Suyo = { pieza: 'rip', aparte: [0, SUBE.abajo, 0], turno: 0.75 };
  // x86-64 cuenta desde la instrucción de detrás, y las otras dos, desde el propio salto.
  const desde = isa === 'x86-64' ? siguiente : salta;
  const cuantos = destino - desde;
  const suma = `${desde} ${cuantos < 0 ? '−' : '+'} ${Math.abs(cuantos)} = `;
  return [
    ...registro('rip', suyo, Z_DE_RIP, isa === 'x86-64' ? 'rip' : 'pc', `${haSaltado ? suma : ''}${rip}`),
    {
      id: 'bola-de-rip',
      ...suyo,
      aparte: DEL_DESTINO.aparte,
      forma: 'esfera',
      en: [HOJA.x - HOJA.ancho / 2 + 0.38, 2 * PAPEL, zDelRenglon(enQueRenglon(programa, rip))],
      mide: [0.56, 0.56, 0.56],
      material: 'oro',
      luz: 1,
    },
  ];
}

export function loQueContesta({ estado: { eax } }: Escena): readonly Solido[] {
  return eax === null
    ? []
    : registro(
        'eax',
        { pieza: 'programa', aparte: [0, SUBE.abajo, 0], turno: 0.75 },
        Z_DE_ARRIBA,
        'eax',
        eax === 'por poner' ? '' : String(eax),
      );
}

/* ---- RISC-V ---- */

/** Los tres papeles del bloque: qué salto es, qué pregunta y qué contesta. */
interface Sitio {
  readonly bloque: readonly [en: V3, mide: V3];
  readonly papeles: readonly (readonly [x: number, ancho: number])[];
  readonly fondo: number;
  readonly cuerpo: number;
}
const ALTO_DE_BLT = 0.8;
/** En el papel está arriba, para compararlo. En su caso ocupa el sitio de la ALU, de las banderas y de los saltos. */
const SITIOS: Readonly<Record<'aparte' | 'en su caso', Sitio>> = {
  aparte: {
    bloque: [
      [HOJA.x, 0, Z_DE_ARRIBA],
      [HOJA.ancho, ALTO_DE_BLT, 1.8],
    ],
    papeles: [
      [HOJA.x - 2.45, 3.8],
      [HOJA.x + 0.75, 2.4],
      [HOJA.x + 3.2, 2.3],
    ],
    fondo: 1.5,
    cuerpo: 0.78,
  },
  'en su caso': {
    bloque: [
      [1.3, 0, Z.alu + 0.6],
      [16.6, ALTO_DE_BLT, 2.4],
    ],
    papeles: [
      [-4, 5.6],
      [1.55, 5.2],
      [6.85, 5],
    ],
    fondo: 2,
    cuerpo: 0.95,
  },
};

export function elDeRiscv({ estado, programa }: Escena): readonly Solido[] {
  const { a, b, deciden, conRiscv } = estado;
  const enSuCaso = programa.isa === 'riscv64';
  if (!enSuCaso && !conRiscv) return [];
  const conSigno = estado.programa !== 'riscv-sin-signo';
  const decidido = deciden.includes('blt');
  const haSaltado = decidido && saltaEnRiscv(a, b, conSigno);
  const suyo: Suyo = { pieza: 'blt', aparte: [0, 1.6, 0], turno: 1 };
  const { bloque, papeles, fondo, cuerpo } = SITIOS[enSuCaso ? 'en su caso' : 'aparte'];
  const z = bloque[0][2];
  const [nombre, pregunta, contesta] = papeles;
  const unPapel = (
    id: string,
    [x, ancho]: readonly [number, number] = [0, 0],
    impresos: Solido['impresos'] = [],
    luz = 0,
  ): Solido => papel(id, suyo, [x, ALTO_DE_BLT, z], [ancho, fondo], impresos, { luz });
  const numeros = [b, a].map((uno) => lecturas('riscv64', uno)[conSigno ? 0 : 1]);
  return [
    { id: 'bloque-blt', ...suyo, forma: 'caja', en: bloque[0], mide: bloque[1], material: 'electrodo' },
    unPapel('letrero-blt', nombre, [
      conLetra('RISC-V', 0, -fondo / 4, cuerpo * 0.9),
      conLetra(`${conSigno ? 'blt' : 'bltu'} a1, a0`, 0, fondo / 4 - 0.02, cuerpo * 0.9, DE_CODIGO),
    ]),
    unPapel('pregunta-blt', pregunta, decidido ? [conLetra(numeros.join(' < '), 0, 0, cuerpo)] : []),
    unPapel(
      'veredicto-blt',
      contesta,
      decidido ? [conLetra(haSaltado ? 'salta' : 'no salta', 0, 0, cuerpo * 0.92)] : [],
      haSaltado ? 1 : 0,
    ),
  ];
}
