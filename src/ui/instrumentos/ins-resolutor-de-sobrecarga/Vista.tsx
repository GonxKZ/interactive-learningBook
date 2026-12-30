/**
 * A un lado, las funciones, una en cada renglón. Al otro, una escalera de cinco escalones para cada argumento: cuanto menos
 * haya que hacerle, más arriba se queda la ficha. De cada función sale un hilo que pasa por las suyas. Gana la que nunca va
 * por debajo de otra, y si dos hilos se cruzan no gana ninguna.
 */
import type { MouseEvent } from 'react';
import {
  comoAcaba,
  comoEsta,
  idDeArgumento,
  idDeFuncion,
  idDeLlegada,
  quedanEnPie,
  rotuloDe,
  sobrecarga,
} from '#dominio/instrumentos/ins-resolutor-de-sobrecarga/instrumento.ts';
import type { ComoEsta } from '#dominio/instrumentos/ins-resolutor-de-sobrecarga/instrumento.ts';
import type { Funcion } from '#dominio/instrumentos/ins-resolutor-de-sobrecarga/programa.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Marcado } from '../../texto/Marcado.tsx';
import { Dibujo } from '../formas/Dibujo.tsx';
import type { Medidas } from '../formas/comun.ts';
import { ajustes } from './ajustes.ts';
import { ESCALONES, hiloDe, sitioDe } from './escalera.ts';
import type { Punto } from './escalera.ts';

type Props = PropsDeVista<typeof sobrecarga>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

/** Las que ya se han mirado y se pueden llamar tienen sus fichas en la escalera. */
const SUBEN: ReadonlySet<ComoEsta> = new Set(['vale', 'pierde', 'empata', 'elegida']);

/** Lo que se dice de cada función al lado de su nombre. */
function notaDe(como: ComoEsta, { huecos, fallo }: Funcion): string {
  switch (como) {
    case 'sin-mirar':
    case 'candidata':
      return '';
    case 'apartada':
      return 'apartada';
    case 'otro-nombre':
      return 'otro nombre';
    case 'no-vale':
      return fallo?.corto ?? '';
    case 'vale':
      return huecos ?? '';
    case 'pierde':
      return 'pierde';
    case 'empata':
      return 'empata';
    case 'elegida':
      return 'gana';
  }
}

function LasFunciones({
  estado,
  sucesos,
  pieza,
  actuar,
}: Pick<Props, 'estado' | 'sucesos' | 'pieza' | 'actuar'>) {
  const [ahora] = sucesos;
  const seCompara =
    ahora?.tipo === 'comparadas'
      ? [ahora.comparacion.duelo.una, ahora.comparacion.duelo.otra]
      : ahora?.tipo === 'mirada'
        ? [ahora.cual]
        : [];
  return (
    <div className="cual-funciones">
      {estado.programa.funciones.map((funcion, cual) => {
        const como = comoEsta(estado, cual);
        return (
          <div
            key={funcion.firma}
            className="cual-funcion"
            data-como={como}
            data-actual={si(seCompara.includes(cual))}
            {...pieza(idDeFuncion(cual))}
            onClick={
              actuar === null || !funcion.seLlamaIgual
                ? undefined
                : (evento: MouseEvent) => {
                    evento.preventDefault();
                    actuar({ tipo: 'quitar', cual });
                  }
            }
          >
            <i aria-hidden>{cual + 1}</i>
            <code>{funcion.firma}</code>
            {SUBEN.has(como) && <b aria-hidden />}
            <small>{notaDe(como, funcion)}</small>
          </div>
        );
      })}
    </div>
  );
}

const enPorCiento = ({ x, y }: Punto): Medidas => ({ '--x': `${x}%`, '--y': `${y}%` });

/** Las que suben, con el sitio de cada una de sus fichas. */
function subidas({ programa, ...estado }: Props['estado']) {
  const carriles = programa.funciones.flatMap(({ seLlamaIgual }, cual) => (seLlamaIgual ? [cual] : []));
  const reparto = { argumentos: programa.argumentos.length, carriles: carriles.length };
  return programa.funciones.flatMap(({ llegadas }, cual) => {
    const como = comoEsta({ programa, ...estado }, cual);
    if (!SUBEN.has(como)) return [];
    const carril = carriles.indexOf(cual);
    return [
      {
        cual,
        como,
        renglon: (100 * (cual + 0.5)) / programa.funciones.length,
        sitios: llegadas.map(({ rango }, argumento) => sitioDe({ rango, argumento, carril }, reparto)),
      },
    ];
  });
}

function LaEscalera({ estado, sucesos, paso, pieza }: Pick<Props, 'estado' | 'sucesos' | 'paso' | 'pieza'>) {
  const [ahora] = sucesos;
  const duelo = ahora?.tipo === 'comparadas' ? ahora.comparacion.duelo : null;
  const recien = ahora?.tipo === 'mirada' ? ahora.cual : null;
  const suben = subidas(estado);
  /** En este argumento, ¿es la que lo recibe mejor de las dos que se comparan? */
  const loRecibeMejor = (cual: number, argumento: number): boolean => {
    const cuenta = duelo?.enCada[argumento] ?? 0;
    return (duelo?.una === cual && cuenta < 0) || (duelo?.otra === cual && cuenta > 0);
  };
  const enDuelo = (cual: number): '' | undefined => si(duelo?.una === cual || duelo?.otra === cual);
  const llega = (cual: number): Medidas => (cual === recien ? { '--este': paso } : {});
  const medidas: Medidas = { '--argumentos': estado.programa.argumentos.length };
  return (
    <div className="cual-escalera" style={medidas}>
      <div className="cual-tramos">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {suben.map(({ cual, como, renglon, sitios }) => (
            <g key={cual} data-como={como} data-duelo={enDuelo(cual)} style={llega(cual)}>
              <path className="cual-salida" d={hiloDe([{ x: 0, y: renglon }, ...sitios.slice(0, 1)])} />
              <path d={hiloDe(sitios)} />
            </g>
          ))}
        </svg>
        {suben.flatMap(({ cual, como, sitios }) =>
          sitios.map((sitio, argumento) => (
            <span
              key={`${cual}-${argumento}`}
              className="cual-ficha"
              data-como={como}
              data-duelo={enDuelo(cual)}
              data-mejor={si(loRecibeMejor(cual, argumento))}
              style={{ ...enPorCiento(sitio), ...llega(cual) }}
              {...pieza(idDeLlegada(cual, argumento))}
            >
              {cual + 1}
            </span>
          )),
        )}
      </div>
      <p className="cual-escalones">
        {ESCALONES.map((rango) => (
          <span key={rango}>
            <Marcado texto={rotuloDe(rango)} />
          </span>
        ))}
      </p>
    </div>
  );
}

/** En qué queda la llamada, o cómo va mientras tanto. */
function enQueQueda(estado: Props['estado']): string {
  const final = comoAcaba(estado);
  const firmaDe = (cual: number): string => `\`${estado.programa.funciones[cual]?.firma ?? ''}\``;
  if (final === null) {
    const quedan = quedanEnPie(estado);
    if (quedan.length === 1) return `De momento gana ${quedan.map(firmaDe).join('')}.`;
    return quedan.length === 0 ? 'Todavía no se sabe a cuál se llama.' : 'De momento no gana ninguna.';
  }
  if (final.clase === 'ninguna') return 'No compila. No se puede llamar a ninguna.';
  if (final.clase === 'ambigua') return 'No compila. No hay una mejor que todas.';
  return final.borrada
    ? `No compila. Gana ${firmaDe(final.cual)}, y está borrada.`
    : `La llamada es a ${firmaDe(final.cual)}.`;
}

function Vista({ estado, sucesos, paso, pieza, actuar }: Props) {
  const { nombre, argumentos } = estado.programa;
  const medidas: Medidas = { '--argumentos': argumentos.length };
  return (
    <Dibujo paso={paso}>
      <div className="cual" style={medidas}>
        <p className="cual-llamada" {...pieza('llamada')}>
          <code>
            {nombre}({argumentos.map(({ texto }) => texto).join(', ')})
          </code>
        </p>
        <div className="cual-argumentos">
          {argumentos.map(({ texto, tipo }, cual) => (
            <span key={idDeArgumento(cual)} {...pieza(idDeArgumento(cual))}>
              <code>{texto}</code>
              <small>{tipo}</small>
            </span>
          ))}
          <small aria-hidden>↑ mejor</small>
        </div>
        <LasFunciones estado={estado} sucesos={sucesos} pieza={pieza} actuar={actuar} />
        <LaEscalera estado={estado} sucesos={sucesos} paso={paso} pieza={pieza} />
      </div>
      <p className="cual-final" {...pieza('elegida')}>
        <Marcado texto={enQueQueda(estado)} />
      </p>
    </Dibujo>
  );
}

export default registrarVista(sobrecarga, { Vista, ajustes });
