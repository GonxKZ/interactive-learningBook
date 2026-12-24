/**
 * La regla de los sitios y, debajo, cada estructura con sus casillas puestas encima de los números que resumen. Los
 * totales y la tabla dispersa tienen tramos que se pisan, y ahí cada casilla va donde se guarda.
 */
import type { CSSProperties } from 'react';
import type { Casilla, Estructura, Operacion } from '#dominio/instrumentos/ins-intervalos/estructuras.ts';
import { casillasDe, CUANTOS, filasDe, valorDe } from '#dominio/instrumentos/ins-intervalos/estructuras.ts';
import { mesaDeIntervalos } from '#dominio/instrumentos/ins-intervalos/instrumento.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-intervalos/motor.ts';
import { MAYOR, tramoDe } from '#dominio/instrumentos/ins-intervalos/motor.ts';
import { examinar, idDe, resumenDe, toquesDe } from '#dominio/instrumentos/ins-intervalos/piezas.ts';
import { NOMBRES, ordinal } from '#dominio/instrumentos/ins-intervalos/texto.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';

type Props = PropsDeVista<typeof mesaDeIntervalos>;
type Medidas = CSSProperties & Readonly<Record<'--renglones' | '--estructuras', number>>;

const SITIOS = Array.from({ length: CUANTOS }, (_, cual) => cual + 1);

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

/** Si un sitio de la regla está dentro de lo que se pregunta, o es el que cambia. */
function marcaDe({ ultimo, marcado }: Estado, sitio: number): 'dentro' | 'cambia' | undefined {
  if (marcado !== null) return marcado === sitio ? 'cambia' : undefined;
  if (ultimo === null) return undefined;
  if (ultimo.tarea.tipo === 'cambiar') return ultimo.tarea.sitio === sitio ? 'cambia' : undefined;
  const { de, hasta } = tramoDe(ultimo.tarea);
  return de < sitio && sitio <= hasta ? 'dentro' : undefined;
}

function Regla({ estado, medio, actuar }: Props) {
  return (
    <div className="tramos__regla">
      {SITIOS.map((sitio) =>
        medio === 'papel' ? (
          <span key={sitio} data-marca={marcaDe(estado, sitio)}>
            {sitio}
          </span>
        ) : (
          <button
            key={sitio}
            type="button"
            data-marca={marcaDe(estado, sitio)}
            disabled={actuar === null}
            aria-label={
              estado.marcado === null
                ? `Empezar una pregunta en el ${ordinal(sitio)}`
                : `Acabar la pregunta en el ${ordinal(sitio)}`
            }
            onClick={() => actuar?.({ tipo: 'marcar', sitio })}
          >
            {sitio}
          </button>
        ),
      )}
    </div>
  );
}

function Una({ estado, pieza, estructura }: Props & { readonly estructura: Estructura }) {
  const { operacion, numeros, ultimo } = estado;
  const toques = toquesDe(ultimo?.trabajos.find((trabajo) => trabajo.estructura === estructura));
  return (
    <div className="tramos__una" data-cual={estructura} {...pieza(estructura)}>
      <p>
        <b>{NOMBRES[estructura]}</b> <span data-valor>{resumenDe(estado, estructura)}</span>
      </p>
      <div className="tramos__casillas">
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
              <span data-valor>{toque === 'quitada' ? `−${valor}` : valor}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}

function Vista(props: Props) {
  const { estado, pieza } = props;
  const medidas: Medidas = {
    '--renglones': estado.estructuras.reduce((total, estructura) => total + filasDe(estructura), 0),
    '--estructuras': estado.estructuras.length,
  };
  const tarea = examinar(estado, 'tarea');
  return (
    <div className="tramos" style={medidas}>
      <p className="tramos__tarea" {...pieza('tarea')}>
        <b>{tarea?.nombre}</b> <span data-valor>{tarea?.valor}</span>
      </p>
      <div className="tramos__hoja banco__desliza">
        <Regla {...props} />
        {estado.estructuras.map((estructura) => (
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
