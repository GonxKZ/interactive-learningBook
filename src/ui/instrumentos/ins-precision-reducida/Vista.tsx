/**
 * Los valores, uno por renglón, atados por grupos a su escala. A la izquierda lo escrito, en medio lo que cabe en el
 * formato y a la derecha lo que lee el programa después, con una raya tan larga como lo que se equivoca.
 */
import type { CSSProperties } from 'react';
import { mesaDeLaPrecision } from '#dominio/instrumentos/ins-precision-reducida/instrumento.ts';
import {
  CUANTOS,
  FORMATOS,
  balanceDe,
  bitsGuardados,
  errorRelativoDe,
  escalaDe,
  escritoDe,
  formatoDe,
  fueraDeRango,
  gruposDe,
  guardadoDe,
  haHecho,
  legible,
  llamar,
  porcentaje,
  recuperadoDe,
} from '#dominio/instrumentos/ins-precision-reducida/lectura.ts';
import type { Estado } from '#dominio/instrumentos/ins-precision-reducida/lectura.ts';
import { leerLista } from '#dominio/numeros/lista.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';

type Props = PropsDeVista<typeof mesaDeLaPrecision>;

const sinComillas = (texto: string): string => texto.replaceAll('`', '');

/** Qué parte del valor se ha perdido, de 0 a 1. Lo que no cabe se pierde entero. */
export function loPerdido(estado: Estado, lugar: number): number {
  if (estado.guardados[lugar] === undefined) return 0;
  const error = errorRelativoDe(estado, lugar);
  if (error === null) return guardadoDe(estado, lugar) === null ? 1 : 0;
  return Math.min(1, Number(error.n) / Number(error.d));
}

/** El hueco de los bits antes de guardar nada, con un punto por bit. */
const sinBits = (estado: Estado): string => {
  const { exponente, fraccion } = formatoDe(estado);
  return [1, exponente, fraccion].map((cuantos) => '·'.repeat(cuantos)).join(' ');
};
const BITS_LARGOS = 8;

/** Los bits se parten, si no caben, entre el exponente y la fracción. Así ocupan lo mismo escritos que por escribir. */
function Bits({ texto }: { readonly texto: string }) {
  const corte = texto.lastIndexOf(' ');
  return (
    <span className="precision__bits">
      <span>{texto.slice(0, corte)}</span> <span>{texto.slice(corte + 1)}</span>
    </span>
  );
}

const conFallo = (parte: number): CSSProperties & Record<'--fallo', number> => ({ '--fallo': parte });

function Valor({ estado, pieza, lugar }: Pick<Props, 'estado' | 'pieza'> & { readonly lugar: number }) {
  const patron = estado.guardados[lugar];
  const guardado = guardadoDe(estado, lugar);
  const recuperado = recuperadoDe(estado, lugar);
  const fuera = sinComillas(fueraDeRango(estado, lugar));
  return (
    <div
      className="precision__valor"
      style={conFallo(loPerdido(estado, lugar))}
      {...pieza(`valor-${String(lugar + 1)}`)}
    >
      <span className="precision__escrito">{legible(escritoDe(estado, lugar))}</span>
      <Bits texto={patron === undefined ? sinBits(estado) : bitsGuardados(estado, patron)} />
      {estado.escalar && (
        <span className="precision__guardado">
          {patron === undefined ? '·' : guardado === null ? fuera : legible(guardado)}
        </span>
      )}
      <b className="precision__leido" data-valor>
        {patron === undefined ? '·' : recuperado === null ? fuera : legible(recuperado)}
      </b>
    </div>
  );
}

function Grupo({
  estado,
  pieza,
  cual,
  lugares,
}: Pick<Props, 'estado' | 'pieza'> & { readonly cual: number; readonly lugares: readonly number[] }) {
  return (
    <div className="precision__grupo" {...pieza(`grupo-${String(cual + 1)}`)}>
      {estado.escalar && (
        <span className="precision__escala" {...pieza(`escala-${String(cual + 1)}`)}>
          ÷ <b data-valor>{haHecho(estado, 'escalas') ? legible(escalaDe(estado, cual)) : '·'}</b>
        </span>
      )}
      {lugares.map((lugar) => (
        <Valor key={lugar} estado={estado} pieza={pieza} lugar={lugar} />
      ))}
    </div>
  );
}

function Balance({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  if (!haHecho(estado, 'comparar')) return <p className="precision__balance">Falta comparar</p>;
  const { fuera, ceros, quedan, peor } = balanceDe(estado);
  return (
    <p className="precision__balance" {...pieza('balance')}>
      <span>
        convertidos en 0: <b>{ceros}</b>
      </span>
      <span>
        fuera: <b>{fuera}</b>
      </span>
      {quedan > 0 && (
        <span>
          el resto se equivoca hasta un <b>{peor === null ? '0 %' : porcentaje(peor.error)}</b>
        </span>
      )}
    </p>
  );
}

function Vista({ estado, pieza }: Props) {
  return (
    <div
      className="precision banco__desliza"
      data-escalar={estado.escalar ? '' : undefined}
      data-largos={
        1 + formatoDe(estado).exponente + formatoDe(estado).fraccion > BITS_LARGOS ? '' : undefined
      }
    >
      <p className="precision__cabecera">
        <span>escrito</span>
        <span>en {llamar(estado)}</span>
        <span>leído</span>
      </p>
      {gruposDe(estado).map((lugares, cual) => (
        <Grupo key={lugares[0] ?? cual} estado={estado} pieza={pieza} cual={cual} lugares={lugares} />
      ))}
      <Balance estado={estado} pieza={pieza} />
    </div>
  );
}

/** La escala va a cada valor justo antes de que se guarde. */
export const viajes = ({
  anterior,
  estado,
}: {
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] =>
  !estado.escalar || estado.guardados.length !== anterior.guardados.length + 1
    ? []
    : gruposDe(estado).flatMap((lugares, cual) =>
        lugares.includes(anterior.guardados.length)
          ? [
              {
                desde: `escala-${String(cual + 1)}`,
                hacia: `valor-${String(estado.guardados.length)}`,
                que: `÷ ${legible(escalaDe(estado, cual))}`,
              },
            ]
          : [],
      );

const ROTULOS: Readonly<Record<(typeof FORMATOS)[number], string>> = {
  binary16: 'binary16',
  bfloat16: 'bfloat16',
  e5m2: 'E5M2',
  e4m3: 'E4M3',
};

export default registrarVista(mesaDeLaPrecision, {
  Vista,
  viajes,
  ajustables: ['un-valor-enorme', 'libre'],
  ajustes: [
    {
      clase: 'texto',
      id: 'valores',
      rotulo: 'Los valores',
      ayuda: `Entre ${String(CUANTOS.minimo)} y ${String(CUANTOS.maximo)}, separados con punto y coma.`,
      renglones: 2,
      leer: ({ valores }) => valores,
      poner: (configuracion, valores) => {
        const lista = leerLista(valores, CUANTOS);
        return 'fallo' in lista ? { error: lista.fallo } : { ...configuracion, valores };
      },
    },
    {
      clase: 'elegir',
      id: 'formato',
      rotulo: 'Formato',
      opciones: FORMATOS.map((valor) => ({ valor, rotulo: ROTULOS[valor] })),
      leer: ({ formato }) => formato,
      poner: (configuracion, valor) => ({
        ...configuracion,
        formato: FORMATOS.find((formato) => formato === valor) ?? configuracion.formato,
      }),
    },
    {
      clase: 'activar',
      id: 'escalar',
      rotulo: 'Con una escala por grupo',
      ayuda: 'El mayor valor del grupo se lleva al límite del formato y los demás lo siguen.',
      leer: ({ escalar }) => escalar,
      poner: (configuracion, escalar) => ({ ...configuracion, escalar }),
    },
    {
      clase: 'numero',
      id: 'de-cuantos',
      rotulo: 'Valores por grupo',
      minimo: 1,
      maximo: CUANTOS.maximo,
      disponible: ({ escalar }) => escalar,
      leer: ({ deCuantos }) => deCuantos,
      poner: (configuracion, deCuantos) => ({ ...configuracion, deCuantos }),
    },
  ],
});
