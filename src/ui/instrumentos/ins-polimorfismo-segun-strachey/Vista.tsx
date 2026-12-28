/**
 * Cinco cosas de tipos distintos en una fila, y debajo los trozos de programa que hay escritos. Al dar una sale de ella un
 * hilo hasta el trozo que se ejecuta. Del dibujo que hacen los hilos se saca la clase: si se abren en abanico, si se juntan
 * todos en uno, si alguno pasa antes por una conversión o si se quedan en la puerta.
 */
import type { ReactNode } from 'react';
import { mesaDelPolimorfismo } from '#dominio/instrumentos/ins-polimorfismo-segun-strachey/instrumento.ts';
import { cuerposDe } from '#dominio/instrumentos/ins-polimorfismo-segun-strachey/motor.ts';
import {
  clasificar,
  OPERACIONES,
} from '#dominio/instrumentos/ins-polimorfismo-segun-strachey/operaciones.ts';
import type { Dato, IdOperacion } from '#dominio/instrumentos/ins-polimorfismo-segun-strachey/operaciones.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Mando } from '../comun/Mando.tsx';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { caminosDe, curvaDe, EN_CORTO, enElHilo } from './reparto.ts';
import type { Camino } from './reparto.ts';
import './vista.css';

type Props = PropsDeVista<typeof mesaDelPolimorfismo>;

const OPERACION: readonly { readonly id: IdOperacion; readonly rotulo: string }[] = [
  { id: 'suma', rotulo: '+' },
  { id: 'ultimo', rotulo: 'ultimo' },
  { id: 'mitad', rotulo: 'mitad' },
  { id: 'describe', rotulo: 'describe' },
  { id: 'al-cuadrado', rotulo: 'cuadrado' },
];

/** Cómo se dice cada una, con lo que se lee en su ficha. */
const LE_DA: Readonly<Record<Dato, string>> = {
  entero: 'Le da 3, un entero',
  real: 'Le da 3.5, un real',
  texto: 'Le da Ada, un texto',
  circulo: 'Le da un círculo',
  cuadrado: 'Le da un cuadrado',
};
/** La multiplicación que trae cada tipo en `cuadrado.rs`. */
const SU_POR: Partial<Readonly<Record<Dato, string>>> = { entero: '×i64', real: '×f64' };

/** Lo que se da, tal como es. */
const FIGURA: Readonly<Record<Dato, ReactNode>> = {
  entero: '3',
  real: '3.5',
  texto: <em>Ada</em>,
  circulo: (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <circle cx="10" cy="10" r="7.5" />
    </svg>
  ),
  cuadrado: (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M3 3H17V17H3Z" />
    </svg>
  ),
};

/** El centro de cada columna, de 0 a 1. */
const centro = (cual: number, cuantos: number): number => (cual + 0.5) / cuantos;

/** El texto que el motor escribe con comillas de código, sin ellas. */
const sinComillas = (texto: string): string => texto.replaceAll('`', '');

function Operaciones({ estado, pieza, actuar }: Pick<Props, 'estado' | 'pieza' | 'actuar'>) {
  return (
    <div className="reparto__operaciones">
      {OPERACION.map(({ id, rotulo }) =>
        id === estado.operacion ? (
          <b key={id} className="reparto__operacion" data-puesta {...pieza('operacion')}>
            {rotulo}
          </b>
        ) : (
          <Mando
            key={id}
            clase="reparto__operacion"
            dice={`Prueba con ${sinComillas(OPERACIONES[id].nombre)}`}
            haz={
              actuar === null
                ? null
                : () => {
                    actuar({ tipo: 'cambia-la-operacion', operacion: id });
                  }
            }
          >
            {rotulo}
          </Mando>
        ),
      )}
    </div>
  );
}

function Datos({
  caminos,
  estado,
  pieza,
  actuar,
}: Pick<Props, 'estado' | 'pieza' | 'actuar'> & { readonly caminos: readonly Camino[] }) {
  const varios = estado.operacion === 'ultimo' ? '' : undefined;
  return (
    <div className="reparto__datos" data-varios={varios}>
      {caminos.map(({ dato, como, llamada, ultima }) =>
        llamada === null ? (
          <Mando
            key={dato}
            clase="reparto__dato"
            dice={LE_DA[dato]}
            haz={
              actuar === null
                ? null
                : () => {
                    actuar({ tipo: 'llama', dato });
                  }
            }
          >
            <span>{FIGURA[dato]}</span>
          </Mando>
        ) : (
          <b
            key={dato}
            className="reparto__dato"
            data-como={como}
            data-ultima={ultima ? '' : undefined}
            {...pieza(`llamadas/${llamada}`)}
          >
            <span>{FIGURA[dato]}</span>
          </b>
        ),
      )}
    </div>
  );
}

/** Los hilos, de cada cosa a su trozo. El que no llega se corta en la puerta. */
function Hilos({
  caminos,
  estado,
  relacion,
}: Pick<Props, 'estado' | 'relacion'> & { readonly caminos: readonly Camino[] }) {
  const { trozos } = OPERACIONES[estado.operacion];
  const usados = cuerposDe(estado);
  return (
    <div className="reparto__hilos">
      <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
        {caminos.map(({ dato, llamada, trozo, ultima }, columna) => {
          if (llamada === null) return null;
          const x = centro(columna, caminos.length);
          const comun = { 'data-ultima': ultima ? '' : undefined };
          if (trozo === null) return <path key={dato} d={`M${x} 0V0.14`} {...comun} />;
          const hasta = centro(trozo, trozos.length);
          const cual = usados.indexOf(trozos[trozo]?.cuerpo ?? '') + 1;
          return (
            <path
              key={dato}
              d={curvaDe(x, hasta)}
              {...comun}
              {...relacion(`llamadas/${llamada}`, `cuerpos/${cual}`)}
            />
          );
        })}
      </svg>
      {caminos.map(({ dato, como, convertido, trae, trozo, ultima }, columna) => {
        const x = centro(columna, caminos.length);
        if (como === 'no-compila') {
          const suyo: Medidas = { '--x': x };
          return (
            <svg key={dato} className="reparto__no" style={suyo} viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 3.2C6.2 6 9.6 9.4 13 13.2M12.8 2.6C9.8 6.4 6.6 9.8 3 13" />
            </svg>
          );
        }
        // Lo que se le hace por el camino, o lo que trae consigo.
        const lleva = convertido ? '3.0' : trae === null ? undefined : SU_POR[dato];
        if (lleva === undefined) return null;
        const sitio = enElHilo(x, centro(trozo ?? 0, trozos.length));
        const enSuSitio: Medidas = { '--x': sitio.x, '--y': sitio.y };
        return (
          <span
            key={dato}
            className="reparto__lleva"
            data-trae={convertido ? undefined : ''}
            data-ultima={ultima ? '' : undefined}
            style={enSuSitio}
          >
            {lleva}
          </span>
        );
      })}
    </div>
  );
}

function Trozos({
  estado,
  caminos,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly caminos: readonly Camino[] }) {
  const { trozos } = OPERACIONES[estado.operacion];
  const usados = cuerposDe(estado);
  const ahora = caminos.find(({ ultima }) => ultima);
  const medidas: Medidas = { '--cuantos': trozos.length };
  return (
    <>
      <div className="reparto__trozos" style={medidas}>
        {trozos.map(({ cuerpo, pide }, sitio) => {
          const cual = usados.indexOf(cuerpo);
          if (cual === -1) return <i key={cuerpo} />;
          const llamadas = caminos.filter((uno) => uno.trozo === sitio).length;
          return (
            <span
              key={cuerpo}
              className="formas-caja reparto__trozo"
              data-marca={ahora?.trozo === sitio ? 'usada' : undefined}
              {...pieza(`cuerpos/${cual + 1}`)}
            >
              <span>{sinComillas(cuerpo)}</span>
              <b>pide {sinComillas(pide)}</b>
              {/* Con una sola ya se ve en su hilo. */}
              {llamadas > 1 && <small data-valor>{llamadas} llamadas</small>}
            </span>
          );
        })}
      </div>
      <p className="reparto__rotulo">
        <span {...pieza('cuerpos')}>
          Trozos usados: <b data-valor>{usados.length}</b>
        </span>
      </p>
    </>
  );
}

/** El sello, cuando ya se ha visto lo que hace con todo. */
function Clase({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  if (!estado.clasificada)
    return (
      <div className="reparto__clase">
        <p>¿De qué clase es?</p>
      </div>
    );
  const { sello, strachey, cardelli } = EN_CORTO[clasificar(estado.operacion)];
  return (
    <div className="reparto__clase" {...pieza('clase')}>
      <p>
        Strachey, 1967: {strachey}
        <br />
        Cardelli y Wegner, 1985: {cardelli}
      </p>
      <b className="reparto__sello" {...relacion('clase', 'operacion')}>
        {sello}
      </b>
    </div>
  );
}

function Vista({ estado, paso, pieza, relacion, actuar }: Props) {
  const caminos = caminosDe(estado);
  return (
    <Dibujo paso={paso} mira="[data-ultima]">
      <div className="reparto">
        <Operaciones estado={estado} pieza={pieza} actuar={actuar} />
        <p className="reparto__rotulo">
          <span {...pieza('llamadas')}>Se le da</span>
        </p>
        <Datos caminos={caminos} estado={estado} pieza={pieza} actuar={actuar} />
        <Hilos caminos={caminos} estado={estado} relacion={relacion} />
        <Trozos caminos={caminos} estado={estado} pieza={pieza} />
        <Clase estado={estado} pieza={pieza} relacion={relacion} />
      </div>
    </Dibujo>
  );
}

export default registrarVista(mesaDelPolimorfismo, { Vista });
