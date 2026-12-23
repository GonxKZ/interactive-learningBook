/**
 * Dos hojas a escala. En la de la izquierda se mira de cerca la pila de un hilo, con un renglón por marco, o el
 * montón, con lo que se ha llevado cada kernel. La de la derecha es la memoria de la tarjeta entera.
 */
import type { CSSProperties } from 'react';
import {
  KERNELS,
  mesaDeLaPilaYElMonton,
} from '#dominio/instrumentos/ins-pila-y-monton-del-dispositivo/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-pila-y-monton-del-dispositivo/instrumento.ts';
import {
  HILOS_A_LA_VEZ,
  KIB,
  MEMORIA,
  MIB,
  memoria,
} from '#dominio/instrumentos/ins-pila-y-monton-del-dispositivo/medidas.ts';
import { apartado, examinar } from '#dominio/instrumentos/ins-pila-y-monton-del-dispositivo/piezas.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista, Viaje } from '../../laboratorio/vista.ts';

type Props = PropsDeVista<typeof mesaDeLaPilaYElMonton>;
type Escala = CSSProperties & Readonly<Partial<Record<'--lleno' | '--desde', string>>>;

const porCiento = (parte: number, todo: number): string => `${(parte / todo) * 100}%`;

/** Con más marcos que estos, las rayas se tocan. Queda solo la del último, y la cuenta va en su renglón. */
const RAYAS_QUE_SE_DISTINGUEN = 100;

/** El borde de abajo de cada marco, en una hoja que mide de alto un marco por unidad. */
const rayas = (marcos: number): string =>
  marcos > RAYAS_QUE_SE_DISTINGUEN
    ? `M0 ${marcos}h1`
    : Array.from({ length: marcos }, (_, lugar) => `M0 ${lugar + 1}h1`).join('');

/** Un renglón debajo de cada hoja: la trama con la que se ha dibujado, qué es y cuánto mide. */
function Renglon({ id, estado, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly id: string }) {
  const suya = examinar(estado, id);
  if (suya === null) return <span className="reparto__renglon" aria-hidden="true" />;
  return (
    <span
      className="reparto__renglon"
      data-cual={id.replace(/^.*\//u, '')}
      data-nada={suya.valor === 'ninguno' ? '' : undefined}
      {...pieza(id)}
    >
      <i />
      <span>
        {suya.nombre.startsWith('Kernel ') ? <span>Kernel </span> : null}
        {suya.nombre.replace('Kernel ', '')}
      </span>
      <b data-valor>{suya.valor}</b>
    </span>
  );
}

function PilaDeUnHilo({ estado, pieza }: Props) {
  const { con, dentro, final } = estado;
  const escala: Escala = { '--lleno': porCiento(dentro * con.marco, con.pila) };
  return (
    <div className="reparto__hoja" data-cual="hilo" {...pieza('hilo')}>
      <span className="reparto__titulo">
        <span>Pila de un hilo</span>
        <b data-valor>{memoria(con.pila)}</b>
      </span>
      <span className="reparto__tira" data-final={final ?? undefined} style={escala}>
        {dentro > 0 && (
          <i className="reparto__marcos">
            <svg viewBox={`0 0 1 ${dentro}`} preserveAspectRatio="none" aria-hidden="true">
              <path d={rayas(dentro)} />
            </svg>
          </i>
        )}
        {final === 'fuera-de-la-pila' && <i className="reparto__sobra" />}
      </span>
      <Renglon id="hilo/marcos" estado={estado} pieza={pieza} />
      <Renglon id="hilo/hueco" estado={estado} pieza={pieza} />
      <Renglon id="hilo/no-cabe" estado={estado} pieza={pieza} />
    </div>
  );
}

function Monton({ estado, pieza }: Props) {
  const { con, kernels } = estado;
  const mide = (lugar: number): number => (kernels[lugar]?.conSitio ?? 0) * con.pide;
  /** Lo que ya se había llevado alguien cuando llega este. Si cada uno suelta lo suyo, nada. */
  const antesDe = (lugar: number): number =>
    con.suelta ? 0 : kernels.slice(0, lugar).reduce((suma, _, otro) => suma + mide(otro), 0);
  return (
    <div className="reparto__hoja" data-cual="monton" {...pieza('monton')}>
      <span className="reparto__titulo">
        <span>Montón</span>
        <b data-valor>{memoria(con.monton)}</b>
      </span>
      <span className="reparto__tira">
        {kernels.map((_, lugar) => {
          // De los que ya han soltado lo suyo solo se dibuja el último, que está en el mismo sitio que los demás.
          if (mide(lugar) === 0 || (con.suelta && lugar < kernels.length - 1)) return null;
          const escala: Escala = {
            '--desde': porCiento(antesDe(lugar), con.monton),
            '--lleno': porCiento(mide(lugar), con.monton),
          };
          return (
            <i
              key={lugar}
              className="reparto__trozo"
              data-suelto={con.suelta ? '' : undefined}
              style={escala}
            >
              {lugar + 1}
            </i>
          );
        })}
      </span>
      <Renglon id="monton/hueco" estado={estado} pieza={pieza} />
      <span className="reparto__kernels">
        {Array.from({ length: KERNELS }, (_, lugar) => (
          <Renglon key={lugar} id={`monton/kernel-${lugar + 1}`} estado={estado} pieza={pieza} />
        ))}
      </span>
    </div>
  );
}

function Tarjeta({ estado, pieza }: Props) {
  const escala: Escala = { '--lleno': porCiento(apartado(estado), MEMORIA) };
  const suyo = estado.con.que === 'pila' ? 'tarjeta/pilas' : 'tarjeta/monton';
  return (
    <div className="reparto__hoja" data-cual="tarjeta" {...pieza('tarjeta')}>
      <span className="reparto__titulo">
        <span>Tarjeta</span>
        <b data-valor>{memoria(MEMORIA)}</b>
      </span>
      <span
        className="reparto__tira"
        data-final={estado.final === 'no-hay-tarjeta' ? estado.final : undefined}
        style={escala}
      >
        {apartado(estado) > 0 && <i className="reparto__apartado" />}
      </span>
      <Renglon id={suyo} estado={estado} pieza={pieza} />
      <Renglon id="tarjeta/libre" estado={estado} pieza={pieza} />
    </div>
  );
}

function Vista(props: Props) {
  const { estado, medio } = props;
  const dePila = estado.con.que === 'pila';
  return (
    <div
      className="reparto"
      data-que={estado.con.que}
      data-suelta={estado.con.suelta ? '' : undefined}
      data-en-papel={medio === 'papel' ? '' : undefined}
    >
      {dePila ? <PilaDeUnHilo {...props} /> : <Monton {...props} />}
      <span className="reparto__veces" aria-hidden="true">
        {dePila ? `× ${numeroEscrito(HILOS_A_LA_VEZ)}` : ''}
      </span>
      <Tarjeta {...props} />
    </div>
  );
}

const dePila = ({ que }: Configuracion): boolean => que === 'pila';
const deMonton = ({ que }: Configuracion): boolean => que === 'monton';

const AJUSTES: readonly Ajuste<Configuracion>[] = [
  {
    id: 'pila',
    clase: 'numero',
    rotulo: 'Pila de cada hilo',
    disponible: dePila,
    minimo: 1,
    maximo: 192,
    escribir: (kib) => `${kib} KiB`,
    leer: ({ pila }) => pila / KIB,
    poner: (con, kib) => ({ ...con, pila: kib * KIB }),
  },
  {
    id: 'marco',
    clase: 'numero',
    rotulo: 'Marco de cada llamada',
    disponible: dePila,
    minimo: 16,
    maximo: 256,
    salto: 8,
    escribir: (bytes) => `${bytes} bytes`,
    leer: ({ marco }) => marco,
    poner: (con, marco) => ({ ...con, marco }),
  },
  {
    id: 'niveles',
    clase: 'numero',
    rotulo: 'Niveles que tiene que bajar',
    disponible: dePila,
    minimo: 1,
    maximo: 1000,
    escribir: numeroEscrito,
    leer: ({ niveles }) => niveles,
    poner: (con, niveles) => ({ ...con, niveles }),
  },
  {
    id: 'monton',
    clase: 'numero',
    rotulo: 'Montón',
    disponible: deMonton,
    minimo: 8,
    maximo: 256,
    salto: 8,
    escribir: (mib) => `${mib} MiB`,
    leer: ({ monton }) => monton / MIB,
    poner: (con, mib) => ({ ...con, monton: mib * MIB }),
  },
  {
    id: 'pide',
    clase: 'numero',
    rotulo: 'Lo que pide cada hilo',
    disponible: deMonton,
    minimo: 64,
    maximo: 4096,
    salto: 64,
    escribir: memoria,
    leer: ({ pide }) => pide,
    poner: (con, pide) => ({ ...con, pide }),
  },
  {
    id: 'suelta',
    clase: 'activar',
    rotulo: 'Cada hilo llama a `free` antes de acabar',
    disponible: deMonton,
    leer: ({ suelta }) => suelta,
    poner: (con, suelta) => ({ ...con, suelta }),
  },
];

const viajes = ({ sucesos }: Pick<Props, 'sucesos'>): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo === 'aparta')
      return [{ desde: 'hilo', hacia: 'tarjeta/pilas', que: `× ${numeroEscrito(HILOS_A_LA_VEZ)}` }];
    if (suceso.tipo === 'reparte' && suceso.conSitio > 0)
      return [
        { desde: 'monton', hacia: `monton/kernel-${suceso.kernel}`, que: numeroEscrito(suceso.conSitio) },
      ];
    return [];
  });

export default registrarVista(mesaDeLaPilaYElMonton, {
  Vista,
  viajes,
  ajustes: AJUSTES,
  ajustables: ['treinta-y-dos-marcos', 'un-kernel-tras-otro'],
});
