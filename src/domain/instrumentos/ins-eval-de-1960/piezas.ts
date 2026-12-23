/** Lo que se puede señalar: el programa, lo que está a medias, la lista de parejas y lo último que se ha calculado. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { comoExpresion } from './evaluador.ts';
import type { Nivel, Pareja, Valor } from './evaluador.ts';
import { escribir } from './expresion.ts';
import type { Estado } from './motor.ts';

const suelta = (
  pieza: Omit<PiezaViva, 'padre' | 'partes' | 'relaciones'> & Partial<PiezaViva>,
): PiezaViva => ({ padre: null, partes: [], relaciones: [], ...pieza });

export const enCodigo = (texto: string): string => `\`${texto}\``;

export const escribirValor = (valor: Valor): string => enCodigo(escribir(comoExpresion(valor)));

export const pilaDe = ({ historia, paso }: Estado): readonly Nivel[] =>
  historia.apuntes[paso - 1]?.pila ?? [];

/** La lista en la que se buscan los nombres ahora mismo. */
export const listaDe = (estado: Estado): Pareja | null => {
  const ahora = pilaDe(estado).at(-1);
  return ahora === undefined ? estado.historia.alEmpezar : ahora.lista;
};

export function* recorrer(desde: Pareja | null): Generator<Pareja> {
  for (let pareja = desde; pareja !== null; pareja = pareja.siguiente) yield pareja;
}

const parejaDe = (numero: number): IdPieza => `lista/pareja-${numero}`;
const nivelDe = (lugar: number): IdPieza => `pila/nivel-${lugar}`;

/** Todas las parejas que alguien sigue necesitando, aunque no estén en la lista de ahora. */
export function parejasVivas(estado: Estado): readonly Pareja[] {
  const vivas = new Map<number, Pareja>();
  const apuntar = (desde: Pareja | null): void => {
    for (const pareja of recorrer(desde)) {
      if (vivas.has(pareja.numero)) return;
      vivas.set(pareja.numero, pareja);
      if (pareja.valor.tipo === 'funarg') apuntar(pareja.valor.funarg.suya);
    }
  };
  apuntar(estado.historia.alEmpezar);
  for (const { lista } of pilaDe(estado)) apuntar(lista);
  return [...vivas.values()].sort((a, b) => a.numero - b.numero);
}

function explicarPareja(estado: Estado, pareja: Pareja): string {
  const alcanza = [...recorrer(listaDe(estado))].includes(pareja);
  const tapada = [...recorrer(pareja.siguiente)].find(({ nombre }) => nombre === pareja.nombre);
  const suya =
    pareja.valor.tipo === 'funarg' ? ' Es una función, y lleva la lista que había al escribirla.' : '';
  if (!alcanza) return `Ahora no se llega a ella, porque se está usando otra lista.${suya}`;
  return tapada === undefined
    ? `Es la única que se llama ${enCodigo(pareja.nombre)} de aquí para abajo.${suya}`
    : `Tapa a la ${tapada.numero}, que también se llama ${enCodigo(pareja.nombre)}. Quien busque desde arriba da antes con esta.${suya}`;
}

function examinarPareja(estado: Estado, numero: number): PiezaViva | null {
  const pareja = parejasVivas(estado).find((una) => una.numero === numero);
  if (pareja === undefined) return null;
  const { nombre, valor, siguiente } = pareja;
  const relaciones: RelacionViva[] = [];
  if (siguiente !== null)
    relaciones.push({
      tipo: 'apunta',
      hacia: parejaDe(siguiente.numero),
      explicacion: 'Si el nombre no es este, se mira en la siguiente.',
    });
  if (valor.tipo === 'funarg' && valor.funarg.suya !== null)
    relaciones.push({
      tipo: 'necesita',
      hacia: parejaDe(valor.funarg.suya.numero),
      explicacion: 'Al llamarla, los nombres se buscan a partir de aquí.',
    });
  return suelta({
    id: parejaDe(numero),
    padre: 'lista',
    nombre: `Pareja ${numero}, ${enCodigo(nombre)}`,
    valor: escribirValor(valor),
    explicacion: explicarPareja(estado, pareja),
    ...(valor.tipo === 'funarg' ? { termino: 'clausura' } : {}),
    relaciones,
  });
}

function examinarNivel(estado: Estado, lugar: number): PiezaViva | null {
  const pila = pilaDe(estado);
  const nivel = pila[lugar];
  if (nivel === undefined) return null;
  const relaciones: RelacionViva[] = [];
  if (nivel.lista !== null)
    relaciones.push({
      tipo: 'necesita',
      hacia: parejaDe(nivel.lista.numero),
      explicacion: 'Sus nombres se buscan a partir de esta pareja.',
    });
  if (lugar + 1 < pila.length)
    relaciones.push({
      tipo: 'espera',
      hacia: nivelDe(lugar + 1),
      explicacion: 'No puede seguir hasta saber cuánto vale.',
    });
  return suelta({
    id: nivelDe(lugar),
    padre: 'pila',
    nombre: `Cálculo ${lugar + 1}`,
    valor: enCodigo(escribir(nivel.expresion)),
    explicacion:
      lugar + 1 < pila.length
        ? 'Está parado, esperando a los de encima.'
        : 'Es lo que se está calculando ahora.',
    relaciones,
  });
}

/** Cómo está una pieza, o `null` si no existe. */
export function examinar(estado: Estado, id: string): PiezaViva | null {
  const numero = /^(?:pila\/nivel|lista\/pareja)-(0|[1-9]\d*)$/u.exec(id)?.[1];
  if (numero !== undefined)
    return id.startsWith('pila/')
      ? examinarNivel(estado, Number(numero))
      : examinarPareja(estado, Number(numero));
  const { programa, historia, paso } = estado;
  switch (id) {
    case 'programa':
      return suelta({
        id,
        nombre: 'El programa',
        valor: enCodigo(programa),
        explicacion: 'Una expresión S, como los datos. Para ejecutarla se le da a `eval`.',
        termino: 'expresion-s',
        relaciones: [{ tipo: 'alimenta', hacia: 'pila', explicacion: 'Lo primero que se calcula es él.' }],
      });
    case 'pila': {
      const pila = pilaDe(estado);
      return suelta({
        id,
        nombre: 'Lo que está a medias',
        valor: pila.length === 0 ? 'nada' : pila.length === 1 ? 'un cálculo' : `${pila.length} cálculos`,
        explicacion: 'Cada expresión que ha tenido que esperar a otra. La de más arriba es la de ahora.',
        partes: pila.map((_, lugar) => nivelDe(lugar)),
      });
    }
    case 'lista': {
      const primera = listaDe(estado);
      return suelta({
        id,
        nombre: 'La lista de parejas',
        ingles: 'association list',
        valor: primera === null ? 'vacía' : `empieza en la ${primera.numero}`,
        explicacion:
          'Cada pareja es un nombre con lo que vale. Para saber cuánto vale un nombre se baja desde la primera hasta dar con él.',
        partes: parejasVivas(estado).map((pareja) => parejaDe(pareja.numero)),
        relaciones:
          primera === null
            ? []
            : [
                {
                  tipo: 'apunta',
                  hacia: parejaDe(primera.numero),
                  explicacion: 'Las búsquedas de ahora empiezan aquí.',
                },
              ],
      });
    }
    case 'ultimo': {
      const ultimo = historia.apuntes[paso - 1]?.ultimo ?? null;
      return suelta({
        id,
        nombre: 'Lo último que se ha calculado',
        valor: ultimo === null ? 'nada todavía' : escribirValor(ultimo),
        explicacion: 'Se lo queda quien lo estuviera esperando.',
      });
    }
    default:
      return null;
  }
}

export const todas = (estado: Estado): readonly IdPieza[] => [
  'programa',
  'pila',
  'lista',
  'ultimo',
  ...pilaDe(estado).map((_, lugar) => nivelDe(lugar)),
  ...parejasVivas(estado).map((pareja) => parejaDe(pareja.numero)),
];
