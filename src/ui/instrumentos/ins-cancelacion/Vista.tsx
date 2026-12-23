/**
 * La cuenta puesta en columnas, como en un cuaderno. Las unidades de los cuatro resultados caen unas debajo de
 * otras, y así se ve qué cifras de los dos productos son iguales, cuáles se tachan y qué queda al restar.
 */
import type { CSSProperties } from 'react';
import { mesaDeLaCancelacion } from '#dominio/instrumentos/ins-cancelacion/instrumento.ts';
import {
  DATOS,
  MAS_CIFRAS,
  MENOS_CIFRAS,
  OPERACIONES,
  datoDe,
  decimal,
  exactoDe,
  guardadoDe,
} from '#dominio/instrumentos/ins-cancelacion/lectura.ts';
import type { Dato, Estado, Operacion } from '#dominio/instrumentos/ins-cancelacion/lectura.ts';
import { examinar } from '#dominio/instrumentos/ins-cancelacion/piezas.ts';
import { deTexto } from '#dominio/numeros/racional.ts';
import type { Racional } from '#dominio/numeros/racional.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { columnasDe, renglonesDe } from './renglones.ts';

type Props = PropsDeVista<typeof mesaDeLaCancelacion>;

const ROTULOS: Readonly<Record<Operacion, string>> = {
  cuadrado: 'b · b',
  'cuatro-a': '4 · a',
  producto: '4a · c',
  resta: 'la resta',
};

/** Cuántas columnas hay, para la hoja de estilos. */
const conColumnas = (cuantas: number): CSSProperties & Record<'--columnas', number> => ({
  '--columnas': cuantas,
});

function Datos({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <p className="cancelacion__datos">
      {DATOS.map((dato) => (
        <span key={dato} {...pieza(`dato-${dato}`)}>
          {dato} = <b data-valor>{decimal(datoDe(estado, dato))}</b>
        </span>
      ))}
    </p>
  );
}

function Cuenta({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <div className="cancelacion__cuenta" style={conColumnas(columnasDe(estado).length)}>
      {renglonesDe(estado).map(({ cual, hecha, negativo, conComa, celdas }) => (
        <div
          key={cual}
          className="cancelacion__renglon"
          data-cual={cual}
          data-hecha={hecha ? '' : undefined}
          {...(hecha ? pieza(cual) : {})}
        >
          <span className="cancelacion__rotulo">{ROTULOS[cual]}</span>
          <span className="cancelacion__signo">{negativo ? '−' : ''}</span>
          {celdas.map((celda) => (
            <span
              key={celda.lugar}
              className="cancelacion__cifra"
              data-unidades={celda.lugar === 0 && conComa ? '' : undefined}
              data-anulada={celda.seAnula ? '' : undefined}
              data-relleno={celda.deRelleno ? '' : undefined}
              {...(celda.pieza === null ? {} : pieza(celda.pieza))}
            >
              {celda.digito}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function Vista({ estado, pieza }: Props) {
  return (
    <div className="cancelacion banco__desliza">
      <Datos estado={estado} pieza={pieza} />
      <Cuenta estado={estado} pieza={pieza} />
      <p className="cancelacion__exacto" {...(estado.comparada ? pieza('comparacion') : {})}>
        {estado.comparada ? (
          <>
            Tenía que dar <b>{decimal(exactoDe(estado))}</b>:{' '}
            <b data-valor>{examinar(estado, 'comparacion')?.valor}</b>
          </>
        ) : (
          'Falta compararlo con lo exacto'
        )}
      </p>
    </div>
  );
}

/** Los números con los que se hace una operación, con el nombre de su pieza. */
function deDonde(estado: Estado, cual: Operacion): readonly (readonly [string, Racional | null])[] {
  const dato = (nombre: Dato) => [`dato-${nombre}`, datoDe(estado, nombre)] as const;
  const hecha = (operacion: Operacion) => [operacion, guardadoDe(estado, operacion)] as const;
  switch (cual) {
    case 'cuadrado':
      return [dato('b')];
    case 'cuatro-a':
      return [dato('a')];
    case 'producto':
      return [hecha('cuatro-a'), dato('c')];
    case 'resta':
      return [hecha('cuadrado'), hecha('producto')];
  }
}

/** Los números con los que se hace la operación bajan a su renglón. */
export const viajes = ({
  anterior,
  estado,
}: {
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] =>
  OPERACIONES.filter(
    (cual) => guardadoDe(anterior, cual) === null && guardadoDe(estado, cual) !== null,
  ).flatMap((hacia) =>
    deDonde(estado, hacia).flatMap(([desde, valor]) =>
      valor === null ? [] : [{ desde, hacia, que: decimal(valor) }],
    ),
  );

type Configuracion = Props['configuracion'];
const escribirDato = (dato: Dato): Ajuste<Configuracion> => ({
  clase: 'texto',
  id: dato,
  rotulo: `El número ${dato}`,
  renglones: 1,
  leer: (configuracion) => configuracion[dato],
  poner: (configuracion, valor) =>
    deTexto(valor) === null
      ? { error: 'Escribe un número con cifras, como 2,28.' }
      : { ...configuracion, [dato]: valor },
});

export default registrarVista(mesaDeLaCancelacion, {
  Vista,
  viajes,
  ajustables: ['goldberg', 'libre'],
  ajustes: [
    ...DATOS.map(escribirDato),
    {
      clase: 'numero',
      id: 'cifras',
      rotulo: 'Cifras que guarda la máquina',
      minimo: MENOS_CIFRAS,
      maximo: MAS_CIFRAS,
      leer: ({ cifras }) => cifras,
      poner: (configuracion, cifras) => ({ ...configuracion, cifras }),
    },
  ],
});
