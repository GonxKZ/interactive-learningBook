/**
 * El árbol de las sumas hechas, con los números escritos en el suelo. Cuanto más alto queda el resultado, más
 * redondeos lleva encima el número que está abajo del todo. Lo que falta por sumar va con el borde fuerte, y dos
 * de esos números que estén seguidos se pueden sumar antes que los demás.
 */
import type { CSSProperties } from 'react';
import { mesaDelOrden } from '#dominio/instrumentos/ins-orden-de-suma/instrumento.ts';
import {
  CUANTOS,
  MANERAS,
  MAS_CIFRAS,
  MENOS_CIFRAS,
  cotaDe,
  decimal,
  errorDe,
  nodoDe,
  sumaExactaDe,
  tope,
  valorDe,
} from '#dominio/instrumentos/ins-orden-de-suma/lectura.ts';
import type { Estado, Manera } from '#dominio/instrumentos/ins-orden-de-suma/lectura.ts';
import { leerLista } from '#dominio/numeros/lista.ts';
import { deClave } from '#dominio/numeros/racional.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { arbolDe, plantasDe } from './arbol.ts';
import type { NodoColocado } from './arbol.ts';

type Props = PropsDeVista<typeof mesaDelOrden>;

const LO_QUE_HACE: Readonly<Record<Manera, string>> = {
  adelante: 'Del primero al último',
  atras: 'Del último al primero',
  'pequenos-primero': 'Los pequeños, primero',
  parejas: 'Por parejas',
};

/** Sitio de un número en el árbol, para la hoja de estilos. */
const sitio = (
  x: number,
  y: number,
  escalon: number,
  estrecho: number,
): CSSProperties & Record<'--x' | '--y' | '--con-muchos' | '--si-es-estrecho', number> => ({
  '--x': x,
  '--y': y,
  '--con-muchos': escalon,
  '--si-es-estrecho': estrecho,
});
/** Lo que recorre una rama hacia un lado y hacia arriba. */
const hastaDonde = (
  desde: NodoColocado,
  hasta: NodoColocado,
): CSSProperties & Record<'--ancho' | '--sube', number> => ({
  '--ancho': Math.abs(hasta.x - desde.x),
  '--sube': hasta.y - desde.y,
});
const conMedidas = (
  escalones: number,
  plantas: number,
): CSSProperties & Record<'--hay-muchos' | '--plantas', number> => ({
  '--hay-muchos': escalones,
  '--plantas': plantas,
});

function Arbol({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { nodos, ramas } = arbolDe(estado, (valor) => decimal(deClave(valor)));
  return (
    <div
      className="orden__arbol"
      style={conMedidas(Math.max(0, ...nodos.map(({ escalon }) => escalon)), plantasDe(estado))}
    >
      {ramas.map(({ clave, desde, hasta }) => (
        <i
          key={clave}
          className="orden__rama"
          data-hacia={desde.x < hasta.x ? 'derecha' : 'izquierda'}
          style={{ ...sitio(desde.x, desde.y, desde.escalon, desde.alterno), ...hastaDonde(desde, hasta) }}
        />
      ))}
      {nodos.map(({ id, x, y, escalon, alterno, valor, redondeado, suelto }) => (
        <span
          key={id}
          className="orden__nodo"
          data-redondeado={redondeado ? '' : undefined}
          data-suelto={suelto ? '' : undefined}
          style={sitio(x, y, escalon, alterno)}
          {...pieza(id)}
        >
          <b data-valor>{valor}</b>
        </span>
      ))}
    </div>
  );
}

function Balance({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const [raiz, ...sueltas] = estado.raices;
  if (raiz === undefined || sueltas.length > 0) {
    return <p className="orden__balance">Quedan {estado.raices.length} números por juntar</p>;
  }
  const cota = cotaDe(estado, raiz);
  return (
    <p className="orden__balance" {...pieza('balance')}>
      <span>
        exacta <b>{decimal(sumaExactaDe(estado, raiz))}</b>
      </span>
      <span>
        error <b>{decimal(errorDe(estado, raiz))}</b>
      </span>
      {cota !== null && (
        <span>
          cota <b>{tope(cota)}</b>
        </span>
      )}
    </p>
  );
}

function Vista({ estado, pieza }: Props) {
  return (
    <div className="orden banco__desliza">
      <Arbol estado={estado} pieza={pieza} />
      <Balance estado={estado} pieza={pieza} />
    </div>
  );
}

/** Los dos sumandos suben a la suma que los junta. */
export function viajes({
  anterior,
  estado,
}: {
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] {
  const nueva = estado.nodos.at(-1);
  if (nueva === undefined || nueva.hijos === null || nodoDe(anterior, nueva.id) !== undefined) return [];
  return nueva.hijos.map((desde) => ({ desde, hacia: nueva.id, que: decimal(valorDe(estado, desde)) }));
}

export default registrarVista(mesaDelOrden, {
  Vista,
  viajes,
  ajustables: ['cuatro-ordenes', 'cinco-numeros', 'libre'],
  ajustes: [
    {
      clase: 'texto',
      id: 'numeros',
      rotulo: 'Los números',
      ayuda: `Entre ${String(CUANTOS.minimo)} y ${String(CUANTOS.maximo)}, separados con punto y coma.`,
      renglones: 1,
      leer: ({ numeros }) => numeros,
      poner: (configuracion, numeros) => {
        const lista = leerLista(numeros, CUANTOS);
        return 'fallo' in lista ? { error: lista.fallo } : { ...configuracion, numeros };
      },
    },
    {
      clase: 'elegir',
      id: 'manera',
      rotulo: 'En qué orden',
      opciones: MANERAS.map((valor) => ({ valor, rotulo: LO_QUE_HACE[valor] })),
      leer: ({ manera }) => manera,
      poner: (configuracion, valor) => ({
        ...configuracion,
        manera: MANERAS.find((manera) => manera === valor) ?? configuracion.manera,
      }),
    },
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
  // Dos números seguidos se pueden sumar antes de que les toque.
  acciones: ({ raices }) =>
    raices.slice(1).flatMap((otro, lugar) => {
      const uno = raices[lugar];
      return uno === undefined ? [] : [{ tipo: 'juntar', uno, otro } as const];
    }),
});
