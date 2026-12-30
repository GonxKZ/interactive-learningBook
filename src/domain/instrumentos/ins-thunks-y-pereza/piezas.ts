/** Las piezas: la cuenta que se está haciendo, las cajas con lo que tienen dentro, y lo que se ha gastado. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import type { Caja, Estado, Estrategia } from './maquina.ts';
import { cuentaDeCaja, escribirValor, laCuenta, nombreDeCaja } from './textos.ts';

export const idDeCaja = ({ id }: Pick<Caja, 'id'>): IdPieza => `caja-${id}`;

const FIJAS = ['cuenta', 'cajas', 'operaciones'] as const;
export const piezas = (): readonly IdPieza[] => FIJAS;
export const todasLasPiezas = ({ cajas }: Estado): readonly IdPieza[] => [...FIJAS, ...cajas.map(idDeCaja)];

/** Se ha empezado a calcular y todavía no ha acabado. */
export const seCalcula = ({ pila }: Estado, { id }: Pick<Caja, 'id'>): boolean =>
  pila.some((marco) => marco.tipo === 'guardar' && marco.caja === id);

const COMO_VA: Readonly<Record<Estrategia, string>> = {
  valor: 'Por valor, los argumentos se calculan antes de llamar, se usen o no.',
  nombre: 'Por nombre, un argumento se calcula cada vez que se usa, y no se apunta lo que ha dado.',
  necesidad: 'Por necesidad, un argumento se calcula la primera vez que se usa, y se guarda en su caja.',
};

function piezaDeCaja(estado: Estado, caja: Caja): PiezaViva {
  const { valor, entorno } = caja;
  const comun = {
    id: idDeCaja(caja),
    padre: 'cajas',
    nombre: `La caja \`${nombreDeCaja(caja)}\``,
    partes: [],
  };
  if (valor !== null)
    return {
      ...comun,
      valor: escribirValor(valor),
      explicacion:
        caja.nodo === null || estado.estrategia === 'valor'
          ? 'Tiene un valor. Ya no necesita a ninguna otra caja.'
          : 'Ya está calculada. Quien vuelva a pedirla la encuentra hecha, y las cajas que necesitaba se han soltado.',
      relaciones: [],
    };
  const dentro = [...new Set(Object.values(entorno))];
  const calculandose = seCalcula(estado, caja);
  return {
    ...comun,
    valor: `\`${cuentaDeCaja(estado, caja)}\`, ${calculandose ? 'calculándose' : 'sin hacer'}`,
    explicacion:
      dentro.length === 0
        ? 'Guarda una cuenta que nadie ha hecho todavía.'
        : 'Guarda una cuenta que nadie ha hecho todavía, y mientras tanto no se puede tirar ninguna de las cajas que necesita.',
    relaciones: dentro.map((id) => ({
      tipo: 'necesita',
      hacia: idDeCaja({ id }),
      explicacion: 'Sin ella no se podría calcular.',
    })),
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { cajas, maximo, operaciones, fallo, acabado, foco, estrategia } = estado;
  const suelta = { id, padre: null, relaciones: [] };
  if (id === 'cuenta') {
    const hecha = acabado && foco.tipo === 'valor';
    return {
      ...suelta,
      nombre: hecha ? 'El resultado' : 'Lo que se está calculando',
      valor: fallo ?? (hecha ? laCuenta(estado) : `\`${laCuenta(estado)}\``),
      explicacion: COMO_VA[estrategia],
      partes: [],
    };
  }
  if (id === 'cajas')
    return {
      ...suelta,
      nombre: 'Las cajas',
      valor: `${cajas.length === 0 ? 'ninguna' : cajas.length}, y ha llegado a haber ${maximo}`,
      explicacion:
        'Hay una por cada argumento que todavía puede hacer falta. En cuanto nadie la nombra, desaparece.',
      partes: cajas.map(idDeCaja),
    };
  if (id === 'operaciones')
    return {
      ...suelta,
      nombre: 'Operaciones hechas',
      valor: String(operaciones),
      explicacion: 'Cuentan las sumas, las restas, los productos, las divisiones y las comparaciones.',
      partes: [],
    };
  const caja = cajas.find((una) => idDeCaja(una) === id);
  return caja === undefined ? null : piezaDeCaja(estado, caja);
}
