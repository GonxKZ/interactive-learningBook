/**
 * Arriba, los hilos, que son cangrejos. Debajo, el árbol. Quien tiene cogida una página se cuelga de ella con una pinza,
 * que es de su color y va siempre en el mismo sitio del borde de abajo, para que no parezca de la página de al lado. Si la
 * pinza está abierta y a trazos es que todavía la espera.
 *
 * Cada página tiene su sitio desde el principio, también la que se va a crear, para que nada se corra al partirlas. Una
 * recién creada va a rayas mientras no cuelgue de ninguna de arriba.
 */
import { paginaDe } from '#dominio/instrumentos/ins-pestillos-en-cangrejo/arbol.ts';
import {
  ARRIBA_HAY_SITIO,
  ARRIBA_LLENO,
  DOS_PISOS,
} from '#dominio/instrumentos/ins-pestillos-en-cangrejo/arboles.ts';
import {
  comoEsta,
  espera,
  PROTOCOLOS,
  quienesTienen,
} from '#dominio/instrumentos/ins-pestillos-en-cangrejo/hilos.ts';
import type {
  Configuracion,
  Hilo,
  Protocolo,
} from '#dominio/instrumentos/ins-pestillos-en-cangrejo/hilos.ts';
import { mesaDeLosPestillos } from '#dominio/instrumentos/ins-pestillos-en-cangrejo/instrumento.ts';
import { cuelga, idDeHilo, idDePagina } from '#dominio/instrumentos/ins-pestillos-en-cangrejo/piezas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeLosPestillos>;
type Con = Pick<Props, 'estado' | 'pieza'>;

/* — Los cangrejos —————————————————————————————————————————————————————————————————— */

const Cangrejo = () => (
  <svg viewBox="0 0 32 20" aria-hidden="true" focusable="false">
    <path d="M7 14 3.5 17M9 16l-2.5 3M25 14l3.5 3M23 16l2.5 3" />
    <path d="M9 11Q5 10 5 6M23 11q4-1 4-5" />
    <path d="M5 7Q1 6 2 2q2 0 2.5 2.5Q5.5 2 7.5 2.5 8.5 6 5 7zM27 7q4-1 3-5-2 0-2.5 2.5Q26.5 2 24.5 2.5 23.5 6 27 7z" />
    <path d="M16 8q8.5 0 8.5 5T16 18t-8.5-5T16 8z" />
    <path d="M13.5 8V5.5M18.5 8V5.5" />
  </svg>
);

/** Un reloj de arena, con los pasos que ha estado parado al lado. */
const Reloj = () => (
  <svg viewBox="0 0 10 12" aria-hidden="true" focusable="false">
    <path d="M1.5 1h7M1.5 11h7M2.5 1q0 3 2.5 5 2.5-2 2.5-5M2.5 11q0-3 2.5-5 2.5 2 2.5 5" />
  </svg>
);

/** La pinza con la que se agarra a una página. */
const Pinza = ({
  de,
  lugar,
  espera: abierta,
}: {
  readonly de: Hilo['que'];
  readonly lugar: number;
  readonly espera: boolean;
}) => {
  const sitio: Medidas = { '--lugar': lugar };
  return (
    <svg
      className="cangrejo__pinza"
      data-de={de}
      data-espera={abierta ? '' : undefined}
      style={sitio}
      viewBox="0 0 12 12"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d={
          abierta
            ? 'M6 12V8M1 1q0 6 5 7 5-1 5-7'
            : 'M6 12V9M6 9Q1 8.5 2 3 2.5.5 5 .5L6 4 7 .5q2.5 0 3 2.5 1 5.5-4 6z'
        }
      />
    </svg>
  );
};

const Hilos = ({ estado, pieza }: Con) => (
  <div className="cangrejo__hilos">
    {estado.hilos.map((hilo) => (
      <p
        key={hilo.id}
        data-de={hilo.que}
        data-espera={espera(estado, hilo) === null ? undefined : ''}
        data-acabado={hilo.fase === 'acabado' ? '' : undefined}
        {...pieza(idDeHilo(hilo.id))}
      >
        <span>
          <Cangrejo />
          {hilo.esperado > 0 && (
            <>
              <Reloj /> {hilo.esperado}
            </>
          )}
        </span>
        <strong>
          {hilo.que} la {hilo.clave}
        </strong>
        <em data-valor>{comoEsta(estado, hilo)}</em>
      </p>
    ))}
  </div>
);

/* — El árbol ———————————————————————————————————————————————————————————————————————— */

function UnaPagina({ id, donde, estado, pieza }: Con & { readonly id: string; readonly donde: number }) {
  const { claves } = paginaDe(estado.arbol, id);
  const cogida = new Set(quienesTienen(estado, id).map(({ hilo }) => hilo.id));
  const sitio: Medidas = { '--donde': donde };
  const buscadas = new Set(estado.hilos.map(({ clave }) => clave));
  return (
    <span
      className="cangrejo__pagina"
      data-caben={estado.arbol.caben}
      data-suelta={cuelga(estado, id) ? undefined : ''}
      style={sitio}
      {...pieza(idDePagina(id))}
    >
      <small>{id}</small>
      {estado.hilos.map((hilo, lugar) => {
        const laEspera = espera(estado, hilo) === id;
        return cogida.has(hilo.id) || laEspera ? (
          <Pinza key={hilo.id} de={hilo.que} lugar={lugar} espera={laEspera} />
        ) : null;
      })}
      <b>
        {claves.map((clave) => (
          <span key={clave} data-buscada={buscadas.has(clave) ? '' : undefined}>
            {clave}{' '}
          </span>
        ))}
      </b>
    </span>
  );
}

/** De la de arriba a las de abajo. Todas salen del mismo punto, porque lo que se elige es por cuál ir. */
function Ramas({ estado, piso, relacion }: Pick<Props, 'estado' | 'relacion'> & { readonly piso: number }) {
  const { arbol, sitios } = estado;
  const [arriba, abajo] = [sitios[piso] ?? [], sitios[piso + 1] ?? []];
  const x = (piso_: readonly string[], id: string): number =>
    (100 * (piso_.indexOf(id) + 0.5)) / piso_.length;
  return (
    <svg
      className="cangrejo__ramas"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {arbol.paginas.flatMap(({ id, hijos }) =>
        arriba.includes(id)
          ? (hijos ?? []).map((hijo) => (
              <path
                key={`${id}${hijo}`}
                d={`M${x(arriba, id)} 0L${x(abajo, hijo)} 100`}
                {...relacion(idDePagina(id), idDePagina(hijo))}
              />
            ))
          : [],
      )}
    </svg>
  );
}

/** Con la de la derecha, cada hoja señala por debajo a la siguiente. */
function PorLaDerecha({ estado, relacion }: Pick<Props, 'estado' | 'relacion'>) {
  const hojas = estado.sitios.at(-1) ?? [];
  const x = (id: string): number => (100 * (hojas.indexOf(id) + 0.5)) / hojas.length;
  return (
    <svg
      className="cangrejo__derecha"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {estado.arbol.paginas.flatMap(({ id, derecha, hijos }) =>
        hijos !== null || derecha === null
          ? []
          : [
              <path
                key={id}
                d={`M${x(id) + 2} 0Q${(x(id) + x(derecha)) / 2} 130 ${x(derecha) - 2} 0`}
                {...relacion(idDePagina(id), idDePagina(derecha))}
              />,
            ],
      )}
    </svg>
  );
}

function ElArbol({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const { arbol, sitios, protocolo } = estado;
  return (
    <div className="cangrejo__arbol" {...pieza('arbol')}>
      {sitios.map((piso, i) => (
        <div key={i}>
          {i > 0 && <Ramas estado={estado} piso={i - 1} relacion={relacion} />}
          <div className="cangrejo__piso">
            {piso.map((id, lugar) =>
              arbol.paginas.some((una) => una.id === id) ? (
                <UnaPagina
                  key={id}
                  id={id}
                  donde={(lugar + 0.5) / piso.length}
                  estado={estado}
                  pieza={pieza}
                />
              ) : null,
            )}
          </div>
        </div>
      ))}
      {protocolo === 'derecha' && <PorLaDerecha estado={estado} relacion={relacion} />}
    </div>
  );
}

const Vista = ({ estado, paso, pieza, relacion }: Props) => (
  <Dibujo paso={paso}>
    <div className="cangrejo">
      <Hilos estado={estado} pieza={pieza} />
      <ElArbol estado={estado} pieza={pieza} relacion={relacion} />
    </div>
  </Dibujo>
);

/* — Antes de empezar —————————————————————————————————————————————————————————— */

const ROTULOS: Readonly<Record<Protocolo, string>> = {
  nada: 'Sin pestillos',
  cangrejo: 'En cangrejo, a lo seguro',
  optimista: 'En cangrejo, con optimismo',
  derecha: 'De una en una, con la de la derecha',
};
const ARBOLES = [
  { valor: 'dos', rotulo: 'De dos pisos', arbol: DOS_PISOS },
  { valor: 'cabe', rotulo: 'De tres, y arriba cabe otra', arbol: ARRIBA_HAY_SITIO },
  { valor: 'lleno', rotulo: 'De tres, y arriba está lleno', arbol: ARRIBA_LLENO },
] as const;
const SE_METEN = [35, 75] as const;
/** Con dos que buscan, uno va a cada lado del árbol. */
const BUSCAN = [40, 70] as const;

/** Al cambiar algo, el orden que hubiera pensado para antes ya no sirve. */
const con = (configuracion: Configuracion, cambios: Partial<Configuracion>): Configuracion => ({
  ...configuracion,
  guion: [],
  ...cambios,
});
/** En el árbol de dos pisos no está la 70, y se busca la 60. */
const lasQueBuscan = (cuantos: number, arbol: Configuracion['arbol']): readonly number[] =>
  BUSCAN.slice(0, cuantos).map((clave) => (clave === 70 && arbol === DOS_PISOS ? 60 : clave));

export default registrarVista(mesaDeLosPestillos, {
  Vista,
  viajes,
  ajustes: [
    {
      clase: 'elegir',
      id: 'protocolo',
      rotulo: 'Cómo se cogen las páginas',
      opciones: PROTOCOLOS.map((valor) => ({ valor, rotulo: ROTULOS[valor] })),
      leer: ({ protocolo }) => protocolo,
      poner: (configuracion, valor) => {
        const protocolo = PROTOCOLOS.find((uno) => uno === valor);
        return protocolo === undefined ? configuracion : con(configuracion, { protocolo });
      },
    },
    {
      clase: 'elegir',
      id: 'arbol',
      rotulo: 'El árbol',
      opciones: ARBOLES.map(({ valor, rotulo }) => ({ valor, rotulo })),
      leer: ({ arbol }) => ARBOLES.find((uno) => uno.arbol === arbol)?.valor ?? 'dos',
      poner: (configuracion, valor) => {
        const arbol = ARBOLES.find((uno) => uno.valor === valor)?.arbol ?? configuracion.arbol;
        return con(configuracion, { arbol, buscan: lasQueBuscan(configuracion.buscan.length, arbol) });
      },
    },
    {
      clase: 'elegir',
      id: 'mete',
      rotulo: 'La clave que se mete',
      opciones: SE_METEN.map((clave) => ({ valor: String(clave), rotulo: `La ${clave}` })),
      leer: ({ mete }) => String(mete),
      poner: (configuracion, valor) => con(configuracion, { mete: Number(valor) }),
    },
    {
      clase: 'numero',
      id: 'buscan',
      rotulo: 'Los que buscan',
      minimo: 1,
      maximo: 2,
      leer: ({ buscan }) => buscan.length,
      poner: (configuracion, cuantos) =>
        con(configuracion, { buscan: lasQueBuscan(cuantos, configuracion.arbol) }),
    },
  ],
});
