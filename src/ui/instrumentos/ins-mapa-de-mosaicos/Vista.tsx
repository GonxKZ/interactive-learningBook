/**
 * Arriba, la pantalla con sus puntos y las cuatro teselas. En medio, el nivel entero con el trozo que se ve recuadrado.
 * Debajo, lo que hay en la memoria: un número por casilla, o los puntos ya dibujados. Lo que se acaba de escribir va
 * marcado, y ahí se nota la diferencia.
 */
import type { CSSProperties } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDelMapaDeMosaicos } from '#dominio/instrumentos/ins-mapa-de-mosaicos/instrumento.ts';
import type { Accion, Configuracion, Estado } from '#dominio/instrumentos/ins-mapa-de-mosaicos/motor.ts';
import {
  FILAS,
  HIERBA,
  LADO,
  LADRILLO,
  LARGO,
  NOMBRES,
  VISTAS,
  casillaDe,
} from '#dominio/instrumentos/ins-mapa-de-mosaicos/nivel.ts';
import { columnasDe } from '#dominio/instrumentos/ins-mapa-de-mosaicos/piezas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { losasDe, trazoDeLaTesela, trazoDelTrozo, ventanas, viajes } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelMapaDeMosaicos>;
type DeEstado = Pick<Props, 'estado' | 'pieza'>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const medidas = (suyas: Medidas): Medidas => suyas;

const valorDe = (estado: Estado, id: IdPieza): string =>
  mesaDelMapaDeMosaicos.motor.examinar(estado, id)?.valor ?? '';

const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);

function Pantalla({ estado, pieza }: DeEstado) {
  return (
    <div className="mosaico-pantalla" {...pieza('pantalla')}>
      <svg viewBox={`0 0 ${VISTAS * LADO} ${FILAS * LADO}`} aria-hidden>
        {losasDe(estado).map(({ tesela, x, y }, lugar) => (
          <path
            key={lugar}
            data-tesela={NOMBRES[tesela]}
            transform={`translate(${x} ${y})`}
            d={trazoDeLaTesela(tesela, estado.dibujos[tesela] ?? 0)}
          />
        ))}
      </svg>
    </div>
  );
}

function Teselas({ estado, pieza }: DeEstado) {
  return (
    <div className="mosaico-teselas" {...pieza('teselas')}>
      {NOMBRES.map((nombre, tesela) => (
        <span key={nombre} className="mosaico-tesela" {...pieza(`teselas/${tesela}`)}>
          <svg viewBox={`0 0 ${LADO} ${LADO}`} preserveAspectRatio="none" aria-hidden>
            <path data-tesela={nombre} d={trazoDeLaTesela(tesela, estado.dibujos[tesela] ?? 0)} />
          </svg>
          <b>{tesela}</b>
        </span>
      ))}
    </div>
  );
}

function Nivel({ estado, pieza }: DeEstado) {
  return (
    <div className="mosaico-nivel" {...pieza('nivel')}>
      <svg viewBox={`0 0 ${LARGO} ${FILAS}`} preserveAspectRatio="none" aria-hidden>
        {Array.from({ length: FILAS * LARGO }, (_, lugar) => {
          const [fila, columna] = [Math.floor(lugar / LARGO), lugar % LARGO];
          const tesela = casillaDe(fila, columna);
          return (
            tesela > 0 && (
              <rect key={lugar} data-tesela={NOMBRES[tesela]} x={columna} y={fila} width={1} height={1} />
            )
          );
        })}
      </svg>
      {ventanas(estado).map((desde) => (
        <i key={desde} style={medidas({ '--desde': desde / LARGO, '--mide': VISTAS / LARGO })} aria-hidden />
      ))}
    </div>
  );
}

function Memoria({ estado, pieza }: DeEstado) {
  const columnas = columnasDe(estado);
  return (
    <div className="mosaico-memoria" {...pieza('memoria')}>
      <p>
        <span>En la memoria</span> <b data-valor>{valorDe(estado, 'memoria')}</b>
      </p>
      <div className="mosaico-casillas" style={medidas({ '--columnas': columnas })}>
        {Array.from({ length: FILAS * columnas }, (_, lugar) => (
          <span
            key={lugar}
            className="mosaico-casilla"
            data-escrita={si(estado.escritas.includes(lugar))}
            data-tapada={si(lugar % columnas === VISTAS)}
            {...pieza(`memoria/${Math.floor(lugar / columnas)}-${lugar % columnas}`)}
          >
            {estado.manera === 'numeros' ? (
              estado.casillas[lugar]
            ) : (
              <svg viewBox={`0 0 ${LADO} ${LADO}`} aria-hidden>
                <path d={trazoDelTrozo(estado, lugar)} />
              </svg>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}

function Cuenta({ id, rotulo, estado, pieza }: DeEstado & { readonly id: IdPieza; readonly rotulo: string }) {
  return (
    <p className="mosaico-cuenta" {...pieza(id)}>
      <span>{rotulo}</span> <b data-valor>{valorDe(estado, id)}</b>
    </p>
  );
}

function Vista({ estado, pieza, medio }: Props) {
  const comun = { estado, pieza };
  return (
    <div className="mosaico" data-medio={medio}>
      <div className="mosaico-arriba">
        <Pantalla {...comun} />
        <Teselas {...comun} />
      </div>
      <Nivel {...comun} />
      <Memoria {...comun} />
      <div className="mosaico-cuentas">
        <Cuenta {...comun} id="registro" rotulo="Registro" />
        <Cuenta {...comun} id="ultimos" rotulo="Escrito ahora" />
        <Cuenta {...comun} id="bytes" rotulo="En total" />
      </div>
    </div>
  );
}

export default registrarVista(mesaDelMapaDeMosaicos, {
  Vista,
  viajes,
  altoFijo: true,
  acciones: (): readonly Accion[] => [
    { tipo: 'pon' },
    { tipo: 'dibuja', tesela: LADRILLO },
    { tipo: 'dibuja', tesela: HIERBA },
  ],
  ajustes: [
    {
      clase: 'elegir',
      id: 'manera',
      rotulo: 'En la memoria hay',
      opciones: [
        { valor: 'numeros', rotulo: 'Números de tesela' },
        { valor: 'puntos', rotulo: 'Todos los puntos' },
      ],
      leer: ({ manera }) => manera,
      poner: (configuracion, valor): Configuracion => ({
        ...configuracion,
        manera: valor === 'puntos' ? 'puntos' : 'numeros',
      }),
    },
    {
      clase: 'numero',
      id: 'velocidad',
      rotulo: 'Lo que se anda en cada imagen',
      minimo: 1,
      maximo: LADO,
      escribir: (puntos) => (puntos === 1 ? '1 punto' : `${puntos} puntos`),
      leer: ({ velocidad }) => velocidad,
      poner: (configuracion, velocidad) => ({ ...configuracion, velocidad }),
    },
    {
      clase: 'activar',
      id: 'sopla',
      rotulo: 'Sopla el viento',
      ayuda: 'La hierba cambia de dibujo en cada imagen.',
      leer: ({ sopla }) => sopla,
      poner: (configuracion, sopla) => ({ ...configuracion, sopla }),
    },
  ],
});
