/**
 * El programa, con un recuadro alrededor de las líneas de cada ámbito. Los nombres cuelgan de la pared de su recuadro, en
 * la línea en la que se declaran. Al buscar uno, un hilo sale del que lo usa y cruza paredes hacia fuera hasta que lo
 * encuentra. Un recuadro cerrado se queda a rayas, y sus nombres, tachados.
 */
import { mesaDelResolutor } from '#dominio/instrumentos/ins-resolutor-de-nombres-de-l/instrumento.ts';
import type { AccionDeGuion, AmbitoConNombres, Busqueda, VistaDeNombres } from '#dominio/lenguaje-l/index.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import { useAsomar } from '../comun/asomar.ts';
import type { Medidas } from '../formas/comun.ts';
import { recuadrar } from './recuadros.ts';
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

function Nombres({
  simbolos,
  cerrado,
  hallado,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly simbolos: AmbitoConNombres['simbolos'];
  readonly cerrado: boolean;
  readonly hallado: number | null;
}) {
  return simbolos.map(({ id, nombre, capturada }) => (
    <span
      key={id}
      className="resolutor__nombre"
      data-cerrado={cerrado ? '' : undefined}
      data-hallado={id === hallado ? '' : undefined}
      data-capturada={capturada ? '' : undefined}
      {...pieza(`simbolo-${id}`)}
    >
      <code>{nombre}</code>
    </span>
  ));
}

/** Una línea del programa, con el nombre que se está buscando o declarando marcado. */
function Linea({
  texto,
  numero,
  busqueda,
}: {
  readonly texto: string;
  readonly numero: number;
  readonly busqueda: Busqueda | null;
}) {
  const suya = busqueda?.tramo.inicio.linea === numero ? busqueda.tramo : null;
  const [desde, hasta] = [
    (suya?.inicio.columna ?? 1) - 1,
    (suya?.inicio.columna ?? 1) - 1 + (busqueda?.nombre.length ?? 0),
  ];
  const letras = Array.from(texto);
  return (
    <code className="resolutor__linea" data-actual={suya === null ? undefined : ''}>
      {suya === null ? (
        texto
      ) : (
        <>
          {letras.slice(0, desde).join('')}
          <mark>{letras.slice(desde, hasta).join('')}</mark>
          {letras.slice(hasta).join('')}
        </>
      )}
    </code>
  );
}

const DONDE: Readonly<Record<Busqueda['hallazgo'], string>> = {
  ranura: 'es de esta función',
  captura: 'es de la función de fuera',
  global: 'es del programa',
  sobrecargada: 'es de L, con varias versiones',
  nada: 'no está en ninguno',
};

/** La primera fila es la de lo que ya viene con L, y después va una por línea. */
const filaDe = (linea: number): number => linea + 1;

function Vista({ estado, pieza, relacion, paso, medio }: Props) {
  const { guion, vista } = estado;
  const { texto, busqueda, capturas, errores } = vista;
  const programa = useAsomar<HTMLDivElement>('[data-actual]', paso);
  const recuadros = recuadrar(guion);
  const hechos = abiertosYCerrados(vista);
  const hallado = busqueda?.simbolo ?? null;
  const mirados = busqueda?.recorrido ?? [];
  const lineas = texto.trimEnd().split('\n');
  const [deL] = recuadros;
  const conCapturas = guion.some(({ tipo }) => tipo === 'captura');
  const conErrores = errores.length > 0 || guion.some(({ tipo }) => tipo === 'error');

  const enSuLinea = (recuadro: Recuadro) => {
    const suyo = hechos.get(recuadro.id);
    if (suyo === undefined || recuadro.lineas === null) return [];
    const porLinea = Map.groupBy(suyo.simbolos, ({ tramo }) => tramo?.inicio.linea ?? 1);
    return [...porLinea].map(([linea, simbolos]) => {
      const sitio: Medidas = { '--nivel': recuadro.nivel };
      return (
        <span
          key={`${recuadro.id} ${linea}`}
          className="resolutor__pared"
          style={{ ...sitio, gridRow: filaDe(linea) }}
        >
          <Nombres simbolos={simbolos} cerrado={suyo.cerrado} hallado={hallado} pieza={pieza} />
        </span>
      );
    });
  };

  /** De la línea del uso a la de la declaración, por dentro de la pared del recuadro en el que está. */
  const hilo = () => {
    if (busqueda === null) return null;
    const suyo = recuadros.find(({ id }) => hechos.get(id)?.simbolos.some((uno) => uno.id === hallado));
    const declarada = hechos.get(suyo?.id ?? 0)?.simbolos.find(({ id }) => id === hallado)?.tramo;
    const [de, a] = [busqueda.tramo.inicio.linea, declarada?.inicio.linea ?? 0];
    const sitio: Medidas = { '--nivel': suyo?.nivel ?? 0, '--columna': busqueda.tramo.inicio.columna - 1 };
    return (
      <i
        className="resolutor__hilo"
        data-sin-hallar={hallado === null ? '' : undefined}
        data-misma={de === a ? '' : undefined}
        style={{ ...sitio, gridRow: `${filaDe(Math.min(a, de))} / ${filaDe(de) + 1}` }}
        {...(hallado === null ? {} : relacion('busqueda', `simbolo-${hallado}`))}
      />
    );
  };

  return (
    <div className="resolutor" data-en-papel={medio === 'papel' ? '' : undefined}>
      <div ref={programa} className="resolutor__programa banco__desliza">
        <div className="resolutor__casa">
          {recuadros.map(({ id, nivel, lineas: suyas }) => {
            const suyo = hechos.get(id);
            const sitio: Medidas = { '--nivel': nivel };
            const [desde, hasta] = suyas ?? [0, lineas.length];
            return suyo === undefined ? null : (
              <span
                key={id}
                className="resolutor__recuadro"
                data-cerrado={suyo.cerrado ? '' : undefined}
                data-mirado={mirados.includes(id) ? '' : undefined}
                style={{
                  ...sitio,
                  gridRow: `${filaDe(desde)} / ${filaDe(Math.min(hasta, lineas.length)) + 1}`,
                }}
                {...pieza(`ambito-${id}`)}
              />
            );
          })}
          <p className="resolutor__de-l">
            <span>Ya viene con L</span>
            <Nombres
              simbolos={hechos.get(deL?.id ?? 0)?.simbolos ?? []}
              cerrado={hechos.get(deL?.id ?? 0)?.cerrado ?? false}
              hallado={hallado}
              pieza={pieza}
            />
          </p>
          {lineas.map((linea, i) => (
            <span key={i} className="resolutor__renglon" style={{ gridRow: filaDe(i + 1) }}>
              <Linea texto={linea} numero={i + 1} busqueda={busqueda} />
            </span>
          ))}
          {recuadros.flatMap(enSuLinea)}
          {hilo()}
        </div>
      </div>
      <p className="resolutor__busca">
        {busqueda !== null && (
          <span {...pieza('busqueda')}>
            Busca <code data-valor>{busqueda.nombre}</code> en {mirados.length}{' '}
            {mirados.length === 1 ? 'recuadro' : 'recuadros'}: {DONDE[busqueda.hallazgo]}
          </span>
        )}
      </p>
      {(conCapturas || conErrores) && (
        <div className="resolutor__aparte banco__desliza">
          {capturas.map(({ funcion, captura }, i) => (
            <p key={`captura ${i}`} {...pieza(`captura-${i}`)}>
              {funcion === '' ? 'La función sin nombre' : <code>{funcion}</code>} se lleva{' '}
              <code data-valor>{captura.nombre}</code>
            </p>
          ))}
          {errores.map(({ mensaje, tramo }, i) => (
            <p key={`error ${i}`} data-error="" {...pieza(`error-${i}`)}>
              Línea {tramo.inicio.linea}. {mensaje}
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
