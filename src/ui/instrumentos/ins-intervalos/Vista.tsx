/**
 * La regla de los sitios y, debajo, cada estructura con sus casillas puestas encima de los números que resumen. Los
 * totales y la tabla dispersa tienen tramos que se pisan, y ahí cada casilla va donde se guarda.
 */
import { useState } from 'react';
import type { CSSProperties } from 'react';
import type {
  Casilla,
  Estructura,
  Operacion,
  Tramo,
} from '#dominio/instrumentos/ins-intervalos/estructuras.ts';
import { casillasDe, CUANTOS, filasDe, valorDe } from '#dominio/instrumentos/ins-intervalos/estructuras.ts';
import { mesaDeIntervalos } from '#dominio/instrumentos/ins-intervalos/instrumento.ts';
import type { Accion } from '#dominio/instrumentos/ins-intervalos/motor.ts';
import { MAYOR } from '#dominio/instrumentos/ins-intervalos/motor.ts';
import { examinar, idDe, resumenDe, toquesDe } from '#dominio/instrumentos/ins-intervalos/piezas.ts';
import { NOMBRES } from '#dominio/instrumentos/ins-intervalos/texto.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { pinzaDe } from './pinza.ts';
import { Regla } from './regla.tsx';

type Props = PropsDeVista<typeof mesaDeIntervalos>;
type Medidas = CSSProperties & Readonly<Record<'--renglones' | '--estructuras' | '--cifras', number>>;

/** Lo que se le perdona a las casillas en la revisión visual, y por qué. */
const SON_COLUMNAS =
  'permite-blanco-pequeno: son dieciséis columnas, una por número, y en un teléfono no caben más anchas; permite-blancos-juntos: van pegadas, como en una hoja de cuadrícula';

/** En qué columnas va: encima de su tramo o, si los tramos se pisan, donde se guarda. */
function sitioDe({ estructura, fila, de, hasta }: Casilla): string {
  const [primera, ultima] =
    estructura === 'totales'
      ? [hasta, hasta]
      : estructura === 'dispersa'
        ? [de + 1, de + 1]
        : [de + 1, hasta];
  return `${fila + 1} / ${primera} / auto / ${ultima + 1}`;
}

function Una({ estado, pieza, estructura }: Props & { readonly estructura: Estructura }) {
  const { operacion, numeros, ultimo } = estado;
  const toques = toquesDe(ultimo?.trabajos.find((trabajo) => trabajo.estructura === estructura));
  return (
    <div className="tramos__una" data-cual={estructura} {...pieza(estructura)}>
      <p>
        <b>{NOMBRES[estructura]}</b> <span data-valor>{resumenDe(estado, estructura)}</span>
      </p>
      <div className="tramos__casillas" data-auditoria={SON_COLUMNAS}>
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
    '--renglones': estructuras.reduce((total, estructura) => total + filasDe(estructura), 0),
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
          <Una key={estructura} {...props} estructura={estructura} />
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
