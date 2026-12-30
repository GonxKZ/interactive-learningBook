/**
 * El programa, con un recuadro alrededor de las líneas de cada ámbito, unos dentro de otros. Los nombres cuelgan de la
 * pared de su recuadro, en la línea en la que se declaran. Al buscar uno, un hilo sale de donde se usa y cruza paredes
 * hacia fuera hasta que lo encuentra. Los nombres de un recuadro cerrado quedan tachados.
 */
import { mesaDelResolutor } from '#dominio/instrumentos/ins-resolutor-de-nombres-de-l/instrumento.ts';
import type { AccionDeGuion, AmbitoConNombres, Busqueda, VistaDeNombres } from '#dominio/lenguaje-l/index.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import { Marcado } from '../../texto/Marcado.tsx';
import { useAsomar } from '../comun/asomar.ts';
import type { Medidas } from '../formas/comun.ts';
import { elDeLaLinea, recuadrar } from './recuadros.ts';
import type { Recuadro } from './recuadros.ts';

type Props = PropsDeVista<typeof mesaDelResolutor>;

/** Los ámbitos que ya se han abierto, con los que se han cerrado marcados. */
const abiertosYCerrados = ({ abiertos, cerrados }: VistaDeNombres) =>
  new Map(
    [
      ...cerrados.map((uno) => ({ ...uno, cerrado: true })),
      ...abiertos.map((uno) => ({ ...uno, cerrado: false })),
    ].map((uno) => [uno.ambito.id, uno] as const),
  );

interface Leyendo extends Pick<Props, 'pieza'> {
  readonly hechos: ReturnType<typeof abiertosYCerrados>;
  readonly busqueda: Busqueda | null;
  readonly lineas: readonly string[];
}

/** Los nombres que cuelgan de una pared a la altura de una línea. */
function Nombres({
  simbolos,
  cerrado,
  busqueda,
  pieza,
}: Pick<Leyendo, 'busqueda' | 'pieza'> & {
  readonly simbolos: AmbitoConNombres['simbolos'];
  readonly cerrado: boolean;
}) {
  return simbolos.map(({ id, nombre, capturada }) => (
    <span
      key={id}
      className="resolutor__nombre"
      data-cerrado={cerrado ? '' : undefined}
      data-hallado={id === busqueda?.simbolo ? '' : undefined}
      data-capturada={capturada ? '' : undefined}
      {...pieza(`simbolo-${id}`)}
    >
      <code>{nombre}</code>
    </span>
  ));
}

/** Una línea del programa, con el nombre que se está buscando marcado. */
function Linea({
  numero,
  lineas,
  busqueda,
}: Pick<Leyendo, 'lineas' | 'busqueda'> & { readonly numero: number }) {
  const texto = lineas[numero - 1] ?? '';
  if (busqueda?.tramo.inicio.linea !== numero) return <code>{texto}</code>;
  const letras = Array.from(texto);
  const desde = busqueda.tramo.inicio.columna - 1;
  const hasta = desde + busqueda.nombre.length;
  return (
    <code data-actual="">
      {letras.slice(0, desde).join('')}
      <mark>{letras.slice(desde, hasta).join('')}</mark>
      {letras.slice(hasta).join('')}
    </code>
  );
}

/** En qué línea cuelga un nombre: donde se declara, y si eso queda fuera de su recuadro, en la primera de dentro. */
const cuelgaEn = (tramo: AmbitoConNombres['simbolos'][number]['tramo'], { desde }: Recuadro): number =>
  Math.max(desde, tramo?.inicio.linea ?? 0);

/** Un recuadro con sus líneas, sus nombres y los que lleva dentro. Todos comparten las filas, una por línea. */
function Cuarto({ recuadro, ...leyendo }: Leyendo & { readonly recuadro: Recuadro }) {
  const { hechos, busqueda, lineas, pieza } = leyendo;
  const { id, desde, hasta, dentro, nivel } = recuadro;
  const suyo = hechos.get(id);
  const fila = (linea: number): number => linea - desde + 1;
  const suyas = Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i).filter(
    (linea) => linea > 0 && !dentro.some((uno) => uno.desde <= linea && linea <= uno.hasta),
  );
  const colgados = Map.groupBy(suyo?.simbolos ?? [], ({ tramo }) => cuelgaEn(tramo, recuadro));
  return (
    <div
      className="resolutor__recuadro"
      data-cerrado={suyo?.cerrado === true ? '' : undefined}
      data-abierto={suyo?.cerrado === false ? '' : undefined}
      data-mirado={busqueda?.recorrido.includes(id) === true ? '' : undefined}
      {...(suyo === undefined ? {} : pieza(`ambito-${id}`))}
    >
      {suyas.map((linea) => (
        <span key={linea} className="resolutor__linea" style={{ gridRow: fila(linea) }}>
          <Linea numero={linea} lineas={lineas} busqueda={busqueda} />
        </span>
      ))}
      {dentro.map((uno) => (
        <div
          key={uno.id}
          className="resolutor__hueco"
          style={{ gridRow: `${fila(uno.desde)} / ${fila(uno.hasta) + 1}` }}
        >
          <Cuarto recuadro={uno} {...leyendo} />
        </div>
      ))}
      {suyo !== undefined &&
        [...colgados].map(([linea, simbolos]) => (
          <span
            key={`nombres ${linea}`}
            className="resolutor__pared"
            data-de-l={nivel === 0 ? '' : undefined}
            style={{ gridRow: fila(linea) }}
          >
            {nivel === 0 && <span>Ya viene con L</span>}
            <Nombres simbolos={simbolos} cerrado={suyo.cerrado} busqueda={busqueda} pieza={pieza} />
          </span>
        ))}
    </div>
  );
}

const DONDE: Readonly<Record<Busqueda['hallazgo'], string>> = {
  ranura: 'es de esta función',
  captura: 'es de la función de fuera',
  global: 'es del programa',
  sobrecargada: 'es de L, con varias versiones',
  nada: 'no está en ninguno',
};

/** De la línea del uso a la del nombre, por dentro de la pared de la que cuelga. */
function Hilo({
  busqueda,
  recuadros,
  hechos,
  relacion,
}: Pick<Props, 'relacion'> &
  Pick<Leyendo, 'hechos'> & { readonly busqueda: Busqueda; readonly recuadros: readonly Recuadro[] }) {
  const { tramo, simbolo } = busqueda;
  const uso = tramo.inicio.linea;
  const enSuNivel = (unos: readonly Recuadro[]): Recuadro | undefined =>
    unos
      .map((uno) =>
        hechos.get(uno.id)?.simbolos.some(({ id }) => id === simbolo) === true ? uno : enSuNivel(uno.dentro),
      )
      .find((uno) => uno !== undefined);
  const casa = enSuNivel(recuadros);
  const suyos = hechos.get(casa?.id ?? 0)?.simbolos ?? [];
  const lugar = suyos.findIndex(({ id }) => id === simbolo);
  const llega = casa === undefined ? 0 : cuelgaEn(suyos[lugar]?.tramo ?? null, casa);
  // Los que cuelgan más a la derecha en la misma línea. El hilo pasa por detrás de ellos.
  const delante = suyos
    .slice(lugar + 1)
    .filter(({ tramo }) => casa !== undefined && cuelgaEn(tramo, casa) === llega);
  const medidas: Medidas = {
    '--pared': casa?.nivel ?? 0,
    '--dentro-de': elDeLaLinea(recuadros, uso)?.nivel ?? 0,
    '--columna': tramo.inicio.columna - 1,
    '--hasta-el': `calc(8px${delante.map(({ nombre }) => ` + max(var(--dedo), ${nombre.length}ch + 10px) + 8px`).join('')})`,
  };
  return (
    <i
      className="resolutor__hilo"
      data-sin-hallar={simbolo === null ? '' : undefined}
      data-misma={llega === uso ? '' : undefined}
      style={{ ...medidas, gridRow: `${Math.min(llega, uso) + 1} / ${uso + 2}` }}
      {...(simbolo === null ? {} : relacion('busqueda', `simbolo-${simbolo}`))}
    />
  );
}

function Vista({ estado, pieza, relacion, paso, medio }: Props) {
  const { guion, vista } = estado;
  const { texto, busqueda, capturas, errores } = vista;
  const programa = useAsomar<HTMLDivElement>('[data-actual]', paso);
  const lineas = texto.trimEnd().split('\n');
  const recuadros = recuadrar(guion, lineas.length);
  const hechos = abiertosYCerrados(vista);
  const aparte = errores.length > 0 || guion.some(({ tipo }) => tipo === 'captura' || tipo === 'error');
  const mirados = busqueda?.recorrido.length ?? 0;
  // El primer ámbito que se abre es el de lo que ya viene con L.
  const esDeL = vista.abiertos[0]?.simbolos.some(({ id }) => id === busqueda?.simbolo) ?? false;
  const medidas: Medidas = { '--lineas': lineas.length };
  return (
    <div
      className="resolutor"
      data-con-aparte={aparte ? '' : undefined}
      data-en-papel={medio === 'papel' ? '' : undefined}
    >
      <div ref={programa} className="resolutor__programa banco__desliza">
        <div className="resolutor__casa" style={medidas}>
          {recuadros.map((recuadro) => (
            <Cuarto
              key={recuadro.id}
              recuadro={recuadro}
              hechos={hechos}
              busqueda={busqueda}
              lineas={lineas}
              pieza={pieza}
            />
          ))}
          {busqueda !== null && (
            <Hilo busqueda={busqueda} recuadros={recuadros} hechos={hechos} relacion={relacion} />
          )}
        </div>
      </div>
      {busqueda !== null && (
        <p className="resolutor__busca" {...pieza('busqueda')}>
          Busca <code data-valor>{busqueda.nombre}</code> en {mirados}{' '}
          {mirados === 1 ? 'recuadro' : 'recuadros'}: {esDeL ? 'es de L' : DONDE[busqueda.hallazgo]}
        </p>
      )}
      {capturas.length + errores.length > 0 && (
        <div className="resolutor__aparte banco__desliza">
          {capturas.map(({ funcion, captura }, i) => (
            <p key={`captura ${i}`} {...pieza(`captura-${i}`)}>
              {funcion === '' ? 'La función sin nombre' : <code>{funcion}</code>} se lleva{' '}
              <code data-valor>{captura.nombre}</code>
            </p>
          ))}
          {errores.map(({ mensaje, tramo }, i) => (
            <p key={`error ${i}`} data-error="" {...pieza(`error-${i}`)}>
              Línea {tramo.inicio.linea}. <Marcado texto={mensaje} />
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

const AJUSTES: readonly Ajuste<Props['configuracion']>[] = [
  {
    id: 'programa',
    clase: 'texto',
    rotulo: 'El programa',
    ayuda: 'Quita una de las tres declaraciones y mira a cuál va el hilo.',
    renglones: 9,
    leer: ({ fuente }) => fuente,
    poner: (con, fuente) => {
      const { vista, guion } = mesaDelResolutor.motor.iniciar({ fuente });
      const [error] = vista.errores;
      if (error !== undefined) return { error: `Línea ${error.tramo.inicio.linea}. ${error.mensaje}` };
      return guion.length === 0 ? { error: 'Escribe algo que leer.' } : { ...con, fuente };
    },
  },
];

export default registrarVista(mesaDelResolutor, {
  Vista,
  ajustes: AJUSTES,
  ajustables: ['tres-ambitos'],
  acciones: ({ vista }): readonly AccionDeGuion[] => (vista.abiertos.length > 1 ? ['salir'] : []),
});
