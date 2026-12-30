/**
 * La regla de los sitios y, debajo, cada estructura con sus casillas puestas encima de los números que resumen. Los
 * totales y la tabla dispersa tienen tramos que se pisan, y ahí cada casilla va donde se guarda. Los dos trozos con los que
 * contesta la dispersa se dibujan aparte, tan largos como son.
 */
import { useState } from 'react';
import type { CSSProperties } from 'react';
import type {
  Casilla,
  Estructura,
  Operacion,
  Tramo,
} from '#dominio/instrumentos/ins-intervalos/estructuras.ts';
import {
  casillasDe,
  CUANTOS,
  filasDe,
  lecturasDe,
  valorDe,
} from '#dominio/instrumentos/ins-intervalos/estructuras.ts';
import { mesaDeIntervalos } from '#dominio/instrumentos/ins-intervalos/instrumento.ts';
import type { Accion } from '#dominio/instrumentos/ins-intervalos/motor.ts';
import { MAYOR } from '#dominio/instrumentos/ins-intervalos/motor.ts';
import { examinar, idDe, resumenDe, toquesDe } from '#dominio/instrumentos/ins-intervalos/piezas.ts';
import { NOMBRES } from '#dominio/instrumentos/ins-intervalos/texto.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import type { Pinza } from './pinza.ts';
import { pinzaDe } from './pinza.ts';
import { Regla } from './regla.tsx';

type Props = PropsDeVista<typeof mesaDeIntervalos>;
type Medidas = CSSProperties & Readonly<Record<'--renglones' | '--estructuras' | '--cifras', number>>;
type DeUnTrozo = CSSProperties & Readonly<Record<'--pisa', string>>;

/** Lo que se le perdona a las casillas en la revisión visual, y por qué. */
const SON_COLUMNAS =
  'permite-blanco-pequeno: son dieciséis columnas, una por número, y en un teléfono no caben más anchas; permite-blancos-juntos: van pegadas, como en una hoja de cuadrícula';

/** Los renglones que van delante de sus casillas. La dispersa necesita dos, uno por trozo. */
const DELANTE: Readonly<Record<Estructura, number>> = {
  lista: 0,
  totales: 0,
  fenwick: 0,
  segmentos: 0,
  dispersa: 2,
};

/** En qué columnas va: encima de su tramo o, si los tramos se pisan, donde se guarda. */
function sitioDe({ estructura, fila, de, hasta }: Casilla): string {
  const [primera, ultima] =
    estructura === 'totales'
      ? [hasta, hasta]
      : estructura === 'dispersa'
        ? [de + 1, de + 1]
        : [de + 1, hasta];
  return `${DELANTE[estructura] + fila + 1} / ${primera} / auto / ${ultima + 1}`;
}

/** Los dos trozos con los que la tabla dispersa tapa lo que coge la pinza, y a rayas los números que están en los dos. */
function Trozos({
  estado: { operacion, numeros },
  pinza,
}: Pick<Props, 'estado'> & { readonly pinza: Pinza }) {
  if (pinza.como === 'cambia') return null;
  const trozos: readonly Tramo[] = lecturasDe('dispersa', pinza).map(({ casilla }) => casilla);
  const [uno, otro] = trozos;
  if (uno === undefined || otro === undefined) return null;
  const pisados = uno.hasta - otro.de;
  return trozos.map(({ de, hasta }, cual) => {
    const medidas: DeUnTrozo = {
      gridArea: `${cual + 1} / ${de + 1} / auto / ${hasta + 1}`,
      '--pisa': `${(100 * pisados) / (hasta - de)}%`,
    };
    return (
      <span key={cual} className="tramos__trozo" style={medidas} data-como={pinza.como}>
        {pinza.como === 'preguntado' && <b>{valorDe(operacion, numeros, { de, hasta })}</b>}
      </span>
    );
  });
}

/** Lo que mide el tramo de cada casilla de un renglón de la dispersa, al lado de la última. */
const Largos = () =>
  Array.from({ length: filasDe('dispersa') }, (_, fila) => {
    const largo = 2 ** (fila + 1);
    return (
      <span
        key={largo}
        className="tramos__largo"
        style={{ gridArea: `${DELANTE.dispersa + fila + 1} / ${CUANTOS - largo + 2} / auto / -1` }}
      >
        <i>de </i>
        {largo}
      </span>
    );
  });

function Una({
  estado,
  pieza,
  estructura,
  pinza,
}: Props & { readonly estructura: Estructura; readonly pinza: Pinza }) {
  const { operacion, numeros, ultimo } = estado;
  const toques = toquesDe(ultimo?.trabajos.find((trabajo) => trabajo.estructura === estructura));
  return (
    <div className="tramos__una" data-cual={estructura} {...pieza(estructura)}>
      <p>
        <b>{NOMBRES[estructura]}</b> <span data-valor>{resumenDe(estado, estructura)}</span>
      </p>
      <div className="tramos__casillas" data-auditoria={SON_COLUMNAS}>
        {estructura === 'dispersa' && <Trozos estado={estado} pinza={pinza} />}
        {casillasDe(estructura).map((casilla) => {
          const id = idDe(casilla);
          const toque = toques.get(id);
          const valor = valorDe(operacion, numeros, casilla);
          return (
            <span
              key={id}
              className="tramos__casilla"
              style={{ gridArea: sitioDe(casilla) }}
              data-toque={toque}
              {...pieza(id)}
            >
              {/* Un mínimo no se puede quitar de otro: ahí no hay nada que restar. */}
              <span data-valor>{toque === 'quitada' && operacion === 'suma' ? `−${valor}` : valor}</span>
            </span>
          );
        })}
        {estructura === 'dispersa' && <Largos />}
      </div>
    </div>
  );
}

function Vista(props: Props) {
  const { estado, pieza, medio, actuar } = props;
  const { operacion, numeros, estructuras } = estado;
  const [elegido, elegir] = useState<Tramo | null>(null);
  const pinza = pinzaDe(estado, elegido);
  const mayor = Math.max(
    ...estructuras.flatMap(casillasDe).map((casilla) => valorDe(operacion, numeros, casilla)),
  );
  const medidas: Medidas = {
    '--renglones': estructuras.reduce(
      (total, estructura) => total + DELANTE[estructura] + filasDe(estructura),
      0,
    ),
    '--estructuras': estructuras.length,
    // Dos como poco, que lo que se quita lleva delante su signo.
    '--cifras': Math.max(2, String(mayor).length),
  };
  const tarea = examinar(estado, 'tarea');
  return (
    <div className="tramos" style={medidas}>
      <p className="tramos__tarea" {...pieza('tarea')}>
        <b>{tarea?.nombre}</b> <span data-valor>{tarea?.valor}</span>
      </p>
      <div className="tramos__hoja banco__desliza">
        <Regla estado={estado} pinza={pinza} elegir={elegir} actuar={medio === 'papel' ? null : actuar} />
        {estructuras.map((estructura) => (
          <Una key={estructura} {...props} estructura={estructura} pinza={pinza} />
        ))}
      </div>
    </div>
  );
}

const OPERACIONES: Readonly<Record<Operacion, string>> = { suma: 'La suma', minimo: 'El menor' };
const esOperacion = (valor: string): valor is Operacion => valor in OPERACIONES;

/** En el orden en el que se dibujan. */
const TODAS = ['lista', 'totales', 'fenwick', 'segmentos', 'dispersa'] as const;

function leerNumeros(escrito: string): readonly number[] | { readonly error: string } {
  const trozos = escrito.trim().split(/[\s,]+/u);
  return trozos.length === CUANTOS && trozos.every((trozo) => /^\d{1,2}$/u.test(trozo))
    ? trozos.map(Number)
    : { error: `Escribe ${CUANTOS} números del 0 al ${MAYOR}, separados por espacios.` };
}

export default registrarVista(mesaDeIntervalos, {
  Vista,
  acciones: ({ marcado, numeros }): readonly Accion[] => {
    const vale = numeros[(marcado ?? 0) - 1];
    return marcado === null || vale === undefined
      ? []
      : [{ tipo: 'cambiar', sitio: marcado, pone: vale === MAYOR ? 0 : vale + 1 }];
  },
  ajustables: ['libre'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'operacion',
      rotulo: 'Qué se pide',
      opciones: Object.entries(OPERACIONES).map(([valor, rotulo]) => ({ valor, rotulo })),
      leer: ({ operacion }) => operacion,
      poner: (configuracion, valor) =>
        esOperacion(valor) ? { ...configuracion, operacion: valor } : configuracion,
    },
    {
      clase: 'texto',
      id: 'numeros',
      rotulo: 'Los dieciséis números',
      renglones: 2,
      leer: ({ numeros }) => numeros.join(' '),
      poner: (configuracion, escrito) => {
        const numeros = leerNumeros(escrito);
        return 'error' in numeros ? numeros : { ...configuracion, numeros };
      },
    },
    ...TODAS.slice(1).map((estructura) => ({
      clase: 'activar' as const,
      id: estructura,
      rotulo: NOMBRES[estructura],
      leer: ({ estructuras }: Props['configuracion']) => estructuras.includes(estructura),
      poner: (configuracion: Props['configuracion'], esta: boolean) => ({
        ...configuracion,
        estructuras: TODAS.filter((otra) =>
          otra === estructura ? esta : configuracion.estructuras.includes(otra),
        ),
      }),
    })),
  ],
});
