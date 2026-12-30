/**
 * El decisor y el programa, cada uno en su papel, y entre los dos la regla de los pasos. En ella se ve hasta dónde ha
 * mirado el decisor y dónde ha acabado el programa. Si es su contraria, un hilo sale de la línea en la que le pregunta.
 */
import type { CSSProperties } from 'react';
import type { Decisor, Programa } from '#dominio/instrumentos/ins-diagonal-contra-un-decisor/decisores.ts';
import { contrariaDe } from '#dominio/instrumentos/ins-diagonal-contra-un-decisor/decisores.ts';
import { mesaDeLaDiagonal } from '#dominio/instrumentos/ins-diagonal-contra-un-decisor/instrumento.ts';
import { cambiarDecisor, TOPE } from '#dominio/instrumentos/ins-diagonal-contra-un-decisor/motor.ts';
import {
  dondeSeQueda,
  enPalabras,
  lineasDe,
  nombreDeDecisor,
  tantosPasos,
} from '#dominio/instrumentos/ins-diagonal-contra-un-decisor/texto.ts';
import { mismoDato } from '#dominio/laboratorios/nucleo/datos.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { Molde } from '../../laboratorio/Molde.tsx';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { enLaRegla, MARCAS } from './regla.ts';

type Props = PropsDeVista<typeof mesaDeLaDiagonal>;
type Medidas<Cual extends `--${string}`> = CSSProperties & Readonly<Record<Cual, number>>;

const preguntaPorSiMisma = ({ decisor, programa }: Props['estado']): boolean =>
  programa.tipo === 'contraria' && mismoDato(programa.de, decisor);

/** Los espacios con los que empieza una línea, que aquí son un margen. En un papel estrecho es menor. */
const sangriaDe = (codigo: string): Medidas<'--sangria'> => ({
  '--sangria': codigo.length - codigo.trimStart().length,
});

function Listado({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { programa, juicio, vistos } = estado;
  const ultima = vistos >= 2 ? dondeSeQueda(programa, juicio.deVerdad) : null;
  return (
    <pre className="diagonal__programa banco__desliza" {...pieza('programa')}>
      {lineasDe(programa).map(({ codigo }, lugar) => (
        <code
          key={codigo}
          style={sangriaDe(codigo)}
          data-aqui={ultima === lugar + 1 ? '' : undefined}
          {...pieza(`programa/linea-${lugar + 1}`)}
        >
          {codigo.trimStart()}
        </code>
      ))}
    </pre>
  );
}

/** Una barra de la regla. Si no tiene final se sale por la derecha con la punta abierta. */
function Barra({
  de,
  pasos,
}: {
  readonly de: 'decisor' | 'programa';
  readonly pasos: number | 'sin-fin' | null;
}) {
  if (pasos === null) return <div className="diagonal__barra" data-de={de} data-vacia="" />;
  const medidas: Medidas<'--hasta'> = { '--hasta': pasos === 'sin-fin' ? 1 : enLaRegla(pasos) };
  return (
    <div
      className="diagonal__barra"
      data-de={de}
      data-sin-fin={pasos === 'sin-fin' ? '' : undefined}
      style={medidas}
    />
  );
}

function Regla({ estado: { juicio, vistos } }: Pick<Props, 'estado'>) {
  const { respuesta, deVerdad } = juicio;
  return (
    <div className="diagonal__regla" aria-hidden="true">
      <Barra de="decisor" pasos={vistos < 1 ? null : (respuesta?.pasos ?? 'sin-fin')} />
      <i className="diagonal__raya" />
      <div className="diagonal__marcas">
        {MARCAS.map((pasos, lugar) => (
          <span key={pasos} data-larga={lugar % 3 === 0 ? '' : undefined}>
            {lugar % 3 === 0 && numeroEscrito(pasos)}
          </span>
        ))}
      </div>
      <Barra
        de="programa"
        pasos={vistos < 2 ? null : deVerdad.tipo === 'se-para' ? deVerdad.pasos : 'sin-fin'}
      />
    </div>
  );
}

/** Lo más largo que puede salir en un sitio. Lo ocupa siempre, y al cambiar de paso no se mueve lo de debajo. */
function Sitio({ de }: { readonly de: readonly string[] }) {
  return (
    <span className="apilado__moldes" aria-hidden="true">
      {de.map((texto) => (
        <b key={texto}>
          <Molde texto={texto} />
        </b>
      ))}
    </span>
  );
}

/** Lo que ha dicho y lo que ha pasado, uno al lado del otro, y el signo que los compara. */
function Careo({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { juicio, vistos } = estado;
  const { respuesta, deVerdad, veredicto } = juicio;
  const dice = vistos < 1 ? 'todavía nada' : respuesta === null ? 'nada' : enPalabras(respuesta.respuesta);
  const hace =
    vistos < 2
      ? 'sin ejecutar'
      : deVerdad.tipo === 'se-para'
        ? `se para en ${tantosPasos(deVerdad.pasos)}`
        : 'no se para';
  return (
    <div className="diagonal__careo">
      <p>
        El decisor dice{' '}
        <span className="apilado">
          <b data-valor {...pieza('respuesta')}>
            {dice}
          </b>
          <Sitio de={['todavía nada', 'no se para']} />
        </span>
      </p>
      <svg
        viewBox="0 0 40 24"
        className="diagonal__signo"
        aria-hidden="true"
        data-vistos={vistos >= 3 ? '' : undefined}
      >
        <path
          d="M8 9C15 8.4 24 9.4 32 8.8M8 16C15 15.4 24 16.4 32 15.8"
          {...relacion('veredicto', 'respuesta')}
        />
        {veredicto !== 'acierta' && <path d="M25 2.6C21 9 18.4 14.4 15 21.6" />}
      </svg>
      <p>
        El programa{' '}
        <span className="apilado">
          <b data-valor {...pieza('ejecucion')}>
            {hace}
          </b>
          <Sitio de={['sin ejecutar', `se para en ${tantosPasos(TOPE + 2)}`]} />
        </span>
      </p>
      <p className="diagonal__veredicto" data-veredicto={vistos >= 3 ? veredicto : undefined}>
        El decisor{' '}
        <b data-valor {...pieza('veredicto')}>
          {vistos < 3 ? 'sin comparar' : veredicto === 'no-contesta' ? 'no contesta' : veredicto}
        </b>
      </p>
    </div>
  );
}

function Vista(props: Props) {
  const { estado, pieza, relacion } = props;
  return (
    <div className="diagonal banco__desliza">
      <div className="apilado diagonal__titulo">
        <div className="diagonal__decisor">
          <p>
            El decisor{' '}
            <b data-valor {...pieza('decisor')}>
              {nombreDeDecisor(estado.decisor)}
            </b>
          </p>
          {preguntaPorSiMisma(estado) && (
            <div className="diagonal__hilo" aria-hidden="true">
              <svg viewBox="0 0 24 64" preserveAspectRatio="none">
                <path d="M3 63.4C26 62 28 1.6 2 0.6H-900" {...relacion('programa', 'decisor')} />
              </svg>
            </div>
          )}
        </div>
        {/* El nombre más largo, con el sitio del hilo. */}
        <div className="apilado__moldes diagonal__decisor" aria-hidden="true">
          <p>
            <Molde texto={`El decisor ${nombreDeDecisor({ tipo: 'siempre-no' })}`} />
          </p>
          <div className="diagonal__hilo" />
        </div>
      </div>
      <Listado {...props} />
      <Regla {...props} />
      <Careo {...props} />
    </div>
  );
}

const DECISORES: Readonly<
  Record<Decisor['tipo'], { readonly rotulo: string; readonly crear: () => Decisor }>
> = {
  'siempre-si': { rotulo: 'Decir siempre que se para', crear: () => ({ tipo: 'siempre-si' }) },
  'siempre-no': { rotulo: 'Decir siempre que no se para', crear: () => ({ tipo: 'siempre-no' }) },
  limite: { rotulo: 'Esperar unos pasos', crear: () => ({ tipo: 'limite', pasos: 1000 }) },
  repeticion: { rotulo: 'Buscar repeticiones', crear: () => ({ tipo: 'repeticion' }) },
};
const cuentaHasta = (hasta: number): Programa => ({ tipo: 'cuenta', hasta });
const PROGRAMAS: Readonly<
  Record<Programa['tipo'], { readonly rotulo: string; readonly crear: (decisor: Decisor) => Programa }>
> = {
  contraria: { rotulo: 'La contraria de este decisor', crear: contrariaDe },
  cuenta: { rotulo: 'Cuenta y se para', crear: () => cuentaHasta(10) },
  'da-vueltas': { rotulo: 'Da vueltas sin hacer nada', crear: () => ({ tipo: 'da-vueltas' }) },
  'cuenta-sin-fin': { rotulo: 'Cuenta sin fin', crear: () => ({ tipo: 'cuenta-sin-fin' }) },
};
const esDecisor = (valor: string): valor is Decisor['tipo'] => valor in DECISORES;
const esPrograma = (valor: string): valor is Programa['tipo'] => valor in PROGRAMAS;

/** El número escrito, o lo que está mal en él. */
const leerPasos = (escrito: string, minimo: number): number | { readonly error: string } => {
  const numero = Number(escrito.replaceAll(/[\s\u202f]/gu, ''));
  return /^[\d\s\u202f]+$/u.test(escrito) && numero >= minimo && numero <= TOPE
    ? numero
    : { error: `Escribe un número de ${minimo} a ${numeroEscrito(TOPE)}.` };
};

export default registrarVista(mesaDeLaDiagonal, {
  Vista,
  viajes: ({ sucesos }) =>
    sucesos.flatMap((suceso) => {
      if (suceso.tipo === 'contesta' && suceso.respuesta !== null) {
        return [{ desde: 'decisor', hacia: 'respuesta', que: enPalabras(suceso.respuesta.respuesta) }];
      }
      return suceso.tipo === 'hace'
        ? [
            {
              desde: 'programa',
              hacia: 'ejecucion',
              que: suceso.resultado.tipo === 'se-para' ? tantosPasos(suceso.resultado.pasos) : 'sigue',
            },
          ]
        : [];
    }),
  ajustables: ['elige-decisor', 'mil-pasos'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'decisor',
      rotulo: 'El decisor decide así',
      opciones: Object.entries(DECISORES).map(([valor, { rotulo }]) => ({ valor, rotulo })),
      leer: ({ decisor }) => decisor.tipo,
      poner: (configuracion, valor) =>
        esDecisor(valor) ? cambiarDecisor(configuracion, DECISORES[valor].crear()) : configuracion,
    },
    {
      clase: 'texto',
      id: 'limite',
      rotulo: 'Los pasos que espera',
      renglones: 1,
      disponible: ({ decisor }) => decisor.tipo === 'limite',
      leer: ({ decisor }) => (decisor.tipo === 'limite' ? numeroEscrito(decisor.pasos) : ''),
      poner: (configuracion, escrito) => {
        if (configuracion.decisor.tipo !== 'limite') return configuracion;
        const pasos = leerPasos(escrito, 1);
        return typeof pasos === 'number' ? cambiarDecisor(configuracion, { tipo: 'limite', pasos }) : pasos;
      },
    },
    {
      clase: 'elegir',
      id: 'programa',
      rotulo: 'El programa',
      opciones: Object.entries(PROGRAMAS).map(([valor, { rotulo }]) => ({ valor, rotulo })),
      leer: ({ programa }) => programa.tipo,
      poner: (configuracion, valor) =>
        esPrograma(valor)
          ? { ...configuracion, programa: PROGRAMAS[valor].crear(configuracion.decisor) }
          : configuracion,
    },
    {
      clase: 'texto',
      id: 'hasta',
      rotulo: 'Hasta cuánto cuenta',
      renglones: 1,
      disponible: ({ programa }) => programa.tipo === 'cuenta',
      leer: ({ programa }) => (programa.tipo === 'cuenta' ? numeroEscrito(programa.hasta) : ''),
      poner: (configuracion, escrito) => {
        if (configuracion.programa.tipo !== 'cuenta') return configuracion;
        const hasta = leerPasos(escrito, 0);
        return typeof hasta === 'number' ? { ...configuracion, programa: cuentaHasta(hasta) } : hasta;
      },
    },
  ],
});
