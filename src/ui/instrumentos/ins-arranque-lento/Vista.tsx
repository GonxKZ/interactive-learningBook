/**
 * Dos tiras: arriba el archivo, abajo el tiempo. Cada ráfaga es un trozo de las dos, unido por una banda. En el tiempo miden
 * todas lo mismo, una ida y vuelta, y en el archivo, cada una el doble que la anterior: las primeras tardan como las demás y
 * apenas traen nada.
 *
 * La tira del tiempo está siempre a la misma escala, la de quien empieza con un solo segmento, y debajo dice hasta dónde llega. Lo
 * que se tarda en abrir y en pedir sale cuando ya ha pasado.
 */
import {
  elReloj,
  elUltimo,
  enMs,
  enSegmentos,
  lasLlegadas,
  laVentana,
  loMasLargo,
  mesaDelArranque,
  NOMBRE_DE_ARCHIVO,
  NOMBRE_DE_LUGAR,
  yaTiene,
} from '#dominio/instrumentos/ins-arranque-lento/instrumento.ts';
import type { Configuracion, Estado, Suceso } from '#dominio/instrumentos/ins-arranque-lento/instrumento.ts';
import {
  ARCHIVOS,
  IDA_Y_VUELTA,
  INICIALES,
  LUGARES,
  segmentosDe,
  tardaEn,
  tramosDe,
} from '#dominio/instrumentos/ins-arranque-lento/rafagas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDelArranque>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/* — Con cuántos se empieza ————————————————————————————————————————————————————————— */

function LasIniciales({ estado, actuar, medio }: Con<'estado' | 'actuar' | 'medio'>) {
  return (
    <div className="rafagas-iniciales">
      <p>Segmentos en la primera ráfaga, y lo que se tarda</p>
      {INICIALES.map((inicial) => {
        const elegida = inicial === estado.inicial;
        return (
          <div key={inicial} data-puesta={elegida ? '' : undefined}>
            {medio === 'papel' ? (
              <span>{inicial}</span>
            ) : (
              <button
                type="button"
                aria-pressed={elegida}
                disabled={actuar === null}
                onClick={() => actuar?.({ tipo: 'inicial', inicial })}
              >
                {inicial}
              </button>
            )}
            <small>{enMs(tardaEn({ ...estado, inicial }))}</small>
          </div>
        );
      })}
    </div>
  );
}

/* — El cable ————————————————————————————————————————————————————————————————— */

function ElCable({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const ultimo = elUltimo(estado);
  const llegadas = lasLlegadas(estado).length;
  return (
    <div className="rafagas-cable">
      <span {...pieza('ventana')}>
        <small>{NOMBRE_DE_LUGAR[estado.lugar]}</small>
        <b>
          puede mandar <span data-valor>{laVentana(estado)}</span>
        </b>
      </span>
      <i data-lleva={ultimo?.que === 'rafaga' ? '' : undefined}>
        {ultimo?.que === 'rafaga' && <b>{ultimo.lleva}</b>}
      </i>
      <span {...pieza('viajes')}>
        <small>Nueva York</small>
        <b>
          <span data-valor>{llegadas}</span> {llegadas === 1 ? 'ráfaga' : 'ráfagas'}
        </b>
      </span>
    </div>
  );
}

/* — Las dos tiras ——————————————————————————————————————————————————————————————— */

interface Trozo {
  readonly orden: number;
  readonly lleva: number;
  /** De cien, en el archivo y en el tiempo. */
  readonly archivo: readonly [number, number];
  readonly tiempo: readonly [number, number];
}
/** Lo que ocupa cada ráfaga en las dos tiras. */
function trozosDe(estado: Estado): readonly Trozo[] {
  const segmentos = segmentosDe(estado.archivo);
  const escala = loMasLargo(estado);
  return lasLlegadas(estado).map(({ lleva, faltan, desde, hasta }, orden) => {
    const llevan = segmentos - faltan;
    return {
      orden,
      lleva,
      archivo: [(100 * (llevan - lleva)) / segmentos, (100 * llevan) / segmentos],
      tiempo: [(100 * desde) / escala, (100 * hasta) / escala],
    };
  });
}
const enLaTira = ([desde, hasta]: readonly [number, number]): Medidas => ({
  '--desde': `${desde}%`,
  '--ancho': `${hasta - desde}%`,
});
/** Lo que tiene que medir un trozo, de cien, para que quepa lo que lleva escrito. */
const CABE = 11.5;

function LasTiras({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const trozos = trozosDe(estado);
  const escala = loMasLargo(estado);
  const [abre, responde] = tramosDe(estado);
  const segmentos = segmentosDe(estado.archivo);
  const ultima = trozos.length - 1;
  /** Lo que se tarda en abrir la conexión y en pedir, de cien. */
  const abrir = (100 * (abre?.hasta ?? 0)) / escala;
  const pedir = estado.pasados < 2 ? 0 : (100 * (responde?.hasta ?? 0)) / escala - abrir;
  const antes: Medidas = { '--desde': '0%', '--ancho': `${abrir + pedir}%` };
  const abierto: Medidas = { '--parte': `${(100 * abrir) / (abrir + pedir)}%` };
  const reloj: Medidas = { '--desde': `${(100 * elReloj(estado)) / escala}%` };
  return (
    <div className="rafagas-tiras">
      <div {...pieza('archivo')}>
        <p>
          Archivo de {NOMBRE_DE_ARCHIVO[estado.archivo]}:{' '}
          <b data-valor>{`${yaTiene(estado)} de ${enSegmentos(segmentos)}`}</b>
        </p>
        <div className="rafagas-tira">
          {trozos.map(({ orden, lleva, archivo }) => (
            <i key={orden} style={enLaTira(archivo)} data-ultima={orden === ultima ? '' : undefined}>
              {archivo[1] - archivo[0] >= CABE && lleva}
            </i>
          ))}
        </div>
      </div>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {trozos.map(({ orden, archivo, tiempo }) => (
          <path
            key={orden}
            d={`M${archivo[0]} 0H${archivo[1]}L${tiempo[1]} 100H${tiempo[0]}Z`}
            data-ultima={orden === ultima ? '' : undefined}
          />
        ))}
      </svg>
      <div {...pieza('tiempo')}>
        <div className="rafagas-tira" data-tiempo="">
          {estado.pasados > 0 && (
            <span className="rafagas-antes" style={antes} {...pieza('antes')}>
              <i style={abierto}>{abrir >= CABE && 'abrir'}</i>
              {pedir > 0 && <i>{pedir >= CABE && 'pedir'}</i>}
            </span>
          )}
          {trozos.map(({ orden, tiempo }) => (
            <i key={orden} style={enLaTira(tiempo)} data-ultima={orden === ultima ? '' : undefined}>
              {tiempo[1] - tiempo[0] >= CABE && `${orden + 1}ª`}
            </i>
          ))}
          <i className="rafagas-aguja" style={reloj} data-actual="" />
        </div>
        <p>
          <b data-valor>{enMs(elReloj(estado))}</b>{' '}
          <span>ida y vuelta, {enMs(IDA_Y_VUELTA[estado.lugar])}</span>
          <span>hasta {enMs(escala)}</span>
        </p>
      </div>
    </div>
  );
}

const Vista = ({ estado, paso, pieza, actuar, medio }: Props) => (
  <Dibujo paso={paso}>
    <LasIniciales estado={estado} actuar={actuar} medio={medio} />
    <ElCable estado={estado} pieza={pieza} />
    <div className="rafagas-ancho banco__desliza">
      <LasTiras estado={estado} pieza={pieza} />
    </div>
  </Dibujo>
);

/** La ráfaga sale del servidor y cae en el archivo. */
const viajes = ({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] =>
    suceso.tipo === 'pasa' && suceso.tramo.que === 'rafaga'
      ? [{ desde: 'ventana', hacia: 'archivo', que: enSegmentos(suceso.tramo.lleva) }]
      : [],
  );

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    id: 'lugar',
    rotulo: 'Desde dónde',
    clase: 'elegir',
    opciones: LUGARES.map((lugar) => ({
      valor: lugar,
      rotulo: `${NOMBRE_DE_LUGAR[lugar]}, ${enMs(IDA_Y_VUELTA[lugar])}`,
    })),
    leer: ({ lugar }) => lugar,
    poner: (configuracion, valor) => ({
      ...configuracion,
      lugar: LUGARES.find((uno) => uno === valor) ?? configuracion.lugar,
    }),
  },
  {
    id: 'archivo',
    rotulo: 'El archivo',
    clase: 'elegir',
    opciones: ARCHIVOS.map((archivo) => ({ valor: archivo, rotulo: NOMBRE_DE_ARCHIVO[archivo] })),
    leer: ({ archivo }) => archivo,
    poner: (configuracion, valor) => ({
      ...configuracion,
      archivo: ARCHIVOS.find((uno) => uno === valor) ?? configuracion.archivo,
    }),
  },
];

export default registrarVista(mesaDelArranque, {
  Vista,
  viajes,
  ajustes,
  ajustables: ['sesenta-y-cuatro-kb'],
});
