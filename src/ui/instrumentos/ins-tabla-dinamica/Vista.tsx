/**
 * La tabla, como una hoja de cuadrícula en la que se van escribiendo los números. De cada casilla sale un trazo hasta
 * aquella de la que ha venido, y al final uno más grueso recorre los de la solución.
 */
import type { CSSProperties } from 'react';
import {
  mesaDeLaTabla,
  MOCHILA,
  NUMEROS,
  PALABRAS,
} from '#dominio/instrumentos/ins-tabla-dinamica/instrumento.ts';
import { TOPES } from '#dominio/instrumentos/ins-tabla-dinamica/motor.ts';
import type { Orden } from '#dominio/instrumentos/ins-tabla-dinamica/orden.ts';
import { escritas, examinar, idDe, recientes } from '#dominio/instrumentos/ins-tabla-dinamica/piezas.ts';
import type { Problema } from '#dominio/instrumentos/ins-tabla-dinamica/problemas.ts';
import { caminoDe } from '#dominio/instrumentos/ins-tabla-dinamica/problemas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { leerCosas, leerNumeros, leerPalabra } from './leer.ts';
import { cruza, trazo } from './trazo.ts';

type Props = PropsDeVista<typeof mesaDeLaTabla>;
type Medidas = CSSProperties & Readonly<Record<'--columnas' | '--filas', number>>;

function Trazos({ estado, relacion }: Pick<Props, 'estado' | 'relacion'>) {
  const { tabla, vuelta } = estado;
  const puestas = escritas(estado);
  const nuevas = new Set(recientes(estado));
  const camino = new Set(vuelta ? caminoDe(tabla) : []);
  return (
    <svg
      viewBox={`0 0 ${tabla.columnas.length} ${tabla.filas.length}`}
      preserveAspectRatio="none"
      className="rellenar__trazos"
      aria-hidden="true"
    >
      {tabla.casillas.map((casilla, lugar) => {
        const de = casilla.gana === null ? undefined : casilla.llegadas[casilla.gana]?.desde;
        const otra = de === undefined ? undefined : tabla.casillas[de];
        if (otra === undefined || de === undefined || !puestas.has(lugar)) return null;
        const delCamino = camino.has(lugar) && camino.has(de);
        // En la mochila, los que cruzan varias columnas se amontonan entre dos renglones. Se ven los que hacen falta.
        const sobra = cruza(otra, casilla) && !delCamino && !nuevas.has(lugar);
        return (
          <path
            key={lugar}
            d={trazo(otra, casilla)}
            data-camino={delCamino ? '' : undefined}
            data-sobra={sobra ? '' : undefined}
            {...relacion(idDe(casilla), idDe(otra))}
          />
        );
      })}
    </svg>
  );
}

/** Lo que se le perdona a la mochila en la revisión visual, y por qué. */
const UNA_POR_KILO =
  'permite-blanco-pequeno: son once columnas, una por kilo, y en un teléfono no caben más anchas; permite-blancos-juntos: van pegadas, como en una hoja de cuadrícula';

function Rejilla(props: Props) {
  const { estado, pieza } = props;
  const { tabla, vuelta } = estado;
  const puestas = escritas(estado);
  const nuevas = new Set(recientes(estado));
  const camino = new Set(vuelta ? caminoDe(tabla) : []);
  return (
    <div className="rellenar__hoja banco__desliza">
      <div
        className="rellenar__rejilla"
        data-auditoria={estado.problema.tipo === 'mochila' ? UNA_POR_KILO : undefined}
        {...pieza('tabla')}
      >
        {tabla.columnas.map((rotulo, columna) => (
          <span
            key={columna}
            className="rellenar__rotulo"
            style={{ gridArea: `1 / ${columna + 2}` }}
            aria-hidden="true"
          >
            {rotulo === 'nada' ? '' : rotulo}
          </span>
        ))}
        {tabla.filas.map((rotulo, fila) => (
          <span
            key={fila}
            className="rellenar__rotulo"
            data-de="fila"
            style={{ gridArea: `${fila + 2} / 1` }}
            aria-hidden="true"
          >
            {rotulo === 'nada' ? '' : rotulo}
          </span>
        ))}
        {tabla.casillas.map((casilla, lugar) => (
          <b
            key={lugar}
            className="rellenar__casilla"
            style={{ gridArea: `${casilla.fila + 2} / ${casilla.columna + 2}` }}
            data-dada={casilla.dada ? '' : undefined}
            data-vacia={puestas.has(lugar) ? undefined : ''}
            data-nueva={nuevas.has(lugar) ? '' : undefined}
            data-camino={camino.has(lugar) ? '' : undefined}
            {...pieza(idDe(casilla))}
          >
            {puestas.has(lugar) && <span data-valor>{casilla.valor}</span>}
          </b>
        ))}
        <Trazos {...props} />
      </div>
    </div>
  );
}

function Vista(props: Props) {
  const { estado, pieza } = props;
  const { tabla, problema } = estado;
  const medidas: Medidas = { '--columnas': tabla.columnas.length, '--filas': tabla.filas.length };
  return (
    <div className="rellenar" data-problema={problema.tipo} style={medidas}>
      <Rejilla {...props} />
      <div className="rellenar__pie">
        <p {...pieza('cuenta')}>
          <b data-valor>{examinar(estado, 'cuenta')?.valor}</b>
        </p>
        <p {...pieza('solucion')} data-vuelta={estado.vuelta ? '' : undefined}>
          Solución, <b data-valor>{examinar(estado, 'solucion')?.valor}</b>
        </p>
      </div>
    </div>
  );
}

const PROBLEMAS: Readonly<Record<Problema['tipo'], { readonly rotulo: string; readonly datos: Problema }>> = {
  edicion: { rotulo: 'De una palabra a otra', datos: PALABRAS },
  mochila: { rotulo: 'La mochila, con una cosa de cada', datos: MOCHILA },
  creciente: { rotulo: 'La subsecuencia creciente más larga', datos: NUMEROS },
};
const ORDENES: Readonly<Record<Orden, string>> = {
  filas: 'Por filas, de una en una',
  'a-la-vez': 'Todas las que se puedan a la vez',
  libreta: 'Preguntando y apuntando',
};

/** Los datos de cada problema. Si se está con otro, los que saldrían al cambiar a él. */
const palabras = ({ problema }: Props['configuracion']) =>
  problema.tipo === 'edicion' ? problema : PALABRAS;
const mochila = ({ problema }: Props['configuracion']) => (problema.tipo === 'mochila' ? problema : MOCHILA);
const numeros = ({ problema }: Props['configuracion']) =>
  problema.tipo === 'creciente' ? problema : NUMEROS;

const esProblema = (valor: string): valor is Problema['tipo'] => valor in PROBLEMAS;
const esOrden = (valor: string): valor is Orden => valor in ORDENES;

export default registrarVista(mesaDeLaTabla, {
  Vista,
  ajustables: ['libre'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'problema',
      rotulo: 'El problema',
      opciones: Object.entries(PROBLEMAS).map(([valor, { rotulo }]) => ({ valor, rotulo })),
      leer: ({ problema }) => problema.tipo,
      poner: (configuracion, valor) =>
        esProblema(valor) ? { ...configuracion, problema: PROBLEMAS[valor].datos } : configuracion,
    },
    {
      clase: 'elegir',
      id: 'orden',
      rotulo: 'En qué orden',
      opciones: Object.entries(ORDENES).map(([valor, rotulo]) => ({ valor, rotulo })),
      leer: ({ orden }) => orden,
      poner: (configuracion, valor) => (esOrden(valor) ? { ...configuracion, orden: valor } : configuracion),
    },
    {
      clase: 'texto',
      id: 'de',
      rotulo: 'De esta palabra',
      renglones: 1,
      disponible: ({ problema }) => problema.tipo === 'edicion',
      leer: (configuracion) => palabras(configuracion).de,
      poner: (configuracion, escrito) => {
        const de = leerPalabra(escrito);
        return typeof de === 'string'
          ? { ...configuracion, problema: { ...palabras(configuracion), de } }
          : de;
      },
    },
    {
      clase: 'texto',
      id: 'a',
      rotulo: 'A esta otra',
      renglones: 1,
      disponible: ({ problema }) => problema.tipo === 'edicion',
      leer: (configuracion) => palabras(configuracion).a,
      poner: (configuracion, escrito) => {
        const a = leerPalabra(escrito);
        return typeof a === 'string' ? { ...configuracion, problema: { ...palabras(configuracion), a } } : a;
      },
    },
    {
      clase: 'numero',
      id: 'cabe',
      rotulo: 'Los kilos que caben',
      minimo: 1,
      maximo: TOPES.cabe,
      escribir: (kilos) => `${kilos} kg`,
      disponible: ({ problema }) => problema.tipo === 'mochila',
      leer: (configuracion) => mochila(configuracion).cabe,
      poner: (configuracion, cabe) => ({
        ...configuracion,
        problema: { ...mochila(configuracion), cabe },
      }),
    },
    {
      clase: 'texto',
      id: 'cosas',
      rotulo: 'Las cosas, una por renglón',
      ayuda: 'Primero lo que pesa y después lo que vale, por ejemplo «6 30».',
      renglones: 5,
      disponible: ({ problema }) => problema.tipo === 'mochila',
      leer: (configuracion) =>
        mochila(configuracion)
          .cosas.map(({ pesa, vale }) => `${pesa} ${vale}`)
          .join('\n'),
      poner: (configuracion, escrito) => {
        const cosas = leerCosas(escrito);
        return 'error' in cosas
          ? cosas
          : { ...configuracion, problema: { ...mochila(configuracion), cosas } };
      },
    },
    {
      clase: 'texto',
      id: 'numeros',
      rotulo: 'Los números, separados por espacios',
      renglones: 1,
      disponible: ({ problema }) => problema.tipo === 'creciente',
      leer: (configuracion) => numeros(configuracion).numeros.join(' '),
      poner: (configuracion, escrito) => {
        const leidos = leerNumeros(escrito);
        return 'error' in leidos
          ? leidos
          : { ...configuracion, problema: { ...numeros(configuracion), numeros: leidos } };
      },
    },
  ],
});
