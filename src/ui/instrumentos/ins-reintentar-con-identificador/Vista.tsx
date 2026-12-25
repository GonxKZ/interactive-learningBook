/**
 * De arriba abajo, lo que cree Ana, la red y la tienda. Cada intento tiene su carril, y en él va un sobre como mucho: la
 * petición, que baja, o su respuesta, que sube. En la tienda están las butacas, y debajo la libreta con el identificador
 * que ya se ha atendido, unida a la que se vendió con él. Sin identificador no hay nada que apuntar.
 */
import { IDENTIFICADOR, INTENTOS } from '#dominio/instrumentos/ins-reintentar-con-identificador/estado.ts';
import type {
  Configuracion,
  EnCamino,
} from '#dominio/instrumentos/ins-reintentar-con-identificador/estado.ts';
import { mesaDeLosReintentos } from '#dominio/instrumentos/ins-reintentar-con-identificador/instrumento.ts';
import {
  comoEstaAna,
  idDeButaca,
  idDePaquete,
  paraAna,
} from '#dominio/instrumentos/ins-reintentar-con-identificador/piezas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeLosReintentos>;
type Con = Pick<Props, 'estado' | 'pieza' | 'relacion'>;

const cuenta = (cuantos: number): readonly number[] => Array.from({ length: cuantos }, (_, i) => i + 1);
const veces = (pedidas: number): string =>
  pedidas === 0 ? 'todavía no la ha pedido' : pedidas === 1 ? 'pedida 1 vez' : `pedida ${pedidas} veces`;

/** Lo que lleva escrito un sobre. Una petición sin identificador es igual que cualquier otra. */
function loQueLleva({ paquete, dice }: EnCamino, conIdentificador: boolean): string {
  if (dice !== null) return `butaca ${dice.butaca}, ${dice.estado}`;
  return paquete.clase === 'peticion' && conIdentificador ? IDENTIFICADOR : 'una entrada';
}

/** La cabeza y los hombros de Ana. */
const Persona = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9zM3 22q0-8 9-8t9 8z" />
  </svg>
);

/* — La red ———————————————————————————————————————————————————————————————————————— */

const Sobre = ({
  suyo,
  conIdentificador,
  pieza,
}: Pick<Con, 'pieza'> & { readonly suyo: EnCamino; readonly conIdentificador: boolean }) => (
  <span className="reintento__sobre" data-clase={suyo.paquete.clase} {...pieza(idDePaquete(suyo.paquete))}>
    <svg viewBox="0 0 40 9" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 0 20 8 40 0" />
    </svg>
    <small>
      {suyo.paquete.clase === 'peticion' ? 'petición' : 'respuesta'} {suyo.paquete.intento}
    </small>
    <b data-valor>{loQueLleva(suyo, conIdentificador)}</b>
  </span>
);

/** Un carril por intento. La raya va de Ana a la tienda, y su punta dice hacia dónde va el sobre. */
function Red({ estado, pieza, relacion }: Con) {
  const { enCamino, intentos, conIdentificador } = estado;
  return (
    <div className="reintento__red" {...pieza('red')}>
      {cuenta(intentos).map((intento) => {
        const suyo = enCamino.find(({ paquete }) => paquete.intento === intento);
        const baja = suyo?.paquete.clase === 'peticion';
        return (
          <span
            key={intento}
            className="reintento__carril"
            data-sin-sobre={suyo === undefined ? '' : undefined}
          >
            <svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <path
                d="M5 0V100"
                {...(suyo === undefined ? {} : relacion(idDePaquete(suyo.paquete), baja ? 'tienda' : 'ana'))}
              />
            </svg>
            {suyo !== undefined && (
              <>
                <i className="reintento__punta" data-hacia={baja ? 'abajo' : 'arriba'} aria-hidden />
                <Sobre suyo={suyo} conIdentificador={conIdentificador} pieza={pieza} />
              </>
            )}
          </span>
        );
      })}
    </div>
  );
}

/* — La tienda —————————————————————————————————————————————————————————————————————— */

/** Una butaca de cine vista de frente: el respaldo, los brazos y el asiento. */
const Butaca = () => (
  <svg viewBox="0 0 40 30" aria-hidden="true" focusable="false">
    <path d="M9 17V6q0-4 4-4h14q4 0 4 4v11" />
    <path d="M9 17h22v9H9zM9 26v2M31 26v2" />
    <path d="M4 13q0-2 2.5-2T9 13v13H6q-2 0-2-2zM36 13q0-2-2.5-2T31 13v13h3q2 0 2-2z" />
  </svg>
);

function Tienda({ estado, pieza, relacion }: Con) {
  const { entradas, intentos, conIdentificador, apuntada, olvidada } = estado;
  return (
    <div className="reintento__tienda" {...pieza('tienda')}>
      <p className="reintento__nombre">
        <strong>Tienda</strong> <span data-valor>{paraAna(estado)}</span>
      </p>
      {cuenta(intentos).map((butaca) => {
        const entrada = entradas.find((una) => una.butaca === butaca);
        return (
          <span
            key={butaca}
            className="reintento__butaca"
            data-estado={entrada?.estado ?? 'libre'}
            {...(entrada === undefined ? {} : pieza(idDeButaca(butaca)))}
          >
            <Butaca />
            <b>{butaca}</b>
            {entrada === undefined ? <small>libre</small> : <small data-valor>{entrada.estado}</small>}
          </span>
        );
      })}
      {apuntada !== null && (
        <svg
          className="reintento__apunta"
          viewBox={`0 0 ${intentos} 10`}
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path d={`M${apuntada - 0.5} 10V0`} {...relacion('tienda/libreta', idDeButaca(apuntada))} />
        </svg>
      )}
      {conIdentificador ? (
        <div className="reintento__libreta" {...pieza('tienda/libreta')}>
          Libreta{' '}
          <b data-valor>
            {apuntada !== null ? `${IDENTIFICADOR}, butaca ${apuntada}` : olvidada ? 'se ha tirado' : 'vacía'}
          </b>
        </div>
      ) : (
        <div className="reintento__libreta" data-no-hay="">
          No apunta nada
        </div>
      )}
    </div>
  );
}

const Vista = ({ estado, paso, pieza, relacion }: Props) => {
  const medidas: Medidas = { '--carriles': estado.intentos };
  return (
    <Dibujo paso={paso}>
      <div className="reintento" style={medidas}>
        <div className="reintento__ana" {...pieza('ana')}>
          <Persona />
          <p>
            <strong>Ana</strong> <span data-valor>{comoEstaAna(estado)}</span>
          </p>
          <small>{veces(estado.pedidas)}</small>
        </div>
        <Red estado={estado} pieza={pieza} relacion={relacion} />
        <Tienda estado={estado} pieza={pieza} relacion={relacion} />
      </div>
    </Dibujo>
  );
};

const poner = (configuracion: Configuracion, que: Partial<Configuracion>): Configuracion => ({
  ...configuracion,
  ...que,
});

export default registrarVista(mesaDeLosReintentos, {
  Vista,
  viajes,
  ajustes: [
    {
      clase: 'activar',
      id: 'identificador',
      rotulo: 'La compra lleva identificador',
      leer: ({ conIdentificador }) => conIdentificador,
      poner: (configuracion, conIdentificador) => poner(configuracion, { conIdentificador }),
    },
    {
      clase: 'activar',
      id: 'olvida',
      rotulo: 'La tienda lo tira después de una devolución',
      disponible: ({ conIdentificador }) => conIdentificador,
      leer: ({ olvida }) => olvida,
      poner: (configuracion, olvida) => poner(configuracion, { olvida }),
    },
    {
      clase: 'numero',
      id: 'intentos',
      rotulo: 'Veces que la pide como mucho',
      minimo: INTENTOS.minimo,
      maximo: INTENTOS.maximo,
      leer: ({ intentos }) => intentos,
      poner: (configuracion, intentos) => poner(configuracion, { intentos }),
    },
    {
      clase: 'activar',
      id: 'se-pierden',
      rotulo: 'Los paquetes se pueden perder',
      leer: ({ sePierden }) => sePierden,
      poner: (configuracion, sePierden) => poner(configuracion, { sePierden }),
    },
  ],
});
