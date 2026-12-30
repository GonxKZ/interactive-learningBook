/**
 * Un corte del terreno. Cada operador es un pilar tan alto como la fuerza con la que atrae, y el agua llega hasta lo que
 * pide la llamada que está leyendo. Las llamadas de más afuera se quedan a la izquierda, cada una con su nivel. Debajo
 * están las fichas, y de ellas cuelgan los nodos: el último, que es el de fuera, es el que queda más abajo.
 */
import { conOtroNo, mesaDePratt } from '#dominio/instrumentos/ins-pratt-de-l/instrumento.ts';
import { analizarExpresion, FUERZAS_DE_L, partirEnFichas } from '#dominio/lenguaje-l/index.ts';
import type { AccionDeGuion, ConfiguracionDePratt, TablaDeFuerzas } from '#dominio/lenguaje-l/index.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import { loMasLargo } from '../formas/comun.ts';
import type { Medidas } from '../formas/comun.ts';
import { colgar, fuerzasDe } from './perfil.ts';
import type { Colgado } from './perfil.ts';

type Props = PropsDeVista<typeof mesaDePratt>;
type Mostrado = Pick<Props, 'estado' | 'pieza'>;

/** Dónde va cada cosa en la cuadrícula. La primera columna es la de los rótulos. */
const FILA = { pide: 1, corte: 2, fichas: 3, nodos: 4 } as const;
const enColumna = (lugar: number): number => lugar + 2;

/** Lo que pide cada llamada abierta, desde la ficha con la que empezó hasta donde empieza la siguiente. */
function Llamadas({ estado: { vista }, pieza }: Mostrado) {
  const { pila, fichas } = vista;
  const hasta = (nivel: number): number => pila[nivel + 1]?.desde ?? fichas.length;
  return (
    <>
      <p className="pratt__pide" {...pieza('pila')}>
        <span>Pide</span>
        {pila.map(({ numero, desde, minimo }, nivel) => (
          <span
            key={numero}
            className="pratt__llamada"
            data-trabaja={nivel === pila.length - 1 ? '' : undefined}
            style={{ gridColumn: `${enColumna(desde)} / ${enColumna(hasta(nivel))}` }}
            {...pieza(`regla-${numero}`)}
          >
            <b data-valor>{minimo ?? 0}</b>
          </span>
        ))}
      </p>
      {pila.map(({ numero, desde, minimo }, nivel) => {
        const agua: Medidas = { '--fuerza': minimo ?? 0 };
        return (
          <i
            key={numero}
            className="pratt__agua"
            data-trabaja={nivel === pila.length - 1 ? '' : undefined}
            style={{
              ...agua,
              gridColumn: `${enColumna(desde)} / ${enColumna(hasta(nivel))}`,
              gridRow: FILA.corte,
            }}
          />
        );
      })}
    </>
  );
}

/** Las fichas, y encima de cada operador, su pilar. */
function Fichas({ estado: { guion, vista }, pieza }: Mostrado) {
  const { fichas, lugar, comparacion, pila } = vista;
  const fuerzas = fuerzasDe(guion);
  /** Hasta dónde llega el agua en una ficha: lo que pide la última llamada que empezó antes de ella. */
  const nivelEn = (i: number): number => pila.findLast(({ desde }) => desde <= i)?.minimo ?? 0;
  return fichas.map(({ escrita }, i) => {
    const fuerza = fuerzas.get(i);
    const alto: Medidas = { '--fuerza': fuerza ?? 0 };
    return (
      <span
        key={i}
        className="pratt__ficha"
        data-leida={i < lugar ? '' : undefined}
        data-actual={i === lugar ? '' : undefined}
        data-entra={i === lugar && comparacion !== null ? (comparacion.entra ? 'si' : 'no') : undefined}
        style={{ ...alto, gridColumn: enColumna(i), gridRow: `${FILA.corte} / ${FILA.nodos}` }}
        {...pieza(`ficha-${i}`)}
      >
        {fuerza !== undefined && (
          <i data-cubierto={fuerza < nivelEn(i) ? '' : undefined}>
            <small>{fuerza}</small>
          </i>
        )}
        <code data-valor>{i === fichas.length - 1 ? 'fin' : escrita.replaceAll('`', '')}</code>
      </span>
    );
  });
}

/** Los nodos hechos, cada uno debajo de la ficha que lo nombra, y la rama que lo une con el que lo contiene. */
function Nodos({ estado, colgados, pieza }: Mostrado & { readonly colgados: readonly Colgado[] }) {
  const { guion, hechos, vista } = estado;
  const ultimo = guion[hechos - 1]?.tipo === 'nodo' ? vista.nodos.at(-1)?.id : undefined;
  const hechosYa = new Set(vista.nodos.map(({ id }) => id));
  const porId = new Map(colgados.map((uno) => [uno.nodo.id, uno]));
  return colgados.flatMap((uno) => {
    const { nodo, columna, renglon } = uno;
    if (!hechosYa.has(nodo.id)) return [];
    const ramas = nodo.hijos.flatMap(({ nodo: cual }) => {
      const hijo = porId.get(cual);
      if (hijo === undefined) return [];
      const [izquierda, derecha] = [Math.min(hijo.columna, columna), Math.max(hijo.columna, columna)];
      return [
        <i
          key={`rama-${cual}`}
          className="pratt__rama"
          data-lado={hijo.columna < columna ? 'izquierda' : 'derecha'}
          data-ultima={nodo.id === ultimo ? '' : undefined}
          style={{
            gridColumn: `${enColumna(izquierda)} / ${enColumna(derecha) + 1}`,
            gridRow: `${FILA.nodos + hijo.renglon} / ${FILA.nodos + renglon + 1}`,
          }}
        />,
      ];
    });
    return [
      ...ramas,
      <span
        key={nodo.id}
        className="pratt__nodo"
        data-ultima={nodo.id === ultimo ? '' : undefined}
        style={{ gridColumn: enColumna(columna), gridRow: FILA.nodos + renglon }}
        {...pieza(`nodo-${nodo.id}`)}
      >
        <code data-valor>{nodo.rotulo}</code>
      </span>,
    ];
  });
}

function Vista({ estado, pieza, medio }: Props) {
  const { guion, vista } = estado;
  const { texto, fichas } = vista;
  const colgados = colgar(
    texto,
    fichas,
    guion.flatMap((suceso) => (suceso.tipo === 'nodo' ? [suceso.nodo] : [])),
  );
  const medidas: Medidas = {
    '--columnas': fichas.length,
    '--letras': loMasLargo(fichas.slice(0, -1).map(({ escrita }) => escrita.replaceAll('`', ''))),
    '--renglones': 1 + Math.max(0, ...colgados.map(({ renglon }) => renglon)),
  };
  return (
    <div className="pratt banco__desliza" data-en-papel={medio === 'papel' ? '' : undefined}>
      <div className="pratt__terreno" style={medidas}>
        <Llamadas estado={estado} pieza={pieza} />
        <span className="pratt__rotulo">Atrae</span>
        <Fichas estado={estado} pieza={pieza} />
        <Nodos estado={estado} colgados={colgados} pieza={pieza} />
      </div>
    </div>
  );
}

/** Lo que cabe en la página sin que haya que correrla. */
const CABEN = { fichas: 16, letras: 8 } as const;

function revisar(fuente: string): string | null {
  const lexico = partirEnFichas(fuente);
  const [error] = [...lexico.errores, ...analizarExpresion(lexico).errores];
  if (error !== undefined) return error.mensaje;
  if (lexico.fichas.length > CABEN.fichas + 1)
    return `Tiene que ser más corta, de ${CABEN.fichas} fichas como mucho.`;
  return lexico.fichas.some(({ lexema }) => lexema.length > CABEN.letras)
    ? `Los nombres y los textos, de ${CABEN.letras} letras como mucho.`
    : null;
}

const fuerzasEn = ({ fuerzas = FUERZAS_DE_L }: ConfiguracionDePratt): TablaDeFuerzas => fuerzas;
const lleva = (fuente: string, cual: string): boolean =>
  partirEnFichas(fuente).fichas.some(({ lexema }) => lexema === cual);

const AJUSTES: readonly Ajuste<ConfiguracionDePratt>[] = [
  {
    id: 'expresion',
    clase: 'texto',
    rotulo: 'La expresión',
    renglones: 1,
    leer: ({ fuente }) => fuente,
    poner: (con, valor) => {
      const fuente = valor.trim();
      const error = revisar(fuente);
      return error === null ? { ...con, fuente } : { error };
    },
  },
  {
    id: 'no',
    clase: 'numero',
    rotulo: 'Lo que atrae el `no`',
    disponible: ({ fuente }) => lleva(fuente, 'no'),
    minimo: 5,
    maximo: 95,
    salto: 5,
    leer: (con) => fuerzasEn(con).prefijos.no,
    poner: (con, valor) => ({ ...con, fuerzas: conOtroNo(valor, fuerzasEn(con)) }),
  },
  {
    id: 'juntar',
    clase: 'elegir',
    rotulo: 'Hacia dónde se agrupa `++`',
    disponible: ({ fuente }) => lleva(fuente, '++'),
    opciones: [
      { valor: 'izquierda', rotulo: 'Por la izquierda' },
      { valor: 'derecha', rotulo: 'Por la derecha' },
    ],
    leer: (con) => (fuerzasEn(con).infijos['++'].asociatividad === 'derecha' ? 'derecha' : 'izquierda'),
    poner: (con, valor) => {
      const { infijos, prefijos } = fuerzasEn(con);
      const asociatividad = valor === 'derecha' ? 'derecha' : 'izquierda';
      return {
        ...con,
        fuerzas: { prefijos, infijos: { ...infijos, '++': { ...infijos['++'], asociatividad } } },
      };
    },
  },
];

export default registrarVista(mesaDePratt, {
  Vista,
  ajustes: AJUSTES,
  ajustables: ['no-a-igual-b', 'juntar-textos'],
  acciones: ({ vista }): readonly AccionDeGuion[] => (vista.pila.length > 0 ? ['salir'] : []),
});
