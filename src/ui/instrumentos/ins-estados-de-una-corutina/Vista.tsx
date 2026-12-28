/**
 * Arriba, un carril por cada uno que puede correr, y el hilo del control, que está siempre en el de quien corre. La corutina
 * tiene debajo una banda mientras existe su marco: donde el hilo no pasa por ella, está parada. Al pie, cuándo ha llegado
 * cada dato, con una raya hasta quien corría entonces.
 *
 * Debajo, su cuerpo. Cada línea en la que se puede parar lleva al lado las tres preguntas de `co_await`, que se van
 * contestando. Las que la paran se quedan marcadas. Tocar uno de los dos datos hace que llegue.
 */
import type { MouseEvent, ReactNode } from 'react';
import { insEstadosDeUnaCorutina } from '#dominio/instrumentos/ins-estados-de-una-corutina/instrumento.ts';
import {
  COMO_SE_LLAMA,
  DATOS,
  estaParada,
  idDeDato,
  idDePregunta,
  idDeSitio,
  NOMBRES,
  paradasDe,
  PREGUNTAS,
  quienCorre,
  resumesDe,
  SITIOS,
  VALEN,
} from '#dominio/instrumentos/ins-estados-de-una-corutina/motor.ts';
import type {
  Dato,
  Estado,
  Pregunta,
  Quien,
  Sitio,
} from '#dominio/instrumentos/ins-estados-de-una-corutina/motor.ts';
import type { Marca, Medidas } from '#ui/instrumentos/formas/comun.ts';
import { Dibujo } from '#ui/instrumentos/formas/Dibujo.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { carrilDe, CARRILES, hiloDe, naceElMarco } from './partitura.ts';

type Props = PropsDeVista<typeof insEstadosDeUnaCorutina>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

/* Quién corre ---------------------------------------------------------------------------------------- */

const nombreDe = (quien: Quien, { cuerpo }: Estado): string =>
  quien === 'corutina' ? NOMBRES[cuerpo] : quien;

/** Al lado del nombre, lo que hay que ir contando. */
function cuentaDe(quien: 'main' | 'corutina', estado: Estado): string {
  if (quien === 'main') return `${resumesDe(estado)} resume`;
  const paradas = paradasDe(estado);
  return `${paradas} ${paradas === 1 ? 'parada' : 'paradas'}`;
}

function Partitura({ estado, paso, pasos, pieza }: Pick<Props, 'estado' | 'paso' | 'pasos' | 'pieza'>) {
  const { cuerpo, fin, llegadas, turnos } = estado;
  const corre = quienCorre(estado);
  const carriles = cuerpo === 'da' ? CARRILES.slice(0, 2) : CARRILES;
  const ahora = turnos.length - 1;
  // Los pasos que se dan antes de ceder el control también se dibujan.
  const largo = Math.max(1, pasos + ahora - paso);
  const antes = turnos[ahora - 1] ?? corre;
  const nace = naceElMarco(turnos);
  const medidas: Medidas = {
    '--carriles': carriles.length,
    '--x': paso === 0 ? ahora / largo : `calc((${ahora - 1} + min(1, var(--t) / 0.7)) / ${largo})`,
    '--y':
      antes === corre
        ? carrilDe(corre)
        : `calc(${carrilDe(antes)} + ${carrilDe(corre) - carrilDe(antes)} * max(0, (var(--t) - 0.7) / 0.3))`,
  };
  return (
    <div className="corutina-partitura" data-espera={si(cuerpo === 'espera')} style={medidas}>
      {carriles.map((quien) => (
        <p key={quien} data-corre={si(corre === quien && fin === null)} {...pieza(quien)}>
          <code>{nombreDe(quien, estado)}</code>
          {quien !== 'otra' && <small data-valor>{cuentaDe(quien, estado)}</small>}
        </p>
      ))}
      {cuerpo === 'espera' && <small className="corutina-llegan">llegan</small>}
      <div className="corutina-hilo" aria-hidden="true">
        <svg viewBox={`0 0 ${largo} ${carriles.length}`} preserveAspectRatio="none">
          {nace !== null && (
            <rect className="corutina-marco" x={nace} y={1.14} width={ahora - nace} height={0.72} />
          )}
          <polyline
            points={hiloDe(turnos)
              .map(({ paso: x, carril }) => `${x},${carril + 0.5}`)
              .join(' ')}
          />
        </svg>
        {DATOS.map((dato) => {
          const cuando = llegadas[dato];
          if (cuando === null) return null;
          const medidas: Medidas = {
            '--en': (cuando - 0.5) / largo,
            '--y': carrilDe(turnos[cuando - 1] ?? 'main'),
          };
          return (
            <small key={dato} className="corutina-llegada" style={medidas}>
              {dato}
            </small>
          );
        })}
        <b className="corutina-bola" data-fin={fin ?? undefined} />
      </div>
    </div>
  );
}

/* El cuerpo y sus preguntas -------------------------------------------------------------------------- */

/** Uno de los dos datos, dentro de su línea. En `lee`, tocarlo hace que llegue. */
function UnDato({
  dato,
  estado,
  pieza,
  actuar,
}: { readonly dato: Dato } & Pick<Props, 'estado' | 'pieza' | 'actuar'>) {
  const { cuerpo, contestado, fin, llegadas } = estado;
  const esta = cuerpo === 'da' ? contestado[dato].ready !== null : llegadas[dato] !== null;
  const puedeLlegar = cuerpo === 'espera' && !esta && fin === null && actuar !== null;
  return (
    <span
      className="corutina-dato"
      data-esta={si(esta)}
      data-se-toca={si(puedeLlegar)}
      {...pieza(idDeDato(dato))}
      onClick={
        puedeLlegar
          ? (evento: MouseEvent) => {
              // Lo trae, y con eso basta: que no se abra además su nota.
              evento.preventDefault();
              actuar({ tipo: 'llega', dato });
            }
          : undefined
      }
    >
      {cuerpo === 'da' ? VALEN.da[dato] : COMO_SE_LLAMA[dato]}
    </span>
  );
}

/** Lo que hay escrito en cada sitio. Al principio y al final la espera la pone el compilador, y se dice de quién sale. */
function lineaDe(cuerpo: Estado['cuerpo'], sitio: Sitio, dato: ReactNode): ReactNode {
  switch (sitio) {
    case 0:
      return (
        <>
          {cuerpo === 'da' ? 'generador da() {' : 'tarea lee() {'} <small>initial_suspend</small>
        </>
      );
    case 3:
      return (
        <>
          {cuerpo === 'da' ? '}' : '  co_return a + b; }'} <small>final_suspend</small>
        </>
      );
    case 1:
    case 2:
      return (
        <>
          {cuerpo === 'da' ? '  co_yield ' : `  int ${sitio === 1 ? 'a' : 'b'} = co_await `}
          {dato};
        </>
      );
  }
}

/** Una respuesta se queda marcada si por ella se ha parado. */
function marcaDe({ contestado }: Estado, sitio: Sitio, pregunta: Pregunta): Marca | undefined {
  const respuesta = contestado[sitio][pregunta];
  if (respuesta === null) return 'vacia';
  return pregunta === 'suspend' && respuesta !== 'false' ? 'usada' : undefined;
}

function UnSitio({
  sitio,
  estado,
  pieza,
  actuar,
}: { readonly sitio: Sitio } & Pick<Props, 'estado' | 'pieza' | 'actuar'>) {
  const { contestado, cuerpo, fin, toca } = estado;
  const aqui = toca?.sitio === sitio && fin === null;
  const dato = DATOS.find((uno) => uno === sitio);
  return (
    <div
      className="corutina-sitio"
      data-aqui={aqui ? (estaParada(estado) ? 'parada' : 'corre') : undefined}
      {...pieza(idDeSitio(sitio))}
    >
      <code>
        {lineaDe(
          cuerpo,
          sitio,
          dato !== undefined && <UnDato dato={dato} estado={estado} pieza={pieza} actuar={actuar} />,
        )}
      </code>
      {PREGUNTAS.map((pregunta) => (
        <span
          key={pregunta}
          className="formas-caja corutina-respuesta"
          data-marca={marcaDe(estado, sitio, pregunta)}
          {...pieza(idDePregunta(sitio, pregunta))}
        >
          <b data-valor>{contestado[sitio][pregunta] ?? '·'}</b>
        </span>
      ))}
    </div>
  );
}

function Vista({ estado, paso, pasos, pieza, actuar }: Props) {
  const medidas: Medidas = {
    '--t': `clamp(0, calc(var(--paso, ${paso}) - ${Math.max(0, paso - 1)}), 1)`,
  };
  return (
    <Dibujo paso={paso} mira=".corutina-sitio[data-aqui]">
      <div className="corutina" style={medidas}>
        <Partitura estado={estado} paso={paso} pasos={pasos} pieza={pieza} />
        <div className="corutina-cuerpo">
          <p className="corutina-preguntas" aria-hidden="true">
            {PREGUNTAS.map((pregunta, i) => (
              <small key={pregunta}>
                {/* Con decirlo en la primera basta, y así caben las tres en media hoja. */}
                {i === 0 && 'await_'}
                {pregunta}
              </small>
            ))}
          </p>
          {SITIOS.map((sitio) => (
            <UnSitio key={sitio} sitio={sitio} estado={estado} pieza={pieza} actuar={actuar} />
          ))}
        </div>
      </div>
    </Dibujo>
  );
}

export default registrarVista(insEstadosDeUnaCorutina, { Vista, ajustes, ajustables: ['dos-datos'] });
