/**
 * De una tabla a un circuito. La tabla está dos veces, escrita y en un cubo: cada esquina es una fila, y por una arista
 * se va a otra en la que solo cambia una entrada. Juntar dos productos es quedarse con la arista, y juntar dos aristas,
 * con la cara. Con cuatro entradas hay dos cubos, uno por cada valor de la primera, y las esquinas que están en el mismo
 * sitio de los dos también son vecinas: un arco de puntos con el nombre de esa entrada une dos.
 *
 * Debajo van los productos, cada letra en su columna: con una raya encima si se quiere a 0 y un punto si no se mira. Al
 * final, de cada uno sale el hilo que lo une a su puerta.
 */
import type { MouseEvent } from 'react';
import { cabeEn } from '#dominio/circuitos/simplificar.ts';
import type { Producto } from '#dominio/circuitos/simplificar.ts';
import { mesaDeTablas } from '#dominio/instrumentos/ins-tabla-a-circuito/instrumento.ts';
import { idDeProducto, puertasDe } from '#dominio/instrumentos/ins-tabla-a-circuito/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-tabla-a-circuito/motor.ts';
import { useAsomar } from '#ui/instrumentos/comun/asomar.ts';
import type { Marca, Medidas } from '#ui/instrumentos/formas/comun.ts';
import { Dibujo } from '#ui/instrumentos/formas/Dibujo.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ARISTAS, ESQUINAS, esquinasDe, sitioDe } from './cubo.ts';
import { RENGLON, trazar } from './circuito.ts';

type Props = PropsDeVista<typeof mesaDeTablas>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

/** Los productos que hay en este paso, cada uno con lo que le acaba de pasar. */
interface ALaVista {
  readonly productos: readonly Producto[];
  /** Los que acaban de salir al juntar dos. */
  readonly recien: readonly Producto[];
  readonly marcaDe: (producto: Producto) => Marca | undefined;
}

const yaElegidos = ({ fase }: Estado): boolean => fase === 'elegidos' || fase === 'montado';

function aLaVista(estado: Estado, anterior: Estado | null): ALaVista {
  const { capa, nuevos, juntados, sueltos, elegidos } = estado;
  if (yaElegidos(estado)) return { productos: elegidos, recien: [], marcaDe: () => 'usada' };
  const recien = anterior === null ? [] : nuevos.filter((nuevo) => !anterior.nuevos.includes(nuevo));
  return {
    productos: [...sueltos, ...capa, ...nuevos],
    recien,
    marcaDe: (producto) => {
      if (recien.includes(producto)) return 'activa';
      if (recien.some((nuevo) => cabeEn(nuevo, producto))) return 'usada';
      return juntados.includes(producto) ? 'apagada' : undefined;
    },
  };
}

/* La tabla ---------------------------------------------------------------------------------------- */

/** Las filas, de cuatro en cuatro, con el nombre de las entradas encima de cada grupo. */
const POR_GRUPO = 4;
function Escrita({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { entradas, columna } = estado;
  return (
    <span className="tablas-escrita" aria-hidden="true">
      {columna.map((bit, fila) => {
        const { 'data-senalada': senalada, 'data-vecina': vecina } = pieza(`tabla/fila-${fila}`);
        return [
          fila % POR_GRUPO === 0 && (
            <span key={`cabeza-${fila}`} className="tablas-cabeza">
              {entradas.join('')}
            </span>
          ),
          <span key={fila} className="tablas-fila" data-uno={si(bit === 1)} data-mirada={senalada ?? vecina}>
            {fila.toString(2).padStart(entradas.length, '0')}
            <b>{bit}</b>
          </span>,
        ];
      })}
    </span>
  );
}

const puntos = (esquinas: readonly string[]): string =>
  esquinas.map((esquina) => sitioDe(esquina).join()).join(' ');

/** En medio de unas esquinas, que es de donde sale lo que las une con las del otro cubo. */
function centroDe(esquinas: readonly string[]): readonly [x: number, y: number] {
  const sitios = esquinas.map(sitioDe);
  const media = (cual: 0 | 1): number =>
    sitios.reduce((suma, sitio) => suma + sitio[cual], 0) / sitios.length;
  return [media(0), media(1)];
}

/** Al lado de qué arista se escribe el nombre de cada entrada. Las tres son del borde, y el nombre va por fuera. */
const NOMBRES_EN = [
  { lado: 'fondo', arista: ['001', '101'] },
  { lado: 'izquierda', arista: ['000', '010'] },
  { lado: 'abajo', arista: ['000', '001'] },
] as const;

interface PropsDeCubo extends Pick<Props, 'estado' | 'pieza' | 'actuar'> {
  /** Lo que vale la primera entrada en todo el cubo, si hay dos. */
  readonly delante: '' | '0' | '1';
  readonly vista: ALaVista;
}

function Cubo({ delante, vista, estado, pieza, actuar }: PropsDeCubo) {
  const { entradas, columna } = estado;
  const suyas = entradas.slice(delante.length);
  const formas = vista.productos.flatMap((producto) => {
    const pide = producto.slice(0, delante.length);
    if (pide !== '-' && pide !== delante) return [];
    return [{ producto, cruza: pide === '-', esquinas: esquinasDe(producto.slice(delante.length)) }];
  });
  const alTocar = (evento: MouseEvent<HTMLElement>): void => {
    const fila = evento.currentTarget.getAttribute('data-fila');
    if (actuar === null || fila === null) return;
    // Cambia lo que da la fila, y con eso basta: que no se abra además su nota.
    evento.preventDefault();
    actuar({ tipo: 'marca', fila: Number(fila) });
  };
  return (
    <span className="tablas-cubo">
      {delante !== '' && (
        <span className="tablas-valor">
          <i>{entradas[0]}</i> = {delante}
        </span>
      )}
      <span className="tablas-campo">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {ARISTAS.map(([uno, otro]) => (
            <polyline
              key={uno + otro}
              data-detras={si(uno === '100' || otro === '100')}
              points={puntos([uno, otro])}
            />
          ))}
          {formas.map(({ producto, esquinas }) =>
            esquinas.length < 2 ? null : (
              <polygon
                key={producto}
                className="tablas-forma"
                data-marca={vista.marcaDe(producto)}
                points={puntos(esquinas)}
              />
            ),
          )}
        </svg>
        {delante === '0' &&
          formas.map(({ producto, cruza, esquinas }) => {
            const [x, y] = centroDe(esquinas);
            return (
              cruza && (
                <i
                  key={producto}
                  className="tablas-puente"
                  data-marca={vista.marcaDe(producto)}
                  style={{ insetInlineStart: `${x}%`, insetBlockStart: `${y}%` }}
                />
              )
            );
          })}
        {delante === '0' && (
          <i className="tablas-cuarta">
            <b>{entradas[0]}</b>
          </i>
        )}
        {NOMBRES_EN.map(({ lado, arista }, lugar) => {
          const [x, y] = centroDe(arista);
          return (
            <i
              key={lado}
              className="tablas-entrada"
              data-lado={lado}
              style={{ insetInlineStart: `${x}%`, insetBlockStart: `${y}%` }}
            >
              {suyas[lugar]}
            </i>
          );
        })}
        {ESQUINAS.map((bits) => {
          const fila = Number.parseInt(delante + bits, 2);
          const [x, y] = sitioDe(bits);
          const suyos = formas.filter(({ esquinas }) => esquinas.length === 1 && esquinas[0] === bits);
          return (
            <span
              key={bits}
              className="tablas-esquina"
              data-fila={fila}
              data-uno={si(columna[fila] === 1)}
              data-cubierta={suyos
                .map(({ producto }) => vista.marcaDe(producto))
                .find((marca) => marca !== undefined)}
              style={{ insetInlineStart: `${x}%`, insetBlockStart: `${y}%` }}
              {...pieza(`tabla/fila-${fila}`)}
              onClick={alTocar}
            >
              {bits}
            </span>
          );
        })}
      </span>
    </span>
  );
}

function Tabla(props: Pick<Props, 'estado' | 'pieza' | 'actuar'> & { readonly vista: ALaVista }) {
  const { estado, pieza } = props;
  const cubos = estado.entradas.length > 3 ? (['0', '1'] as const) : ([''] as const);
  return (
    <div className="tablas-tabla" data-cubos={cubos.length} {...pieza('tabla')}>
      <Escrita estado={estado} pieza={pieza} />
      <span className="tablas-cubos">
        {cubos.map((delante) => (
          <Cubo key={delante} delante={delante} {...props} />
        ))}
      </span>
    </div>
  );
}

/* Los productos y el circuito ----------------------------------------------------------------------- */

interface PropsDeTarjeta extends Pick<Props, 'pieza'> {
  readonly producto: Producto;
  readonly entradas: readonly string[];
  readonly vista: ALaVista;
  /** Si es la que hay que ver, cuando no caben todas. */
  readonly seMira?: boolean;
}

function Tarjeta({ producto, entradas, vista, seMira = false, pieza }: PropsDeTarjeta) {
  const marca = vista.marcaDe(producto);
  return (
    <span
      className="formas-caja tablas-tarjeta"
      data-marca={marca}
      data-se-mira={si(seMira)}
      {...pieza(idDeProducto(producto))}
    >
      {entradas.map((entrada, lugar) => {
        const pide = producto[lugar] ?? '-';
        // La letra que se va: el producto nuevo ya no la mira.
        const sobra = marca === 'usada' && vista.recien.some((nuevo) => nuevo[lugar] === '-') && pide !== '-';
        return (
          <i key={entrada} data-pide={pide} data-sobra={si(sobra)}>
            {pide === '-' ? '·' : entrada}
          </i>
        );
      })}
    </span>
  );
}

function Circuito({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { receta, simplificado } = puertasDe(estado);
  const { ancho, alto, hilos, puertas } = trazar(estado.elegidos);
  const medidas: Medidas = { '--ancho': ancho / RENGLON, '--alto': alto / RENGLON };
  return (
    <div className="tablas-circuito" {...pieza('circuito')}>
      <p className="formas__titulo">
        <b data-valor>{simplificado === 1 ? '1 puerta' : `${simplificado} puertas`}</b>
        {receta === simplificado ? ', las mismas' : `, y eran ${receta}`}
      </p>
      <svg viewBox={`0 0 ${ancho} ${alto}`} style={medidas} aria-hidden="true">
        {hilos.map((d) => (
          <path key={d} className="tablas-hilo" d={d} />
        ))}
        {puertas.map(({ clase, x, y }) => (
          <g key={`${clase}-${y}`} className="tablas-puerta" transform={`translate(${x} ${y})`}>
            <path
              d={
                clase === 'y'
                  ? 'M0-10H11A10 10 0 0 1 11 10H0Z'
                  : 'M-2-13H8C18-13 25-7 29 0 25 7 18 13 8 13H-2C3 5 3-5-2-13Z'
              }
            />
            <text x={clase === 'y' ? 9 : 12} y={0}>
              {clase === 'y' ? 'Y' : 'O'}
            </text>
          </g>
        ))}
      </svg>
      <small>en NAND y NO</small>
    </div>
  );
}

const TITULOS: Readonly<Record<Estado['fase'], string>> = {
  tabla: 'Productos',
  juntando: 'Productos',
  elegidos: 'Con estos basta',
  montado: 'Con estos basta',
};

function Productos({
  estado,
  vista,
  paso,
  pieza,
}: Pick<Props, 'estado' | 'paso' | 'pieza'> & { readonly vista: ALaVista }) {
  const { entradas, columna, fase, nuevos } = estado;
  const quedan = vista.productos.filter((producto) => yaElegidos(estado) || !nuevos.includes(producto));
  // El que acaba de salir está en la otra lista, y ese ya lo sigue el dibujo. Aquí se siguen los dos que se han juntado.
  const juntado = yaElegidos(estado)
    ? quedan[0]
    : quedan.findLast((producto) => vista.marcaDe(producto) === 'usada');
  const deDonde = useAsomar<HTMLDivElement>('[data-se-mira]', paso);
  const lista = (cuales: readonly Producto[]) =>
    cuales.map((producto) => (
      <Tarjeta
        key={producto}
        producto={producto}
        entradas={entradas}
        vista={vista}
        seMira={producto === juntado}
        pieza={pieza}
      />
    ));
  return (
    <div className="tablas-productos" data-entradas={entradas.length}>
      <div className="tablas-lista">
        <p className="formas__titulo">{TITULOS[fase]}</p>
        <div ref={deDonde} className="tablas-tarjetas banco__desliza">
          {fase === 'tabla'
            ? columna.flatMap((bit, fila) =>
                bit === 0
                  ? []
                  : [<span key={fila} className="formas-caja tablas-tarjeta" data-marca="vacia" />],
              )
            : lista(quedan)}
          {yaElegidos(estado) && quedan.length === 0 && 'siempre 0'}
        </div>
      </div>
      {fase === 'montado' ? (
        <Circuito estado={estado} pieza={pieza} />
      ) : (
        <div className="tablas-lista">
          <p className="formas__titulo">{yaElegidos(estado) ? 'El circuito' : 'Al juntar dos'}</p>
          <div className="tablas-tarjetas banco__desliza">{!yaElegidos(estado) && lista(nuevos)}</div>
        </div>
      )}
    </div>
  );
}

function Vista({ estado, anterior, paso, pieza, actuar }: Props) {
  const vista = aLaVista(estado, anterior);
  return (
    <Dibujo paso={paso} mira="[data-marca='activa'].tablas-tarjeta, .tablas-circuito">
      <Tabla estado={estado} pieza={pieza} actuar={actuar} vista={vista} />
      <Productos estado={estado} paso={paso} pieza={pieza} vista={vista} />
    </Dibujo>
  );
}

export default registrarVista(mesaDeTablas, { Vista, altoFijo: true });
