/**
 * Arriba, el lienzo. Debajo, la lista de órdenes, y de cada una, en miniatura, lo que ha guardado para poder deshacerse:
 * los píxeles que tapó, el lienzo entero o las baldosas que tocó, con el color que tenían. Lo gris no lo guarda. La marca
 * dice cuántas están hechas, y las de su derecha se pueden rehacer. Al final, lo que ocupan todas.
 */
import { BYTES, MODOS, ocupanTodas } from '#dominio/instrumentos/ins-historial-de-ordenes/historial.ts';
import type { Hecha, Orden } from '#dominio/instrumentos/ins-historial-de-ordenes/historial.ts';
import { mesaDelHistorial } from '#dominio/instrumentos/ins-historial-de-ordenes/instrumento.ts';
import { ALTO, ANCHO, PIXELES } from '#dominio/instrumentos/ins-historial-de-ordenes/lienzo.ts';
import type { Color } from '#dominio/instrumentos/ins-historial-de-ordenes/lienzo.ts';
import { cuantos, idDeOrden, NOMBRE } from '#dominio/instrumentos/ins-historial-de-ordenes/piezas.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelHistorial>;
type Con = Pick<Props, 'estado' | 'pieza'>;

/** Los píxeles dados, cada uno en su sitio. Los seguidos de un mismo color van en un solo rectángulo. */
function Pixeles({
  sitios,
  colores,
}: {
  readonly sitios: readonly number[];
  readonly colores: readonly Color[];
}) {
  const tramos: { readonly desde: number; readonly color: Color; largo: number }[] = [];
  sitios.forEach((sitio, i) => {
    const color = colores[i] ?? 0;
    const ultimo = tramos.at(-1);
    const sigue =
      ultimo !== undefined &&
      ultimo.color === color &&
      ultimo.desde + ultimo.largo === sitio &&
      sitio % ANCHO !== 0;
    if (sigue) ultimo.largo += 1;
    else tramos.push({ desde: sitio, color, largo: 1 });
  });
  return (
    <svg viewBox={`0 0 ${ANCHO} ${ALTO}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
      {tramos.map(({ desde, color, largo }) => (
        <rect
          key={desde}
          x={desde % ANCHO}
          y={Math.floor(desde / ANCHO)}
          width={largo}
          height={1}
          data-color={color}
        />
      ))}
    </svg>
  );
}

const TODOS = Array.from({ length: PIXELES }, (_, sitio) => sitio);

/* — El historial ———————————————————————————————————————————————————————————————————— */

/** Las que caben a lo ancho. Si hay más se ven las últimas. */
const CABEN = 6;

const Miniatura = ({
  orden,
  hecha,
  pieza,
}: Pick<Props, 'pieza'> & { readonly orden: Hecha; readonly hecha: boolean }) => (
  <span
    className="historial__orden"
    data-deshecha={hecha ? undefined : ''}
    {...pieza(idDeOrden(orden.numero))}
  >
    <Pixeles {...orden.guardado} />
    <span data-valor>{orden.bytes} B</span>
  </span>
);

function Historial({ estado, pieza }: Con) {
  const { ordenes, hechas, tiradas } = estado;
  const desde = Math.max(0, ordenes.length - CABEN);
  const aqui: Medidas = { '--hechas': Math.max(0, hechas - desde) };
  const fuera = desde + tiradas;
  return (
    <div className="historial__lista" style={aqui} {...pieza('historial')}>
      <p>
        <span>
          {cuantos(hechas, 'hecha', 'hechas')} de {ordenes.length}
        </span>
        <span>
          {tiradas > 0 ? cuantos(tiradas, 'tirada', 'tiradas') : fuera > 0 ? `y ${fuera} antes` : ''}
        </span>
      </p>
      <div>
        {ordenes.slice(desde).map((orden, i) => (
          <Miniatura key={orden.numero} orden={orden} hecha={desde + i < hechas} pieza={pieza} />
        ))}
        {Array.from({ length: Math.max(0, CABEN - ordenes.length) }, (_, i) => (
          <span key={`hueco-${i}`} className="historial__orden" data-hueco="" aria-hidden>
            <i />
          </span>
        ))}
      </div>
      <i aria-hidden />
    </div>
  );
}

/* — La memoria —————————————————————————————————————————————————————————————————————— */

/** La barra se compara con el tope, y si no lo hay, con cuatro copias del lienzo. */
const SIN_TOPE = 4 * PIXELES * BYTES;

function Memoria({ estado: { ordenes, tope }, pieza }: Con) {
  const ocupa = ocupanTodas(ordenes);
  const medidas: Medidas = { '--parte': Math.min(1, ocupa / (tope ?? SIN_TOPE)) };
  return (
    <div
      className="historial__memoria"
      style={medidas}
      data-tope={tope === null ? undefined : ''}
      {...pieza('memoria')}
    >
      <p>
        <b data-valor>{ocupa} bytes</b>
        <span>{tope === null ? 'sin tope' : `el tope son ${tope}`}</span>
      </p>
      <i aria-hidden />
    </div>
  );
}

/* — Lo que se puede hacer ——————————————————————————————————————————————————————————— */

const MANDOS: readonly { readonly tipo: Orden['tipo']; readonly rotulo: string }[] = [
  { tipo: 'pinta', rotulo: 'Pintar' },
  { tipo: 'llena', rotulo: 'Llenar' },
  { tipo: 'deshaz', rotulo: 'Deshacer' },
  { tipo: 'rehaz', rotulo: 'Rehacer' },
];

function Mandos({ estado: { hechas, ordenes }, actuar }: Pick<Props, 'estado' | 'actuar'>) {
  const sinNada = { pinta: false, llena: false, deshaz: hechas === 0, rehaz: hechas === ordenes.length };
  return (
    <div className="historial__mandos">
      {MANDOS.map(({ tipo, rotulo }) => (
        <button
          key={tipo}
          type="button"
          disabled={actuar === null || sinNada[tipo]}
          onClick={() => actuar?.({ tipo })}
        >
          {rotulo}
        </button>
      ))}
    </div>
  );
}

const Vista = ({ estado, escena, medio, paso, pieza, actuar }: Props) => (
  <Dibujo paso={paso}>
    <div className="historial">
      <div className="historial__lienzo" {...pieza('lienzo')}>
        <Pixeles sitios={TODOS} colores={estado.lienzo} />
      </div>
      <Historial estado={estado} pieza={pieza} />
      <Memoria estado={estado} pieza={pieza} />
      {escena === 'libre' && medio === 'pantalla' && <Mandos estado={estado} actuar={actuar} />}
    </div>
  </Dibujo>
);

/* — Antes de empezar —————————————————————————————————————————————————————————— */

const TOPES = [null, 600, 1100, 2200] as const;

export default registrarVista(mesaDelHistorial, {
  Vista,
  viajes,
  ajustes: [
    {
      clase: 'elegir',
      id: 'modo',
      rotulo: 'Lo que se guarda antes de pintar',
      opciones: MODOS.map((valor) => ({ valor, rotulo: NOMBRE[valor] })),
      leer: ({ modo }) => modo,
      poner: (configuracion, valor) => {
        const modo = MODOS.find((uno) => uno === valor);
        return modo === undefined ? configuracion : { ...configuracion, modo };
      },
    },
    {
      clase: 'elegir',
      id: 'tope',
      rotulo: 'El tope del historial',
      opciones: TOPES.map((tope) => ({
        valor: String(tope),
        rotulo: tope === null ? 'Ninguno' : `${tope} bytes`,
      })),
      leer: ({ tope }) => String(tope),
      poner: (configuracion, valor) => ({
        ...configuracion,
        tope: TOPES.find((uno) => String(uno) === valor) ?? null,
      }),
    },
  ],
});
