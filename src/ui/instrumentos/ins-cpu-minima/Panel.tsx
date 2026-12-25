/**
 * Los seis mandos de la máquina. Los mueve la unidad de control, que es este panel. Sin ella los mueve el lector: cada
 * toque pasa un mando a su posición siguiente, y el último hueco es el pulso del reloj.
 */
import { Fragment } from 'react';
import type { Fase, Mandos } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import { MANDOS_SUELTOS } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import type { AtributosDePieza } from '../../laboratorio/vista.ts';
import type { Medidas } from '../ins-mesa-de-puertas/medidas.ts';
import { mandosDe } from './placa.ts';

interface Mando {
  readonly nombre: string;
  /** Lo que lleva escrito, en orden. La primera es estar suelto, y no se escribe. */
  readonly posiciones: readonly { readonly rotulo: string; readonly pone: Partial<Mandos> }[];
  readonly suelto: Partial<Mandos>;
}

const PANEL: readonly Mando[] = [
  {
    nombre: 'dirección',
    suelto: { direccion: null },
    posiciones: [
      { rotulo: 'contador', pone: { direccion: 'contador' } },
      { rotulo: 'orden', pone: { direccion: 'instruccion' } },
    ],
  },
  {
    nombre: 'memoria',
    suelto: { memoria: null },
    posiciones: [
      { rotulo: 'lee', pone: { memoria: 'lee' } },
      { rotulo: 'escribe', pone: { memoria: 'escribe' } },
    ],
  },
  {
    nombre: 'instrucción',
    suelto: { instruccion: false },
    posiciones: [{ rotulo: 'copia', pone: { instruccion: true } }],
  },
  { nombre: 'dato', suelto: { dato: false }, posiciones: [{ rotulo: 'copia', pone: { dato: true } }] },
  {
    nombre: 'ALU',
    suelto: { alu: null },
    posiciones: [
      { rotulo: 'suma', pone: { alu: 'suma' } },
      { rotulo: 'Y', pone: { alu: 'y' } },
      { rotulo: 'pasa', pone: { alu: 'pasa' } },
    ],
  },
  {
    nombre: 'contador',
    suelto: { contador: null },
    posiciones: [
      { rotulo: 'sube', pone: { contador: 'sube' } },
      { rotulo: 'salta', pone: { contador: 'salta' } },
    ],
  },
];

const estaPuesto = (mandos: Mandos, pone: Partial<Mandos>): boolean =>
  Object.entries(pone).every(([cual, valor]) =>
    Object.entries(mandos).some(([otro, suyo]) => otro === cual && suyo === valor),
  );

const FASES = ['buscar', 'preparar', 'ejecutar'] as const satisfies readonly Fase[];
const HACE: Readonly<Record<Fase, string>> = {
  buscar: 'busca la orden',
  preparar: 'mira qué pide',
  ejecutar: 'la ejecuta',
  parada: 'parada',
};

interface Props {
  readonly mandos: Mandos | null;
  readonly fase: Fase;
  readonly pieza: (id: string) => AtributosDePieza;
  readonly aMano: boolean;
  /** `null` si los mandos no son del lector, o si ahora no se puede tocar nada. */
  readonly mover: ((mandos: Mandos) => void) | null;
  readonly alPulsar: () => void;
}

function Hueco({ mando, mandos, mover }: { readonly mando: Mando } & Pick<Props, 'mandos' | 'mover'>) {
  const { nombre, posiciones, suelto } = mando;
  const actuales = mandos ?? MANDOS_SUELTOS;
  const puesta = posiciones.findIndex(({ pone }) => estaPuesto(actuales, pone));
  const { direccion } = actuales;
  const aDedo = nombre === 'dirección' && typeof direccion === 'number' ? `celda ${direccion}` : null;
  const medidas: Medidas = { '--largo': posiciones.map(({ rotulo }) => rotulo).join(' ').length };
  // Los espacios no se ven: son para quien lo oiga, que si no oiría una sola palabra.
  const dibujo = (
    <>
      <span className="cpu__mando-de">{nombre}</span>{' '}
      <span className="cpu__posiciones" style={aDedo === null ? medidas : undefined}>
        {aDedo === null ? (
          posiciones.map(({ rotulo }, lugar) => (
            <Fragment key={rotulo}>
              {lugar > 0 && ' '}
              <span data-puesta={lugar === puesta ? '' : undefined}>{rotulo}</span>
            </Fragment>
          ))
        ) : (
          <span data-puesta="">{aDedo}</span>
        )}
      </span>
    </>
  );
  const activo = puesta >= 0 || aDedo !== null ? '' : undefined;
  if (mover === null)
    return (
      <div className="cpu__mando" data-activo={activo}>
        {dibujo}
      </div>
    );
  return (
    <button
      type="button"
      className="cpu__mando"
      data-activo={activo}
      aria-label={
        aDedo === null
          ? `${[nombre, ...posiciones.map(({ rotulo }) => rotulo)].join(', ')}: está ${posiciones[puesta] === undefined ? 'suelto' : `en ${posiciones[puesta].rotulo}`}`
          : `${nombre}, ${aDedo}`
      }
      onClick={() => {
        mover({ ...actuales, ...((aDedo === null ? posiciones[puesta + 1]?.pone : undefined) ?? suelto) });
      }}
    >
      {dibujo}
    </button>
  );
}

export function Panel({ mandos, fase, pieza, aMano, mover, alPulsar }: Props) {
  const { x, y, ancho, alto } = mandosDe(aMano);
  const sitio: Medidas = { '--x': x, '--y': y, '--w': ancho, '--h': alto };
  const huecos = PANEL.map((mando) => (
    <Hueco key={mando.nombre} mando={mando} mandos={mandos} mover={mover} />
  ));
  if (!aMano)
    return (
      <div className="cpu__panel" style={sitio} {...pieza('control')}>
        {huecos}
        <div className="cpu__fase">
          <span className="cpu__pips" aria-hidden="true">
            {FASES.map((una) => (
              <span key={una} data-ahora={una === fase ? '' : undefined} />
            ))}
          </span>
          <span data-valor>{HACE[fase]}</span>
        </div>
      </div>
    );
  const reloj = (
    <>
      <Pulso />
      <span>un ciclo</span>
    </>
  );
  // Quien mueve los mandos es el lector, así que «control» es solo su sitio en el panel.
  return (
    <div className="cpu__panel" style={sitio}>
      {huecos}
      {mover === null ? (
        <div className="cpu__reloj">{reloj}</div>
      ) : (
        <button type="button" className="cpu__reloj" onClick={alPulsar}>
          {reloj}
        </button>
      )}
      <div className="cpu__mando" {...pieza('control')}>
        <span>control</span>
        <span data-valor>a mano</span>
      </div>
    </div>
  );
}

/** La subida del reloj: es entonces cuando los registros copian. */
function Pulso() {
  return (
    <svg className="cpu__pulso" viewBox="0 0 34 16" aria-hidden="true">
      <path d="M1 14H12V2H23V14H33" />
      <path d="M8.5 8.5 12 4.5 15.5 8.5" />
    </svg>
  );
}
