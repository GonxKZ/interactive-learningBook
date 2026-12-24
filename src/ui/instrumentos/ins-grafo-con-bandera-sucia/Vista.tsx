/**
 * El puerto visto de frente. Cada pieza está donde se pintó la última vez, así que al moverla no pasa nada hasta el
 * fotograma siguiente: lo que se ve enseguida es su bandera y las de todas las que lleva. Al lado de cada una van las
 * veces que la habría calculado quien lo rehace todo al mover. Debajo, las tres cuentas.
 */
import { GUIONES, mesaDelPuerto } from '#dominio/instrumentos/ins-grafo-con-bandera-sucia/instrumento.ts';
import type { Guion } from '#dominio/instrumentos/ins-grafo-con-bandera-sucia/instrumento.ts';
import { conArticulo } from '#dominio/instrumentos/ins-grafo-con-bandera-sucia/palabras.ts';
import { MANERAS, SUELTAS } from '#dominio/instrumentos/ins-grafo-con-bandera-sucia/piezas.ts';
import { ESLABONES, GRUAS } from '#dominio/instrumentos/ins-grafo-con-bandera-sucia/puerto.ts';
import type { Arbol, Clase } from '#dominio/instrumentos/ins-grafo-con-bandera-sucia/puerto.ts';
import type { Configuracion, Nodo } from '#dominio/instrumentos/ins-grafo-con-bandera-sucia/simulacion.ts';
import type { CSSProperties, ReactNode } from 'react';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelPuerto>;
type Con = Pick<Props, 'estado' | 'pieza'>;

type EnMetros = CSSProperties & Readonly<Partial<Record<`--${string}`, number | string>>>;
const en = (medidas: Readonly<Partial<Record<'x' | 'y' | 'alto' | 'ancho' | 'parte', number>>>): EnMetros =>
  Object.fromEntries(Object.entries(medidas).map(([nombre, cuanto]) => [`--${nombre}`, cuanto]));

const comoEsta = ({ sucia, visible }: Nodo) => ({
  'data-sucia': sucia ? '' : undefined,
  'data-oculta': visible ? undefined : '',
});

const Bandera = () => (
  <svg className="puerto__bandera" viewBox="0 0 10 14" aria-hidden>
    <path d="M1.5 13.4V1" />
    <path d="M1.5 1.2 9 3.6 1.5 7Z" />
  </svg>
);

/** El nombre, y las veces que la habría calculado quien lo rehace todo al mover. */
const Rotulo = ({ que, veces }: { readonly que: string; readonly veces: number }) => (
  <span className="puerto__rotulo">
    <span className="puerto__nombre">{que}</span>
    {veces > 0 && <b data-valor>×{veces}</b>}
  </span>
);

/* — Una grúa —————————————————————————————————————————————————————————————————— */

/** Lo que se dibuja de cada una, dentro de su sitio. */
const FORMAS: Readonly<Partial<Record<Clase, ReactNode>>> = {
  torre: (
    <svg viewBox="0 0 10 113" preserveAspectRatio="none" aria-hidden>
      <path d="M1 113V0H9V113" />
      <path d="M1 113 9 99 1 85 9 71 1 57 9 43 1 29 9 15 1 1" />
    </svg>
  ),
  brazo: <i />,
  carro: <i />,
  cable: <i />,
  gancho: (
    <svg viewBox="0 0 26 26" preserveAspectRatio="none" aria-hidden>
      <path d="M13 0V7M10 7H16V11H10ZM10 11 2 26M16 11 24 26" />
    </svg>
  ),
  caja: <i />,
};

function DeLaGrua({
  nodo,
  quien,
  pieza,
}: Pick<Props, 'pieza'> & { readonly nodo: Nodo; readonly quien: Nodo }) {
  const { id, clase, pintada, alMover } = nodo;
  const medidas = {
    x: pintada.x,
    y: pintada.y,
    ...(clase === 'brazo' && { ancho: pintada.ancho }),
    // Del carro a donde acaba, menos lo que ocupa el carro.
    ...(clase === 'cable' && { alto: quien.pintada.y - pintada.y - 7.6 }),
  };
  return (
    <div className="puerto__pieza" data-clase={clase} style={en(medidas)} {...comoEsta(nodo)} {...pieza(id)}>
      {FORMAS[clase]}
      <Rotulo que={clase === 'caja' ? '' : clase} veces={alMover} />
      <Bandera />
    </div>
  );
}

/* — El puerto ————————————————————————————————————————————————————————————————— */

/** Tapa la grúa 2. Lo de detrás se dibuja encima, a trazos, como en un plano. */
const Edificio = () => (
  <div className="puerto__edificio" style={en({ x: 27 * (GRUAS - 1) })}>
    <svg viewBox="0 0 29 29" aria-hidden>
      <path d="M0 29V0H29V29" />
      <path d="M-.6 .9V-.5H29.6V.9Z" />
    </svg>
    <span>edificio</span>
  </div>
);

function Puerto({ estado, pieza, escondida }: Con & { readonly escondida: boolean }) {
  const { nodos } = estado;
  const [suelo] = nodos;
  if (suelo === undefined) return null;
  const sueltos = nodos.filter(({ clase }) => clase === 'suelto');
  return (
    <div className="puerto__marco">
      <div className="puerto__muelle">
        {escondida && <Edificio />}
        {nodos.map((nodo) => {
          const quien = nodo.de === null ? undefined : nodos[nodo.de];
          return quien === undefined || nodo.clase === 'suelto' ? null : (
            <DeLaGrua key={nodo.id} nodo={nodo} quien={quien} pieza={pieza} />
          );
        })}
        <div
          className="puerto__suelo"
          style={en({ y: suelo.pintada.y })}
          {...comoEsta(suelo)}
          {...pieza(suelo.id)}
        >
          <Rotulo que="suelo" veces={suelo.alMover} />
          <Bandera />
        </div>
        <div className="puerto__sueltos" {...pieza(SUELTAS)}>
          {sueltos.map((nodo) => (
            <i key={nodo.id} style={en({ y: nodo.pintada.y, x: nodo.pintada.x })} {...comoEsta(nodo)} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Una pieza detrás de otra, cada una colgada de la anterior. */
function Cadena({ estado: { nodos }, pieza }: Con) {
  return (
    <div className="puerto__cadena">
      {nodos.map((nodo) => (
        <div key={nodo.id} className="puerto__eslabon" {...comoEsta(nodo)} {...pieza(nodo.id)}>
          <span>{nodo.clase === 'suelo' ? 'suelo' : nodo.cual}</span>
          <b data-valor>{nodo.alMover > 0 ? `×${nodo.alMover}` : '\u00a0'}</b>
          <Bandera />
        </div>
      ))}
    </div>
  );
}

/** Lo que quieren decir el × y los trazos, que están en el dibujo en los dos árboles. */
const Clave = ({ ocultas }: Pick<Configuracion, 'ocultas'>) => (
  <p className="puerto__clave">
    <b>×3</b>, tres cálculos si se rehace al mover.
    {ocultas !== 'ninguna' && ' A trazos, lo que no se pinta, como quedó la última vez.'}
  </p>
);

/* — Lo que se puede hacer ————————————————————————————————————————————————————— */

/** Trabajan con la última pieza que se ha tocado. De los contenedores sueltos, con el que menos se ha movido. */
function Mandos({ estado: { nodos }, pieza, actuar, medio }: Props) {
  if (medio === 'papel') return null;
  const elegida = nodos.find(({ id }) => pieza(id)['data-elegida'] === '');
  const suelto =
    pieza(SUELTAS)['data-elegida'] === ''
      ? nodos
          .filter(({ clase }) => clase === 'suelto')
          .reduce((una, otra) => (otra.movida < una.movida ? otra : una))
      : undefined;
  const cual = elegida ?? suelto ?? nodos[1];
  if (cual === undefined) return null;
  const con = conArticulo(cual);
  const mando = (que: string, entero: string, accion: Parameters<NonNullable<Props['actuar']>>[0]) => (
    <button type="button" disabled={actuar === null} aria-label={entero} onClick={() => actuar?.(accion)}>
      {que}
    </button>
  );
  return (
    <div className="puerto__mandos">
      <p>Con {con}, o con la que toques:</p>
      {mando('Mover', `Mover ${con}`, { tipo: 'mover', pieza: cual.id })}
      {mando('¿Dónde está?', `¿Dónde está ${con}?`, { tipo: 'pedir', pieza: cual.id })}
      {mando('Pintar', 'Pintar el fotograma', { tipo: 'pintar' })}
    </div>
  );
}

/* — Las tres cuentas —————————————————————————————————————————————————————————— */

function Cuentas({ estado: { cuentas, fotograma, pintado }, pieza }: Con) {
  const mayor = Math.max(1, ...MANERAS.map(({ clave }) => cuentas[clave]));
  return (
    <div className="puerto__cuentas" {...pieza('cuentas')}>
      <p>
        Productos del fotograma {fotograma}
        {pintado ? '' : ', sin pintar'}
      </p>
      {MANERAS.map(({ id, clave, nombre }) => (
        <div key={id} className="puerto__cuenta" data-clave={clave} {...pieza(id)}>
          <span>{nombre}</span>
          <i style={en({ parte: cuentas[clave] / mayor })} />
          <b data-valor>{cuentas[clave]}</b>
        </div>
      ))}
    </div>
  );
}

function Vista(props: Props) {
  const { estado, pieza, configuracion } = props;
  return (
    <div className="puerto banco__desliza">
      <Clave ocultas={configuracion.ocultas} />
      {configuracion.arbol.tipo === 'cadena' ? (
        <Cadena estado={estado} pieza={pieza} />
      ) : (
        <Puerto estado={estado} pieza={pieza} escondida={configuracion.ocultas === 'grua-2'} />
      )}
      <Mandos {...props} />
      <Cuentas estado={estado} pieza={pieza} />
    </div>
  );
}

/* — Antes de empezar —————————————————————————————————————————————————————————— */

const ROTULOS: Readonly<Record<Guion, string>> = {
  nada: 'Nada',
  una: 'La última, que casi no lleva nada',
  cinco: 'Hasta cinco, y cada una lleva a la siguiente',
  suelo: 'El suelo, que las lleva a todas',
  todas: 'Todas',
};
const esGuion = (nombre: string): nombre is Guion => Object.hasOwn(GUIONES, nombre);
const LOS_GUIONES = Object.keys(GUIONES).filter(esGuion);

const elGuion = ({ arbol, guion }: Configuracion): Guion =>
  LOS_GUIONES.find((cual) => JSON.stringify(GUIONES[cual](arbol)) === JSON.stringify(guion)) ?? 'cinco';
/** Con otro árbol las piezas se llaman de otra manera, y se mueven las que hacen lo mismo. */
const conArbol = (configuracion: Configuracion, arbol: Arbol): Configuracion => ({
  ...configuracion,
  arbol,
  ocultas: arbol.tipo === 'cadena' && configuracion.ocultas === 'grua-2' ? 'ninguna' : configuracion.ocultas,
  guion: GUIONES[elGuion(configuracion)](arbol),
});

const conOcultas = (configuracion: Configuracion, ocultas: Configuracion['ocultas']): Configuracion => ({
  ...configuracion,
  ocultas,
});

export default registrarVista(mesaDelPuerto, {
  Vista,
  viajes,
  ajustes: [
    {
      clase: 'elegir',
      id: 'arbol',
      rotulo: 'Qué hay',
      opciones: [
        { valor: 'puerto', rotulo: 'Dos grúas y 37 contenedores' },
        { valor: 'cadena', rotulo: 'Una cadena' },
      ],
      leer: ({ arbol }) => arbol.tipo,
      poner: (configuracion, valor) =>
        conArbol(configuracion, valor === 'cadena' ? { tipo: 'cadena', eslabones: 20 } : { tipo: 'puerto' }),
    },
    {
      clase: 'numero',
      id: 'eslabones',
      rotulo: 'Eslabones',
      minimo: ESLABONES.minimo,
      maximo: ESLABONES.maximo,
      disponible: ({ arbol }) => arbol.tipo === 'cadena',
      leer: ({ arbol }) => (arbol.tipo === 'cadena' ? arbol.eslabones : ESLABONES.maximo),
      poner: (configuracion, eslabones) => conArbol(configuracion, { tipo: 'cadena', eslabones }),
    },
    {
      clase: 'elegir',
      id: 'guion',
      rotulo: 'Se mueven',
      opciones: LOS_GUIONES.map((valor) => ({ valor, rotulo: ROTULOS[valor] })),
      leer: elGuion,
      poner: (configuracion, valor) =>
        esGuion(valor) ? { ...configuracion, guion: GUIONES[valor](configuracion.arbol) } : configuracion,
    },
    {
      clase: 'elegir',
      id: 'ocultas',
      rotulo: 'Se pintan',
      opciones: [
        { valor: 'ninguna', rotulo: 'Todas' },
        { valor: 'mitad', rotulo: 'La mitad' },
      ],
      leer: ({ ocultas }) => ocultas,
      poner: (configuracion, valor) => conOcultas(configuracion, valor === 'mitad' ? 'mitad' : 'ninguna'),
    },
  ],
});
