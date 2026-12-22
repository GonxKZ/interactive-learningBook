/** Lo que se puede señalar en la máquina: la cinta y sus casillas, la cabeza con su estado y las filas. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Ejecucion, Orden } from './maquina.ts';
import { BLANCO, escribirCinta, mirar, SE_PARA } from './maquina.ts';
import { conSigno, haciaDonde, loQueHay, loQueManda } from './palabras.ts';

/** Los nombres de pieza no llevan signos: a la izquierda de la 0 está `casilla-menos-1`. */
export const idDeCasilla = (casilla: number): string =>
  casilla < 0 ? `casilla-menos-${-casilla}` : `casilla-${casilla}`;
export const idDeFila = (fila: number): string => `tabla/fila-${fila}`;

/** El índice de la fila que se seguirá en el paso siguiente, o `null` si no hay ninguna. */
export function filaQueToca({ maquina, estado, cinta, cabeza, fin }: Ejecucion): number | null {
  if (fin !== null) return null;
  const leido = mirar(cinta, cabeza);
  const fila = maquina.tabla.findIndex((una) => una.estado === estado && una.lee === leido);
  return fila === -1 ? null : fila;
}

const suelta = (
  pieza: Omit<PiezaViva, 'padre' | 'partes' | 'relaciones'> & Partial<PiezaViva>,
): PiezaViva => ({ padre: null, partes: [], relaciones: [], ...pieza });

/** Las que se ven a cada lado de la cabeza, haya pasado por ellas o no. */
export const ALREDEDOR = 7;

/** La primera casilla que se ve y la última. */
export const aLaVista = ({ cinta, cabeza }: Ejecucion): readonly [number, number] => [
  Math.min(cinta.desde, cabeza - ALREDEDOR),
  Math.max(cinta.desde + cinta.celdas.length - 1, cabeza + ALREDEDOR),
];

function examinarCinta(ejecucion: Ejecucion): PiezaViva {
  const { cinta } = ejecucion;
  const cuantas = cinta.celdas.length;
  const [primera, ultima] = aLaVista(ejecucion);
  return suelta({
    id: 'cinta',
    nombre: 'La cinta',
    valor: `\`${escribirCinta(cinta).replaceAll(BLANCO, '_')}\``,
    explicacion: `${cuantas === 1 ? 'Se ha usado una casilla' : `Se han usado ${cuantas} casillas`} hasta ahora. A los dos lados sigue en blanco, tan larga como haga falta.`,
    categoria: 'ilustracion',
    partes: Array.from({ length: ultima - primera + 1 }, (_, lugar) => idDeCasilla(primera + lugar)),
  });
}

function examinarCasilla(ejecucion: Ejecucion, casilla: number): PiezaViva | null {
  const { cinta, cabeza } = ejecucion;
  const [primera, ultima] = aLaVista(ejecucion);
  if (casilla < primera || casilla > ultima) return null;
  const pisada = casilla >= cinta.desde && casilla < cinta.desde + cinta.celdas.length;
  const simbolo = mirar(cinta, casilla);
  const debajo = casilla === cabeza;
  return suelta({
    id: idDeCasilla(casilla),
    padre: 'cinta',
    nombre: `Casilla ${conSigno(casilla)}`,
    valor: simbolo === BLANCO ? 'en blanco' : simbolo,
    explicacion: debajo
      ? 'La cabeza está encima. Es la única casilla que la máquina ve ahora.'
      : pisada
        ? 'La cabeza no está aquí, y la máquina no sabe lo que hay hasta que pase por ella.'
        : 'La cabeza no ha pasado por aquí todavía.',
    partes: debajo ? ['cabeza'] : [],
  });
}

function examinarCabeza(ejecucion: Ejecucion): PiezaViva {
  const { cabeza, cinta, estado, fin } = ejecucion;
  const fila = filaQueToca(ejecucion);
  const donde = `Está sobre la casilla ${conSigno(cabeza)}, que ${loQueHay(mirar(cinta, cabeza))}.`;
  const luego =
    fin === null
      ? fila === null
        ? 'Ninguna fila dice qué hacer con eso.'
        : `Con el estado ${estado}, le toca la fila ${fila + 1}.`
      : fin.tipo === 'se-repite'
        ? 'Volverá a pasar por aquí una y otra vez.'
        : fin.porque === 'orden'
          ? 'Se ha parado porque se lo mandaba la última fila.'
          : 'Se ha parado porque ninguna fila dice qué hacer.';
  return suelta({
    id: 'cabeza',
    padre: idDeCasilla(cabeza),
    nombre: 'La cabeza',
    valor: `casilla ${conSigno(cabeza)}`,
    explicacion: `${donde} ${luego}`,
    partes: ['cabeza/estado'],
    relaciones:
      fila === null
        ? []
        : [
            {
              tipo: 'necesita',
              hacia: idDeFila(fila + 1),
              explicacion: 'Esa fila dice qué hacer con este estado y este símbolo.',
            },
          ],
  });
}

function examinarEstado({ estado }: Ejecucion): PiezaViva {
  return suelta({
    id: 'cabeza/estado',
    padre: 'cabeza',
    nombre: 'El estado',
    valor: estado === SE_PARA ? 'parada' : estado,
    explicacion: 'Es todo lo que la máquina recuerda sin mirar la cinta. Lo demás tiene que dejarlo escrito.',
    termino: 'estado',
  });
}

const escribirFila = (orden: Orden): string => {
  const simbolo = (uno: string): string => (uno === BLANCO ? 'nada' : uno);
  const sigue = orden.sigue === SE_PARA ? 'se para' : orden.sigue;
  return `${orden.estado}, ${simbolo(orden.lee)}: ${simbolo(orden.escribe)}, ${haciaDonde(orden)}, ${sigue}`;
};

function examinarFila(ejecucion: Ejecucion, fila: number): PiezaViva | null {
  const orden = ejecucion.maquina.tabla[fila - 1];
  if (orden === undefined) return null;
  const toca = filaQueToca(ejecucion) === fila - 1;
  return suelta({
    id: idDeFila(fila),
    padre: 'tabla',
    nombre: `Fila ${fila}`,
    valor: escribirFila(orden),
    explicacion: `En el estado ${orden.estado}, si la casilla ${loQueHay(orden.lee)}, ${loQueManda(orden, 'hace')}.${toca ? ' Es la que toca ahora.' : ''}`,
    relaciones: toca
      ? [{ tipo: 'controla', hacia: 'cabeza', explicacion: 'Dice qué escribe y hacia dónde va.' }]
      : [],
  });
}

function examinarTabla({ maquina: { tabla } }: Ejecucion): PiezaViva {
  return suelta({
    id: 'tabla',
    nombre: 'La tabla',
    valor: tabla.length === 1 ? '1 fila' : `${tabla.length} filas`,
    explicacion:
      'Una fila por cada estado y cada símbolo que se puede encontrar. No cambia mientras la máquina trabaja.',
    partes: tabla.map((_, lugar) => idDeFila(lugar + 1)),
  });
}

/** Cómo está una pieza, o `null` si ahora no existe. */
export function examinar(ejecucion: Ejecucion, id: string): PiezaViva | null {
  if (id === 'cinta') return examinarCinta(ejecucion);
  if (id === 'cabeza') return examinarCabeza(ejecucion);
  if (id === 'cabeza/estado') return examinarEstado(ejecucion);
  if (id === 'tabla') return examinarTabla(ejecucion);
  const [, menos, casilla] = /^casilla-(menos-)?(0|[1-9]\d*)$/u.exec(id) ?? [];
  if (casilla !== undefined) {
    // La 0 tiene un solo nombre.
    if (menos !== undefined && casilla === '0') return null;
    return examinarCasilla(ejecucion, menos === undefined ? Number(casilla) : -Number(casilla));
  }
  const fila = /^tabla\/fila-([1-9]\d*)$/u.exec(id)?.[1];
  return fila === undefined ? null : examinarFila(ejecucion, Number(fila));
}
