/**
 * Arriba, la imagen: cada píxel lleva escrito el número que guarda, y se pinta con el color que tenía su casilla cuando
 * la lectura pasó por él. Debajo, la tabla. Al empezar no hay ningún color en la imagen, porque en la memoria no lo hay.
 */
import type { CSSProperties } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDeLaPaleta } from '#dominio/instrumentos/ins-paleta-y-ciclo-de-color/instrumento.ts';
import type {
  Accion,
  Configuracion,
  Estado,
  Suceso,
} from '#dominio/instrumentos/ins-paleta-y-ciclo-de-color/motor.ts';
import { lectura, turnosPorImagen } from '#dominio/instrumentos/ins-paleta-y-ciclo-de-color/motor.ts';
import {
  COLUMNAS,
  LINEAS,
  PIXELES,
  colorDe,
} from '#dominio/instrumentos/ins-paleta-y-ciclo-de-color/paisaje.ts';
import type { Color } from '#dominio/instrumentos/ins-paleta-y-ciclo-de-color/paisaje.ts';
import { colorVisto } from '#dominio/instrumentos/ins-paleta-y-ciclo-de-color/piezas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { pinturaDe } from './colores.ts';

type Props = PropsDeVista<typeof mesaDeLaPaleta>;
type DeEstado = Pick<Props, 'estado' | 'pieza'>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const medidas = (suyas: Medidas): Medidas => suyas;

const valorDe = (estado: Estado, id: IdPieza): string =>
  (mesaDeLaPaleta.motor.examinar(estado, id)?.valor ?? '').replaceAll('`', '');

const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);

function pintado(color: Color): Medidas {
  const { fondo, letra } = pinturaDe(color);
  return medidas({ '--color': fondo, '--letra': letra });
}

function Imagen({ estado, pieza }: DeEstado) {
  const linea = lectura(estado);
  // Mientras vuelve, la marca sube a saltos iguales hasta la primera línea.
  const quedan = turnosPorImagen(estado) - (estado.turno % turnosPorImagen(estado));
  const fila = linea ?? Math.round(((LINEAS - 1) * (quedan - 1)) / estado.vuelta);
  return (
    <div className="paleta-imagen" {...pieza('imagen')}>
      {PIXELES.map((casilla, pixel) => {
        const color = colorVisto(estado, pixel);
        return (
          <span
            key={pixel}
            className="paleta-pixel"
            data-visto={si(color !== null)}
            data-nieve={si(estado.nieve.includes(pixel) && color !== null)}
            style={color === null ? undefined : pintado(color)}
            {...pieza(`imagen/${Math.floor(pixel / COLUMNAS)}-${pixel % COLUMNAS}`)}
          >
            {casilla}
          </span>
        );
      })}
      <span
        className="paleta-lectura"
        data-vuelve={si(linea === null)}
        style={medidas({ '--linea': fila })}
        {...pieza('lectura')}
      />
    </div>
  );
}

function Tabla({ estado, pieza }: DeEstado) {
  const { cambio, veces } = estado;
  return (
    <div className="paleta-tabla" {...pieza('paleta')}>
      {veces.map((cuantas, casilla) => (
        <span
          key={casilla}
          className="paleta-casilla"
          style={pintado(colorDe(cambio, casilla, cuantas))}
          {...pieza(`paleta/${casilla}`)}
        >
          {casilla}
        </span>
      ))}
    </div>
  );
}

function Cuenta({ id, rotulo, estado, pieza }: DeEstado & { readonly id: IdPieza; readonly rotulo: string }) {
  return (
    <p className="paleta-cuenta" {...pieza(id)}>
      <span>{rotulo}</span> <b data-valor>{valorDe(estado, id)}</b>
    </p>
  );
}

function Vista({ estado, pieza, medio }: Props) {
  const comun = { estado, pieza };
  return (
    <div className="paleta" data-medio={medio}>
      <Imagen {...comun} />
      <Tabla {...comun} />
      <p className="paleta-programa" {...pieza('programa')}>
        <span>Programa</span> <b data-valor>{valorDe(estado, 'programa')}</b>
      </p>
      <div className="paleta-cuentas">
        <Cuenta {...comun} id="outs" rotulo="Escrito" />
        <Cuenta {...comun} id="nevadas" rotulo="Con nieve" />
        <Cuenta {...comun} id="mezcladas" rotulo="A medias" />
      </div>
    </div>
  );
}

/** Lo que escribe el programa va a la primera casilla de la tanda, y el color de la línea sale de la tabla. */
export function viajes({ sucesos }: { readonly sucesos: readonly Suceso[] }): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'turno') return [];
    const { tanda, lee } = suceso;
    const primero = lee === null ? undefined : PIXELES[lee * COLUMNAS];
    return [
      ...(tanda === null
        ? []
        : [
            {
              desde: 'programa',
              hacia: `paleta/${tanda.primera}`,
              que: `${tanda.outs} OUT`,
              tramo: [0, 0.5] as const,
            },
          ]),
      ...(lee === null || primero === undefined
        ? []
        : [
            {
              desde: `paleta/${primero}`,
              hacia: `imagen/${lee}-0`,
              que: `color ${primero}`,
              tramo: [0.5, 1] as const,
            },
          ]),
    ];
  });
}

export default registrarVista(mesaDeLaPaleta, {
  Vista,
  viajes,
  altoFijo: true,
  acciones: (): readonly Accion[] => [{ tipo: 'imagen' }],
  ajustes: [
    {
      clase: 'elegir',
      id: 'cambio',
      rotulo: 'Qué cambia',
      opciones: [
        { valor: 'rio', rotulo: 'Los ocho tonos del río' },
        { valor: 'tinte', rotulo: 'La tabla entera' },
      ],
      leer: ({ cambio }) => cambio,
      poner: (configuracion, valor): Configuracion => ({
        ...configuracion,
        cambio: valor === 'rio' ? 'rio' : 'tinte',
      }),
    },
    {
      clase: 'activar',
      id: 'cuando',
      rotulo: 'Esperar a la vuelta',
      ayuda: 'El programa solo escribe en la tabla mientras el monitor vuelve arriba.',
      leer: ({ cuando }) => cuando === 'en-la-vuelta',
      poner: (configuracion, espera): Configuracion => ({
        ...configuracion,
        cuando: espera ? 'en-la-vuelta' : 'en-cuanto-puede',
      }),
    },
    {
      clase: 'numero',
      id: 'por-turno',
      rotulo: 'Casillas por turno',
      minimo: 1,
      maximo: 16,
      leer: ({ porTurno }) => porTurno,
      poner: (configuracion, porTurno) => ({ ...configuracion, porTurno }),
    },
    {
      clase: 'numero',
      id: 'vuelta',
      rotulo: 'Lo que dura la vuelta',
      minimo: 1,
      maximo: 4,
      escribir: (turnos) => (turnos === 1 ? '1 turno' : `${turnos} turnos`),
      leer: ({ vuelta }) => vuelta,
      poner: (configuracion, vuelta) => ({ ...configuracion, vuelta }),
    },
  ],
});
