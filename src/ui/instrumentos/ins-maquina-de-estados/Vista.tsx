/**
 * Arriba, los tres estados con lo que lleva de uno a otro, y señalado el de ahora. En medio, el lienzo con los trazos y el
 * ratón. Debajo, la memoria del ratón campo a campo. Va a rayas lo que en este estado no vale, y tachado si alguien lo
 * escribió. Lo que se ha pedido aparte va en otra fila, con un hueco por cada punto que cabe.
 */
import { mesaDelRaton } from '#dominio/instrumentos/ins-maquina-de-estados/instrumento.ts';
import { cuantos, idDeSituacion, NOMBRE } from '#dominio/instrumentos/ins-maquina-de-estados/piezas.ts';
import {
  elRaton,
  ESTADOS,
  loPedido,
  MANERAS,
  midenEnTotal,
  puntoDe,
} from '#dominio/instrumentos/ins-maquina-de-estados/raton.ts';
import type { Bloque, Estado, Punto, Situacion } from '#dominio/instrumentos/ins-maquina-de-estados/raton.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelRaton>;
type Con = Pick<Props, 'estado' | 'pieza'>;

/* — La máquina —————————————————————————————————————————————————————————————————————— */

/** Por qué flecha se acaba de pasar. Si el suceso no ha cambiado de estado, por ninguna, o por la que vuelve a él. */
type Flecha = 'pulsa' | 'mueve' | 'sigue' | 'vuelve';
function laRecorrida({ ultimo, situacion }: Estado): Flecha | null {
  if (ultimo === null) return null;
  const { de, que } = ultimo;
  if (de === situacion) return de === 'trazando' && que === 'mueve' ? 'sigue' : null;
  if (situacion === 'quieto') return 'vuelve';
  return situacion === 'apretado' ? 'pulsa' : 'mueve';
}

const Maquina = ({ estado, pieza, relacion }: Con & Pick<Props, 'relacion'>) => {
  const recorrida = laRecorrida(estado);
  const si = (cual: Flecha): '' | undefined => (cual === recorrida ? '' : undefined);
  const uno = (cual: Situacion) => (
    <b data-ahora={estado.situacion === cual ? '' : undefined} {...pieza(idDeSituacion(cual))}>
      {cual}
    </b>
  );
  return (
    <div className="editor__maquina" {...pieza('maquina')}>
      {uno(ESTADOS[0])}
      <span className="editor__flecha" data-recorrida={si('pulsa')}>
        pulsa
      </span>
      {uno(ESTADOS[1])}
      <span className="editor__flecha" data-recorrida={si('mueve')}>
        mueve
      </span>
      {uno(ESTADOS[2])}
      <svg viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path
          d="M50 0V8H9V1"
          data-recorrida={estado.ultimo?.de === 'apretado' ? si('vuelve') : undefined}
          {...relacion(idDeSituacion('apretado'), idDeSituacion('quieto'))}
        />
        <path
          d="M88 0V15H6V1"
          data-recorrida={estado.ultimo?.de === 'trazando' ? si('vuelve') : undefined}
          {...relacion(idDeSituacion('trazando'), idDeSituacion('quieto'))}
        />
      </svg>
      <p>
        <span>suelta, o Escape</span>
        <span data-recorrida={si('sigue')}>mueve, y sigue</span>
      </p>
    </div>
  );
};

/* — El lienzo ——————————————————————————————————————————————————————————————————————— */

const LIENZO = { ancho: 12, alto: 6 } as const;
const linea = (puntos: readonly Punto[]): string =>
  puntos.map(({ x, y }, i) => `${i === 0 ? 'M' : 'L'}${x + 0.5} ${y + 0.5}`).join('');
/** Un punto suelto es una línea que no va a ningún sitio, con la punta redonda. */
const trazo = (puntos: readonly Punto[]): string =>
  puntos.length === 1 ? `${linea(puntos)}h0.001` : linea(puntos);

function Lienzo({ estado, pieza }: Con) {
  const { hechos, situacion, vector, desde } = estado;
  const { x, y } = puntoDe(estado);
  const aMedias = situacion === 'trazando' ? vector.puntos : situacion === 'apretado' ? [desde] : [];
  const sitio: Medidas = { '--x': (x + 0.5) / LIENZO.ancho, '--y': (y + 0.5) / LIENZO.alto };
  return (
    <div className="editor__lienzo" {...pieza('lienzo')}>
      <svg
        viewBox={`0 0 ${LIENZO.ancho} ${LIENZO.alto}`}
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        {hechos.map((puntos, i) => (
          <path key={i} d={trazo(puntos)} />
        ))}
        {aMedias.length > 0 && <path d={trazo(aMedias)} data-a-medias="" />}
      </svg>
      <svg
        className="editor__raton"
        style={sitio}
        data-apretado={situacion === 'quieto' ? undefined : ''}
        viewBox="0 0 12 18"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M1 1v13l3.2-3 2.3 5.5 2.3-1L6.5 10H11z" />
      </svg>
    </div>
  );
}

/* — La memoria —————————————————————————————————————————————————————————————————————— */

/** El que más mide, el de los tres dentro, ocupa todo el ancho. Los demás, su parte, si les cabe la letra. */
const MAYOR = 64;
const deAncho = (bytes: number): Medidas => ({ '--parte': bytes / MAYOR });

/** Una fila de campos. Cada uno ocupa por lo menos lo que mide su letra, y lo que sobra se reparte según sus bytes. */
const Trozo = ({ bloque, situacion }: { readonly bloque: Bloque; readonly situacion: Situacion }) => (
  <span className="editor__bloque" style={deAncho(midenEnTotal(bloque))}>
    <small>
      {bloque.nombre}, {midenEnTotal(bloque)} bytes
    </small>
    <span>
      {bloque.campos.map(({ nombre, bytes, valor, vale, escrito, de }, i) => {
        const medidas: Medidas = { '--bytes': bytes };
        return (
          <span
            key={i}
            style={medidas}
            data-vacio={nombre === '' ? '' : undefined}
            data-viejo={nombre !== '' && !vale ? (escrito ? 'escrito' : '') : undefined}
            data-ahora={de === situacion ? '' : undefined}
          >
            {nombre !== '' && <small>{nombre}</small>}
            <b>{valor}</b>
          </span>
        );
      })}
    </span>
  </span>
);

/** Un hueco por cada punto que cabe, lleno si lo hay. */
const Puntos = ({ estado: { vector, situacion } }: Pick<Con, 'estado'>) => (
  <span className="editor__bloque" data-viejo={situacion === 'trazando' ? undefined : ''}>
    <small>sitio para {vector.caben} puntos</small>
    <span className="editor__puntos">
      {Array.from({ length: vector.caben }, (_, i) => (
        <i key={i} data-lleno={i < vector.puntos.length ? '' : undefined} />
      ))}
    </span>
  </span>
);

const Memoria = ({ estado, pieza }: Con) => {
  const { situacion, vector, manera, peticiones } = estado;
  const objetos = manera === 'objetos' ? loPedido(estado).slice(0, 1) : [];
  return (
    <div className="editor__memoria">
      <div {...pieza('raton')}>
        <Trozo bloque={elRaton(estado)} situacion={situacion} />
      </div>
      <div {...pieza('pedido')}>
        {objetos.map((bloque) => (
          <Trozo key={bloque.nombre} bloque={bloque} situacion={situacion} />
        ))}
        {vector.caben > 0 && <Puntos estado={estado} />}
        {loPedido(estado).length === 0 && <small>no tiene nada pedido aparte</small>}
      </div>
      <p {...pieza('peticiones')}>
        <span>ha pedido memoria</span>
        <b data-valor>{cuantos(peticiones, 'vez', 'veces')}</b>
      </p>
    </div>
  );
};

const Vista = ({ estado, paso, pieza, relacion }: Props) => (
  <Dibujo paso={paso}>
    <div className="editor">
      <Maquina estado={estado} pieza={pieza} relacion={relacion} />
      <Lienzo estado={estado} pieza={pieza} />
      <Memoria estado={estado} pieza={pieza} />
    </div>
  </Dibujo>
);

/* — Antes de empezar —————————————————————————————————————————————————————————— */

export default registrarVista(mesaDelRaton, {
  Vista,
  viajes,
  ajustes: [
    {
      clase: 'elegir',
      id: 'manera',
      rotulo: 'Cómo se guarda el estado',
      opciones: MANERAS.map((valor) => ({ valor, rotulo: NOMBRE[valor] })),
      leer: ({ manera }) => manera,
      poner: (configuracion, valor) => {
        const manera = MANERAS.find((una) => una === valor);
        return manera === undefined ? configuracion : { ...configuracion, manera };
      },
    },
  ],
});
