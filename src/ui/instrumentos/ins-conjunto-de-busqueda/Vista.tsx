/**
 * El programa como está escrito, con una caja dentro de otra. La búsqueda empieza en la de más adentro y va saliendo. Al otro
 * lado está `geo`, donde se declaró el tipo del argumento, y en medio, lo que decide si se llega hasta allí. En cada sitio
 * hay un hueco que se toca para poner un `avisar`, cambiarlo o quitarlo.
 */
import type { MouseEvent, ReactNode } from 'react';
import {
  comoAcaba,
  conjuntoDeBusqueda,
  idDeLugar,
  laBarrera,
  lasQueHay,
  llamadaEscrita,
  mirados,
  tipoDe,
} from '#dominio/instrumentos/ins-conjunto-de-busqueda/instrumento.ts';
import type { Cierre, Lugar, Que } from '#dominio/instrumentos/ins-conjunto-de-busqueda/buscar.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Marcado } from '../../texto/Marcado.tsx';
import { Dibujo } from '../formas/Dibujo.tsx';
import { ajustes } from './ajustes.ts';

type Props = PropsDeVista<typeof conjuntoDeBusqueda>;
type Comun = Pick<Props, 'estado' | 'sucesos' | 'pieza' | 'actuar'>;

/** Cómo está un sitio: se ha mirado o no, y si ya se sabe que no se va a mirar. */
type ComoEsta = 'sin-mirar' | 'no-esta' | 'esta' | 'no-se-llega';

function comoEsta(estado: Props['estado'], lugar: Lugar): ComoEsta {
  if (lasQueHay(estado).includes(lugar)) return 'esta';
  if (mirados(estado).includes(lugar)) return 'no-esta';
  const [barrera, delArgumento] = [laBarrera(estado), lugar === 'tipo' || lugar === 'amiga'];
  if (delArgumento) {
    const cerrada = barrera !== undefined && barrera !== null;
    return cerrada || estado.programa.argumento === 'entero' ? 'no-se-llega' : 'sin-mirar';
  }
  return barrera !== undefined || lasQueHay(estado).length > 0 ? 'no-se-llega' : 'sin-mirar';
}

function loQueHay(lugar: Lugar, hay: Que, como: ComoEsta): string {
  if (hay === 'variable') return 'variable';
  if (hay === 'funcion') return 'avisar()';
  return como === 'no-esta' ? 'no está' : 'nada';
}

/** La primera línea de una caja, con su hueco. */
function Sitio({
  lugar,
  codigo,
  estado,
  sucesos,
  pieza,
  actuar,
}: Comun & { readonly lugar: Lugar; readonly codigo: string }) {
  const [ahora] = sucesos;
  const como = comoEsta(estado, lugar);
  const hay = estado.programa.hay[lugar];
  return (
    <div
      className="donde-sitio"
      data-como={como}
      data-actual={ahora?.tipo === 'mirado' && ahora.lugar === lugar ? '' : undefined}
      {...pieza(idDeLugar(lugar))}
      onClick={
        actuar === null
          ? undefined
          : (evento: MouseEvent) => {
              evento.preventDefault();
              actuar({ tipo: 'cambiar', lugar });
            }
      }
    >
      <code>{codigo}</code>
      <b data-hay={hay}>{loQueHay(lugar, hay, como)}</b>
    </div>
  );
}

const Caja = ({ children }: { readonly children: ReactNode }) => <div className="donde-caja">{children}</div>;

const POR_QUE: Readonly<Record<Cierre, string>> = {
  metodo: 'Es un método. No se mira en `geo`.',
  'del-bloque': 'Está en el bloque. No se mira en `geo`.',
  'no-es-funcion': 'No es una función. No se mira en `geo`.',
  parentesis: 'Va entre paréntesis. No se mira en `geo`.',
  apellido: 'Lleva `::` delante. No se mira en `geo`.',
};

function loQueDiceLaBarrera(estado: Props['estado']): string {
  const cierra = laBarrera(estado);
  if (cierra === undefined) return '¿Se mira también por el argumento?';
  if (cierra !== null) return POR_QUE[cierra];
  return estado.programa.argumento === 'entero'
    ? 'Un `int` no es de ningún espacio.'
    : 'Se mira también en `geo`.';
}

function PorElArgumento(props: Comun) {
  const { estado, pieza } = props;
  const cierra = laBarrera(estado);
  const abierta = cierra === null && estado.programa.argumento !== 'entero';
  return (
    <div className="donde-lado">
      <p
        className="donde-barrera"
        data-abierta={cierra === undefined ? undefined : abierta ? 'si' : 'no'}
        {...pieza('barrera')}
      >
        <span>
          <Marcado texto={loQueDiceLaBarrera(estado)} />
        </span>
      </p>
      <p className="donde-titulo" {...pieza('tipos')}>
        <span>
          <Marcado texto={`\`p\` es \`${tipoDe(estado.programa.argumento)}\``} />
        </span>
      </p>
      <Caja>
        <Sitio {...props} lugar="tipo" codigo="namespace geo" />
        <Caja>
          <Sitio {...props} lugar="amiga" codigo="struct Punto" />
        </Caja>
      </Caja>
    </div>
  );
}

function DeDentroAfuera(props: Comun) {
  const { estado, pieza } = props;
  const { argumento, llamada } = estado.programa;
  return (
    <div className="donde-fuera">
      <p className="donde-titulo" {...pieza('fuera')}>
        De dentro afuera
      </p>
      <Caja>
        <Sitio {...props} lugar="global" codigo="fuera de todo" />
        <Caja>
          <Sitio {...props} lugar="espacio" codigo="namespace app" />
          <Caja>
            <Sitio {...props} lugar="base" codigo="struct Base" />
            <Sitio {...props} lugar="clase" codigo="struct Alarma" />
            <Caja>
              <Sitio {...props} lugar="bloque" codigo="void sonar()" />
              <p className="donde-llamada" {...pieza('llamada')}>
                <code>{tipoDe(argumento)} p;</code>
                <code>
                  <strong>{llamadaEscrita(llamada)}</strong>;
                </code>
              </p>
            </Caja>
          </Caja>
        </Caja>
      </Caja>
    </div>
  );
}

const LA_DE: Readonly<Record<Lugar, string>> = {
  bloque: 'la del bloque',
  clase: 'la de `Alarma`',
  base: 'la de `Base`',
  espacio: 'la de `app`',
  global: 'la global',
  tipo: 'la de `geo`',
  amiga: 'la amiga',
};

/** Más corto que lo que cuenta el paso, para que en un teléfono quepa en un renglón. */
function enLaLista(estado: Props['estado']): string {
  const final = comoAcaba(estado);
  const hay = lasQueHay(estado).map((lugar) => LA_DE[lugar]);
  if (hay.length === 0) return final === null ? 'La lista está vacía.' : 'No compila. La lista está vacía.';
  if (final?.clase === 'variable') return 'No compila. Es una variable.';
  if (final?.clase === 'varias')
    return `En la lista hay ${hay.length === 2 ? 'dos' : 'tres'}, y se elige una.`;
  return `En la lista${final === null ? '' : ' solo'} está ${hay.join(' y ')}.`;
}

const Vista = ({ estado, sucesos, paso, pieza, actuar }: Props) => (
  <Dibujo paso={paso}>
    <div className="donde">
      <DeDentroAfuera estado={estado} sucesos={sucesos} pieza={pieza} actuar={actuar} />
      <PorElArgumento estado={estado} sucesos={sucesos} pieza={pieza} actuar={actuar} />
    </div>
    <p className="donde-final" {...pieza('encontradas')}>
      <Marcado texto={enLaLista(estado)} />
    </p>
  </Dibujo>
);

export default registrarVista(conjuntoDeBusqueda, { Vista, ajustes });
