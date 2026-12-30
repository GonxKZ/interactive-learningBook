/**
 * En la hilera, el cable va arriba y es el mismo para los tres protocolos. Debajo hay una fila por protocolo con las tres fotos,
 * que se van viendo de arriba abajo según se entregan sus trozos. Uno que ha llegado y espera a otro está, pero rayado.
 *
 * En la carrera, cada conexión es una raya tan larga como su ventana. Hay seis cortas y una sola que lo lleva todo, y cuando se
 * pierde algo la suya se parte por la mitad. Las dos barras de debajo son lo que ya tiene cada navegador.
 */
import type { ReactNode } from 'react';
import {
  haAcabado,
  MEDIANAS,
  PERDIDAS,
  RECURSOS,
  TAMANOS,
  yaTiene,
} from '#dominio/instrumentos/ins-intercalar-flujos/carrera.ts';
import type { Conexion, Corredor, Tamano } from '#dominio/instrumentos/ins-intercalar-flujos/carrera.ts';
import {
  comoEsta,
  cuantosEsperan,
  elQueSale,
  FOTOS,
  PROTOCOLOS,
  TROZOS,
} from '#dominio/instrumentos/ins-intercalar-flujos/hilera.ts';
import type { Foto, Hilera, Protocolo } from '#dominio/instrumentos/ins-intercalar-flujos/hilera.ts';
import {
  enTantos,
  enTrozo,
  haTerminado,
  mesaDeLosFlujos,
  NOMBRE_DE_PROTOCOLO,
  trozosDe,
} from '#dominio/instrumentos/ins-intercalar-flujos/instrumento.ts';
import type {
  Configuracion,
  EnCarrera,
  EnHilera,
} from '#dominio/instrumentos/ins-intercalar-flujos/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeLosFlujos>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/* — La hilera ————————————————————————————————————————————————————————————————— */

/** Los momentos que caben en el cable. Si hay más, se ven los últimos. */
const EN_EL_CABLE = 13;

function ElCable({ estado: { hilera }, pieza }: { readonly estado: EnHilera } & Con<'pieza'>) {
  const { cable, siguiente } = hilera;
  const desde = Math.max(0, cable.length - EN_EL_CABLE);
  const vistos = cable.slice(desde);
  const quedan = Array.from({ length: TROZOS - siguiente }, (_, i) => siguiente + i).slice(
    0,
    EN_EL_CABLE - vistos.length,
  );
  return (
    <div className="flujos-cable" {...pieza('cable')}>
      {vistos.map((paso, i) => {
        const ultimo = i === vistos.length - 1;
        return (
          <span
            key={desde + i}
            data-foto={paso === null ? undefined : (enTrozo(paso.trozo)[0] ?? '').toLowerCase()}
            data-perdido={paso?.llega === false ? '' : undefined}
            data-repetido={paso?.repetido === true ? '' : undefined}
            data-callado={paso === null ? '' : undefined}
            data-ultimo={ultimo ? '' : undefined}
            data-actual={ultimo ? '' : undefined}
          >
            {paso === null ? '·' : enTrozo(paso.trozo)}
          </span>
        );
      })}
      {quedan.map((trozo) => (
        <span key={`queda-${trozo}`} data-falta="">
          {enTrozo(trozo)}
        </span>
      ))}
    </div>
  );
}

/** Lo que se ve en cada foto, en un cuadro de cuarenta por treinta y dos. */
const FOTO: Readonly<Record<Foto, ReactNode>> = {
  a: (
    <>
      <circle cx="30" cy="8" r="4" />
      <path d="M0 32L12 12L20 24L27 15L40 32Z" />
    </>
  ),
  b: (
    <>
      <path d="M6 16L20 4L34 16Z" />
      <path d="M10 18H30V32H23V24H17V32H10Z" />
    </>
  ),
  c: (
    <>
      <circle cx="20" cy="12" r="10" />
      <path d="M18 21H22V32H18Z" />
    </>
  ),
};

function UnaFoto({
  hilera,
  protocolo,
  foto,
  pieza,
}: { readonly hilera: Hilera; readonly protocolo: Protocolo; readonly foto: Foto } & Con<'pieza'>) {
  const trozos = trozosDe(foto);
  const como = trozos.map((trozo) => comoEsta(hilera, protocolo, trozo));
  /** Lo que falta por debajo. */
  const tapado = 1 - como.filter((uno) => uno === 'entregado').length / trozos.length;
  const hastaDonde: Medidas = { '--tapado': `${100 * tapado}%` };
  return (
    <span className="flujos-foto" data-foto={foto} {...pieza(`${protocolo}/${foto}`)}>
      <svg viewBox="0 0 40 32" preserveAspectRatio="none" style={hastaDonde} aria-hidden="true">
        <rect className="flujos-cielo" width="40" height="32" />
        {FOTO[foto]}
      </svg>
      {como.map((uno, i) =>
        uno === 'espera' ? (
          <i key={trozos[i]} style={{ insetBlockStart: `${(100 * i) / trozos.length}%` }} />
        ) : null,
      )}
    </span>
  );
}

const CONEXIONES: Readonly<Record<Protocolo, string>> = {
  http1: '3 conexiones',
  http2: '1 conexión',
  http3: '1 conexión',
};

function UnProtocolo({
  estado: { hilera },
  protocolo,
  pieza,
}: { readonly estado: EnHilera; readonly protocolo: Protocolo } & Con<'pieza'>) {
  const esperan = cuantosEsperan(hilera, protocolo);
  return (
    <div className="flujos-protocolo" {...pieza(protocolo)}>
      <span>
        <b>{NOMBRE_DE_PROTOCOLO[protocolo]}</b>
        <small>{CONEXIONES[protocolo]}</small>
      </span>
      {FOTOS.map((foto) => (
        <UnaFoto key={foto} hilera={hilera} protocolo={protocolo} foto={foto} pieza={pieza} />
      ))}
      <span className="flujos-esperan" data-hay={esperan > 0 ? '' : undefined}>
        <b>{esperan}</b>
        <small>{esperan === 1 ? 'espera' : 'esperan'}</small>
      </span>
    </div>
  );
}

function LaHilera({
  estado,
  pieza,
  actuar,
  medio,
}: { readonly estado: EnHilera } & Con<'pieza' | 'actuar' | 'medio'>) {
  const sale = haTerminado(estado) ? null : elQueSale(estado.hilera);
  return (
    <>
      <div className="flujos-ancho banco__desliza">
        <div className="flujos-hilera">
          <ElCable estado={estado} pieza={pieza} />
          {PROTOCOLOS.map((protocolo) => (
            <UnProtocolo key={protocolo} estado={estado} protocolo={protocolo} pieza={pieza} />
          ))}
        </div>
      </div>
      {medio === 'pantalla' && (
        <button
          type="button"
          className="flujos-boton"
          disabled={actuar === null || sale === null}
          onClick={() => actuar?.({ tipo: 'pierde' })}
        >
          {sale === null ? 'ya no sale ninguno' : `que se pierda el ${enTrozo(sale.trozo)}`}
        </button>
      )}
    </>
  );
}

/* — La carrera ————————————————————————————————————————————————————————————————— */

function LasPerdidas({
  estado,
  pieza,
  actuar,
  medio,
}: { readonly estado: EnCarrera } & Con<'pieza' | 'actuar' | 'medio'>) {
  return (
    <div className="flujos-perdidas">
      <p>Lo que se pierde, y las vueltas de las seis y de la única</p>
      {PERDIDAS.map((perdida) => {
        const elegida = perdida === estado.perdida;
        const [seis, una] = MEDIANAS[estado.tamano][perdida];
        // Se apuntan al acabar una carrera, que antes contestarían a la pregunta.
        const cuantas = estado.acabadas.includes(perdida) ? `${seis} · ${una}` : '?';
        return (
          <div key={perdida} data-puesta={elegida ? '' : undefined}>
            {medio === 'papel' ? (
              <span>{enTantos(perdida)}</span>
            ) : (
              <button
                type="button"
                aria-pressed={elegida}
                disabled={actuar === null}
                onClick={() => actuar?.({ tipo: 'perdida', perdida })}
              >
                {enTantos(perdida)}
              </button>
            )}
            {elegida ? <small {...pieza('medianas')}>{cuantas}</small> : <small>{cuantas}</small>}
          </div>
        );
      })}
    </div>
  );
}

/** Los segmentos que caben en el dibujo. Una ventana más ancha se sale por la derecha. */
const CABEN = 40;

function UnaRaya({
  conexion: { ventana, perdio },
  parada,
}: {
  readonly conexion: Conexion;
  readonly parada: boolean;
}) {
  const largo: Medidas = { '--largo': `${(100 * Math.min(ventana, CABEN)) / CABEN}%` };
  return (
    <span
      className="flujos-raya"
      style={largo}
      data-perdio={perdio > 0 && !parada ? '' : undefined}
      data-parada={parada ? '' : undefined}
      data-se-sale={ventana > CABEN ? '' : undefined}
    >
      <i />
      <b>{ventana}</b>
    </span>
  );
}

function UnCorredor({
  corredor,
  tamano,
  cual,
  pieza,
}: { readonly corredor: Corredor; readonly tamano: Tamano; readonly cual: 'seis' | 'una' } & Con<'pieza'>) {
  const { cuantos, segmentos } = RECURSOS[tamano];
  const tiene = yaTiene(corredor, tamano);
  const acabado = haAcabado(corredor);
  const lleva: Medidas = { '--parte': `${(100 * tiene) / (cuantos * segmentos)}%` };
  return (
    <div className="flujos-corredor" {...pieza(cual)}>
      <p data-actual={cual === 'una' ? '' : undefined}>
        <b>{cual === 'seis' ? 'Seis de HTTP/1.1' : 'Una de HTTP/2'}</b>
        <span>
          {acabado ? 'acaba en' : 'van'} {corredor.vueltas} {corredor.vueltas === 1 ? 'vuelta' : 'vueltas'}
        </span>
        {cual === 'seis' && <small>Cada raya es la ventana de una conexión, en segmentos</small>}
      </p>
      {corredor.conexiones.map((conexion, i) => (
        <UnaRaya
          key={i}
          conexion={conexion}
          parada={acabado || (corredor.porPedir === 0 && conexion.faltan === 0)}
        />
      ))}
      <span className="flujos-meta" style={lleva} data-acabado={acabado ? '' : undefined}>
        <i />
      </span>
    </div>
  );
}

function LaCarrera({
  estado,
  pieza,
  actuar,
  medio,
}: { readonly estado: EnCarrera } & Con<'pieza' | 'actuar' | 'medio'>) {
  const { carrera, tamano } = estado;
  return (
    <>
      <LasPerdidas estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
      <UnCorredor corredor={carrera.seis} tamano={tamano} cual="seis" pieza={pieza} />
      <UnCorredor corredor={carrera.una} tamano={tamano} cual="una" pieza={pieza} />
      {medio === 'pantalla' && (
        <button
          type="button"
          className="flujos-boton"
          disabled={actuar === null}
          onClick={() => actuar?.({ tipo: 'otra' })}
        >
          otra vez, con otra suerte
        </button>
      )}
    </>
  );
}

const Vista = ({ estado, paso, pieza, actuar, medio }: Props) => (
  <Dibujo paso={paso}>
    {estado.modo === 'hilera' ? (
      <LaHilera estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
    ) : (
      <LaCarrera estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
    )}
  </Dibujo>
);

const NOMBRE_DE_TAMANO: Readonly<Record<Tamano, string>> = {
  pequenos: '88 de 15 KB',
  grandes: '8 de 1,4 MB',
};
const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    id: 'tamano',
    rotulo: 'Los recursos',
    clase: 'elegir',
    disponible: ({ modo }) => modo === 'carrera',
    opciones: TAMANOS.map((tamano) => ({ valor: tamano, rotulo: NOMBRE_DE_TAMANO[tamano] })),
    leer: (configuracion) => (configuracion.modo === 'carrera' ? configuracion.tamano : 'pequenos'),
    poner: (configuracion, valor) =>
      configuracion.modo === 'carrera'
        ? { ...configuracion, tamano: TAMANOS.find((uno) => uno === valor) ?? configuracion.tamano }
        : configuracion,
  },
];

export default registrarVista(mesaDeLosFlujos, { Vista, ajustes, ajustables: ['dos-por-ciento'] });
