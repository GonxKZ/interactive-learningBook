/**
 * Arriba, lo que se ve en el juego: una chispa por casilla encendida, encima de la suya, con la huella de por dónde ha
 * pasado. Debajo, la reserva. Una casilla encendida enseña los fotogramas que le quedan, y una apagada, el número que
 * lleva escrito. Los arcos son la lista, y el rótulo `libre` va por encima hasta la primera.
 */
import { mesaDeLaReserva } from '#dominio/instrumentos/ins-pool-de-particulas/instrumento.ts';
import { conEspacios } from '#dominio/instrumentos/ins-pool-de-particulas/palabras.ts';
import { CUENTAS, idDeCasilla } from '#dominio/instrumentos/ins-pool-de-particulas/piezas.ts';
import {
  CABEN,
  encendidas,
  estaEncendida,
  laLista,
} from '#dominio/instrumentos/ins-pool-de-particulas/simulacion.ts';
import type { Casilla, Configuracion } from '#dominio/instrumentos/ins-pool-de-particulas/simulacion.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { alturaDe, anchoDe, arcoEntre, centroDe, enSiMisma, HONDURA } from './trazado.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeLaReserva>;
type Con = Pick<Props, 'estado' | 'pieza'>;

const con = (medidas: Readonly<Record<string, number>>): Medidas =>
  Object.fromEntries(Object.entries(medidas).map(([nombre, cuanto]) => [`--${nombre}`, cuanto]));

/* — Lo que se ve en el juego —————————————————————————————————————————————————— */

/** Va refrescándose según se le acaba la vida, y deja una huella por cada fotograma. */
function Chispa({
  cual,
  casilla: { queda, vida, chispa },
}: {
  readonly cual: number;
  readonly casilla: Casilla;
}) {
  const edad = vida - queda;
  return (
    <>
      {Array.from({ length: edad }, (_, antes) => (
        <i
          key={antes}
          style={con({ casilla: cual, ...alturaDe(antes, vida), parte: (antes + 1) / (edad + 1) })}
        />
      ))}
      <b style={con({ casilla: cual, ...alturaDe(edad, vida), calor: queda / vida })}>{chispa}</b>
    </>
  );
}

function Cielo({ estado }: Pick<Props, 'estado'>) {
  const vivas = encendidas(estado);
  return (
    <div className="pool__cielo">
      <p>
        {vivas === 1 ? 'Se ve 1 chispa' : `Se ven ${vivas} chispas`}
        {estado.deberian !== vivas && `, y el juego cuenta ${estado.deberian}`}
      </p>
      <div aria-hidden>
        {estado.casillas.map((casilla, cual) =>
          estaEncendida(casilla) ? <Chispa key={casilla.chispa} cual={cual} casilla={casilla} /> : null,
        )}
      </div>
    </div>
  );
}

/* — La reserva ———————————————————————————————————————————————————————————————— */

/** Va hasta la primera. Si no hay ninguna, a la columna del final. Si es un disparate, se queda fuera. */
function Libre({ estado: { libre, casillas }, pieza }: Con) {
  const caben = casillas.length;
  return (
    <div
      className="pool__libre"
      data-perdida={libre > caben ? '' : undefined}
      style={con({ centro: centroDe(Math.min(libre, caben), caben) })}
    >
      <span {...pieza('libre')}>
        libre <b data-valor>{conEspacios(libre)}</b>
      </span>
    </div>
  );
}

function UnaCasilla({
  cual,
  casilla,
  caben,
  pieza,
}: Pick<Props, 'pieza'> & { readonly cual: number; readonly casilla: Casilla; readonly caben: number }) {
  const { queda, vida, siguiente } = casilla;
  const encendida = estaEncendida(casilla);
  return (
    <div className="pool__casilla" data-encendida={encendida ? '' : undefined} {...pieza(idDeCasilla(cual))}>
      <span>{cual}</span>
      {encendida ? (
        <span className="pool__vida" style={con({ calor: queda / vida })} data-valor aria-hidden>
          {Array.from({ length: vida }, (_, fotograma) => (
            <i key={fotograma} data-queda={fotograma < queda ? '' : undefined} />
          ))}
        </span>
      ) : (
        <b data-valor>{siguiente > caben ? '¿?' : siguiente}</b>
      )}
    </div>
  );
}

/** De cada apagada a la que lleva escrita. */
function Arcos({ estado, relacion }: Pick<Props, 'estado' | 'relacion'>) {
  const { casillas } = estado;
  const caben = casillas.length;
  const enLista = new Set(laLista(estado));
  const arcos = casillas.flatMap((casilla, cual) =>
    estaEncendida(casilla) || casilla.siguiente > caben ? [] : [{ cual, siguiente: casilla.siguiente }],
  );
  return (
    <div className="pool__arcos">
      <svg viewBox={`0 0 ${anchoDe(caben)} ${HONDURA}`} preserveAspectRatio="none" aria-hidden>
        {arcos.map(({ cual, siguiente }) => (
          <path
            key={cual}
            d={cual === siguiente ? enSiMisma(cual) : arcoEntre(cual, siguiente, caben)}
            data-perdido={enLista.has(cual) ? undefined : ''}
            {...(siguiente < caben && siguiente !== cual
              ? relacion(idDeCasilla(cual), idDeCasilla(siguiente))
              : {})}
          />
        ))}
      </svg>
      {[...new Set(arcos.map(({ siguiente }) => siguiente))].map((punta) => (
        <i key={punta} style={con({ centro: centroDe(punta, caben) })} />
      ))}
    </div>
  );
}

function Reserva({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const caben = estado.casillas.length;
  return (
    <div className="pool__columnas" style={con({ caben, columnas: anchoDe(caben) })}>
      <Cielo estado={estado} />
      <Libre estado={estado} pieza={pieza} />
      <div className="pool__reserva" {...pieza('reserva')}>
        {estado.casillas.map((casilla, cual) => (
          <UnaCasilla key={cual} cual={cual} casilla={casilla} caben={caben} pieza={pieza} />
        ))}
        <span className="pool__fin">{caben}</span>
      </div>
      <Arcos estado={estado} relacion={relacion} />
    </div>
  );
}

/* — Lo que se puede hacer ————————————————————————————————————————————————————— */

/** Se apaga la última casilla que se ha tocado. Si no se ha tocado ninguna, la primera encendida. */
function Mandos({ estado, pieza, actuar }: Pick<Props, 'estado' | 'pieza' | 'actuar'>) {
  const { casillas, libre, siNoCabe, comprueba } = estado;
  const tocada = casillas.findIndex((_, cual) => pieza(idDeCasilla(cual))['data-elegida'] === '');
  const primera = Math.max(0, casillas.findIndex(estaEncendida));
  const cual = tocada === -1 ? primera : tocada;
  const suya = casillas[cual];
  const mando = (que: string, cambia: boolean, accion: Parameters<NonNullable<Props['actuar']>>[0]) => (
    <button type="button" disabled={actuar === null || !cambia} onClick={() => actuar?.(accion)}>
      {que}
    </button>
  );
  return (
    <div className="pool__mandos">
      {mando('Encender', libre !== casillas.length || siNoCabe === 'corta', { tipo: 'encender' })}
      {mando(`Apagar la ${cual}`, !comprueba || (suya !== undefined && estaEncendida(suya)), {
        tipo: 'apagar',
        casilla: cual,
      })}
      {mando('Avanzar', encendidas(estado) > 0, { tipo: 'avanzar' })}
    </div>
  );
}

/* — Las dos cuentas ——————————————————————————————————————————————————————————— */

function Cuentas({ estado: { miradas, noNacidas, cortadas, siNoCabe }, pieza }: Con) {
  const mayor = Math.max(1, ...Object.values(miradas));
  const aparte = siNoCabe === 'corta' ? `Cortadas, ${cortadas}` : `Sin nacer, ${noNacidas}`;
  return (
    <div className="pool__cuentas" {...pieza('cuentas')}>
      <p>
        <span>Casillas miradas para nacer</span>
        <span>{aparte}</span>
      </p>
      {CUENTAS.map(({ id, clave, nombre }) => (
        <div key={id} className="pool__cuenta" data-clave={clave} {...pieza(id)}>
          <span>{nombre}</span>
          <i style={con({ parte: miradas[clave] / mayor })} />
          <b data-valor>{miradas[clave]}</b>
        </div>
      ))}
    </div>
  );
}

const Vista = ({ estado, escena, paso, medio, pieza, relacion, actuar }: Props) => (
  <Dibujo paso={paso}>
    <div className="pool" data-medio={medio}>
      <Reserva estado={estado} pieza={pieza} relacion={relacion} />
      {escena === 'libre' && medio === 'pantalla' && <Mandos estado={estado} pieza={pieza} actuar={actuar} />}
      <Cuentas estado={estado} pieza={pieza} />
    </div>
  </Dibujo>
);

/* — Antes de empezar —————————————————————————————————————————————————————————— */

const poner = (configuracion: Configuracion, que: Partial<Configuracion>): Configuracion => ({
  ...configuracion,
  ...que,
});

export default registrarVista(mesaDeLaReserva, {
  Vista,
  viajes,
  ajustes: [
    {
      clase: 'numero',
      id: 'caben',
      rotulo: 'Casillas',
      minimo: CABEN.minimo,
      maximo: CABEN.maximo,
      leer: ({ caben }) => caben,
      poner: (configuracion, caben) => poner(configuracion, { caben }),
    },
    {
      clase: 'elegir',
      id: 'si-no-cabe',
      rotulo: 'Si no cabe otra',
      opciones: [
        { valor: 'no-nace', rotulo: 'No nace' },
        { valor: 'corta', rotulo: 'Se corta la que menos dura' },
      ],
      leer: ({ siNoCabe }) => siNoCabe,
      poner: (configuracion, valor) =>
        poner(configuracion, { siNoCabe: valor === 'corta' ? 'corta' : 'no-nace' }),
    },
    {
      clase: 'activar',
      id: 'comprueba',
      rotulo: 'Al apagar, mirar si ya lo estaba',
      leer: ({ comprueba }) => comprueba,
      poner: (configuracion, comprueba) => poner(configuracion, { comprueba }),
    },
  ],
});
