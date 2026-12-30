/**
 * Cuatro cajas, una dentro de otra. La de fuera es la más larga, y cada una asoma por la izquierda un trozo que las de
 * dentro no tienen. En ese trozo están los mismos tres hilos, y delante el contador al que suman uno. Detrás de cada hilo
 * sube un cartel con lo último que ha hecho, y el que se para se tumba. Un cordel es lo que un hilo tiene cogido.
 */
import { caja, carrete, conCamara, dePie, enCuesta, flecha, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { HILOS, REPOSO } from './casos.ts';
import type { Caja, Estado, Hilo, Luz } from './casos.ts';

export { estadoDelPaso, REPOSO } from './casos.ts';

const PROMESAS = [
  { id: 'cualquiera', nombre: ['cualquier', 'estructura'] },
  { id: 'cualquiera/sin-obstruccion', nombre: ['sin', 'obstrucción'] },
  { id: 'cualquiera/sin-obstruccion/sin-cerrojos', nombre: ['sin', 'cerrojos'] },
  { id: 'cualquiera/sin-obstruccion/sin-cerrojos/sin-esperas', nombre: ['sin', 'esperas'] },
] as const;

/* ---- Las medidas ---- */

/** Lo que asoma cada caja, y lo que se mete una dentro de otra por los demás lados. */
const ASOMA = 9.4;
const HOLGURA = 0.65;
const PARED = 0.25;
const CAJA = { alto: 0.95, fondo: 11.4 } as const;
const LARGO = PROMESAS.length * ASOMA + 1.2;
const DERECHA = LARGO / 2;
const ENTRE_HILOS = 3.05;
const CARRETE = { ancho: 2.65, alto: 1.7 } as const;
/** Un cartel recogido está en el suelo. El de un hilo tumbado va más alto, o lo taparía, y quien acaba lo sube más que nadie. */
const CARTEL = { ancho: 2.95, alto: 1.4, sube: 1.5, tumbado: 2.1, acaba: 2.7, cuerpo: 1.08 } as const;
/** Desde el centro de la caja, a lo hondo. */
const Z = { carteles: -3.9, hilos: -1.7, letreros: 9.3 } as const;
/** Lo que sube cada caja al sacarlas. */
const SALE = 2.4;

const izquierdaDe = (cual: number): number => -LARGO / 2 + cual * ASOMA;
const sueloDe = (cual: number): number => (cual + 1) * PARED;
const centroDe = (cual: number): number => izquierdaDe(cual) + (ASOMA + 0.3) / 2;
const hiloEn = (hilo: Hilo): number => (HILOS.indexOf(hilo) - 1) * ENTRE_HILOS;

/**
 * El contador y su placa se apoyan en cuesta contra la pared de delante, que en cada caja está un poco más atrás. De los
 * dos, el ancho y el cuerpo de la letra. En las dos cajas de dentro no hay placa, y como quedan más lejos el contador es
 * mayor.
 */
const COMPARTEN = { grueso: 0.5, fondo: 2, hueco: 0.12 } as const;
const PLACA = [4.6, 1.34] as const;
const CONTADOR = { conPlaca: [4.35, 1.34], solo: [4.9, 1.44] } as const;
const apoyoDe = (cual: number): number => CAJA.fondo / 2 - cual * HOLGURA - PARED - 0.8;

/* ---- Una caja ---- */

/** El suelo y las cuatro paredes. Está abierta por arriba. */
function lasParedes(
  cual: number,
  izquierda: number,
  derecha: number,
  pieza: string,
  mas: Mas,
): readonly Solido[] {
  const suelo = cual * PARED;
  const fondo = CAJA.fondo - 2 * cual * HOLGURA;
  const [ancho, centro] = [derecha - izquierda, (derecha + izquierda) / 2];
  const pared = (lado: string, en: V3, mide: V3): Solido =>
    caja(`${lado}-${String(cual)}`, pieza, en, mide, 'carton', { tono: 0.12 * cual - 0.2, ...mas });
  return [
    pared('suelo', [centro, suelo, 0], [ancho, PARED, fondo]),
    ...[-1, 1].flatMap((lado) => [
      pared(
        lado < 0 ? 'izquierda' : 'derecha',
        [centro + (lado * (ancho - PARED)) / 2, suelo + PARED, 0],
        [PARED, CAJA.alto, fondo],
      ),
      pared(
        lado < 0 ? 'atras' : 'delante',
        [centro, suelo + PARED, (lado * (fondo - PARED)) / 2],
        [ancho - 2 * PARED, CAJA.alto, PARED],
      ),
    ]),
  ];
}

/** Un letrero en cuesta con lo que comparten los tres: el contador, el cerrojo o el turno. */
const loDeTodos = (
  id: string,
  pieza: string,
  dice: string,
  [x, cual]: readonly [x: number, cual: number],
  [ancho, cuerpo]: readonly [ancho: number, cuerpo: number],
  { material, tinta, ...mas }: Mas & Pick<Solido, 'material'> & { readonly tinta: 'tinta' | 'claro' },
): Solido =>
  enCuesta(
    caja(
      id,
      pieza,
      [x, sueloDe(cual) + 0.4, apoyoDe(cual)],
      [ancho, COMPARTEN.grueso, COMPARTEN.fondo],
      material,
      { impresos: [letra(dice, cuerpo, [0, 0], { letra: 'interfaz', tinta })], ...mas },
    ),
  );

/** A qué altura lleva su cartel un hilo. */
function alturaDe(dice: string, parado: boolean): number {
  if (dice === '') return 0;
  if (dice === 'acaba') return CARTEL.acaba;
  return parado ? CARTEL.tumbado : CARTEL.sube;
}

function laCaja({ cuenta, placa, loTiene, dicen, parados, luces }: Caja, cual: number): readonly Solido[] {
  const { id, nombre } = PROMESAS[cual] ?? PROMESAS[0];
  const luzDe = (que: Luz): number => (luces.includes(que) ? 1 : 0);
  const mas: Mas = { aparte: [0, cual * SALE, 0], turno: cual / PROMESAS.length };
  const x = centroDe(cual);
  const suelo = sueloDe(cual);
  // Con placa, el contador se corre a la derecha para dejarle sitio.
  const contador = CONTADOR[placa === null ? 'solo' : 'conPlaca'];
  const xCuenta = placa === null ? x : x + (PLACA[0] + COMPARTEN.hueco) / 2;
  const xPlaca = x - (CONTADOR.conPlaca[0] + COMPARTEN.hueco) / 2;
  return [
    ...lasParedes(cual, izquierdaDe(cual), DERECHA - cual * HOLGURA, id, mas),
    loDeTodos(`cuenta-${String(cual)}`, id, `cuenta ${String(cuenta)}`, [xCuenta, cual], contador, {
      ...{ material: 'resina', tinta: 'claro', luz: luzDe('cuenta') },
      ...mas,
    }),
    ...(placa === null
      ? []
      : [
          loDeTodos(`placa-${String(cual)}`, id, placa, [xPlaca, cual], PLACA, {
            ...{ material: cual === 0 ? 'oro' : 'papel', tinta: 'tinta', luz: luzDe('placa') },
            ...mas,
          }),
        ]),
    ...HILOS.flatMap((hilo): readonly Solido[] => {
      const suyo = `${hilo.toLowerCase()}-${String(cual)}`;
      const parado = parados.includes(hilo);
      const dice = dicen[hilo];
      const sitio: V3 = [x + hiloEn(hilo), suelo, Z.hilos];
      const sube = alturaDe(dice, parado);
      const tiene = loTiene === hilo;
      return [
        ...carrete(
          suyo,
          id,
          hilo,
          sitio,
          { ...CARRETE, cuerpo: 2.42, tumbado: parado },
          { ...(parado && { tono: -0.3 }), luz: luzDe(hilo), ...mas },
        ),
        ...(cual > 0
          ? []
          : flecha(
              `cordel-${suyo}`,
              id,
              // Tumbado, sale por debajo de su letra.
              [
                sitio[0],
                suelo + (parado ? 0.2 : 1.2),
                Z.hilos + (parado ? CARRETE.alto : CARRETE.ancho) / 2 - 0.1,
              ],
              [xPlaca + hiloEn(hilo) * 0.4, suelo + 1.75, apoyoDe(cual) - 1.65],
              { arco: 0.45, radio: 0.1, tendida: tiene },
              { luz: tiene ? luzDe('placa') : 0, ...mas },
            )),
        dePie(
          `cartel-${suyo}`,
          id,
          [sitio[0], suelo + sube, Z.carteles],
          [CARTEL.ancho, sube > 0 ? CARTEL.alto : 0.5, 0.2],
          'papel',
          {
            renglones: [dice],
            ...{ cuerpo: CARTEL.cuerpo, letra: 'interfaz', echada: 20 },
            luz: luzDe(hilo),
            ...mas,
          },
        ),
        caja(
          `palo-${suyo}`,
          id,
          [sitio[0], suelo, Z.carteles - 0.35],
          [0.2, sube > 0 ? sube + 0.4 : 0.3, 0.12],
          'aluminio',
          mas,
        ),
      ];
    }),
    dePie(`letrero-${String(cual)}`, id, [x - 0.15, 0, Z.letreros], [ASOMA - 0.3, 3.3, 0.3], 'papel', {
      renglones: nombre,
      ...{ cuerpo: 1.35, letra: 'interfaz', echada: 38 },
    }),
  ];
}

const solidosDe = ({ cajas }: Estado): readonly Solido[] => cajas.flatMap(laCaja);

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 38 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
