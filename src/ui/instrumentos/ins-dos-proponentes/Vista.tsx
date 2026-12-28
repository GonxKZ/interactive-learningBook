/**
 * Una columna por máquina y una fila por número, del más bajo al más alto. Los sobres esperan en su casilla, y al tocar uno
 * llega. Lo que promete una máquina es una puerta: con los números de debajo ya no se entra. Un voto deja su sello, y con dos
 * sellos en la misma fila hay algo elegido.
 *
 * Los números de Ana están a la izquierda y los de Bea, a la derecha. Si se quitan el turno, las filas crecen de lado a lado
 * y no hay ningún sello.
 */
import {
  mesaDeDosProponentes,
  NOMBRE,
  REGLA_QUE_FALTA,
} from '#dominio/instrumentos/ins-dos-proponentes/instrumento.ts';
import type { Configuracion, Estado, Suceso } from '#dominio/instrumentos/ins-dos-proponentes/instrumento.ts';
import {
  elegidos,
  enCamino,
  estaElegido,
  MAQUINAS,
  PROPONENTES,
  QUIERE,
  QUITADAS,
} from '#dominio/instrumentos/ins-dos-proponentes/paxos.ts';
import type { Grupo, Intento, Maquina } from '#dominio/instrumentos/ins-dos-proponentes/paxos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';
import { Cede, Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeDosProponentes>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

const enMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

/* — Quiénes son —————————————————————————————————————————————————————————————— */

function Cabeza({ estado: { grupo }, pieza }: Con<'estado' | 'pieza'>) {
  const presentes = PROPONENTES.filter((quien) => grupo.intentos.some((uno) => uno.quien === quien));
  return (
    <div className="propone-fila propone-cabeza">
      {presentes.map((quien) => (
        <span key={quien} className="propone-quien" data-quien={quien} {...pieza(quien)}>
          <b>{NOMBRE[quien]}</b>
          <span className="propone-voto" data-color={QUIERE[quien]}>
            {QUIERE[quien]}
          </span>
        </span>
      ))}
      {MAQUINAS.map((maquina) => {
        const { prometido, aceptada } = grupo.maquinas[maquina];
        return (
          <span
            key={maquina}
            className="propone-maquina"
            data-maquina={maquina}
            {...pieza(`maquina-${maquina}`)}
          >
            <b>{NOMBRE[maquina]}</b>
            <small data-valor>
              {prometido === 0 ? 'abierta' : `desde el ${prometido}`}
              <br />
              {aceptada === null ? 'vacía' : `${aceptada.valor}, ${aceptada.numero}`}
            </small>
          </span>
        );
      })}
    </div>
  );
}

/* — Las filas ————————————————————————————————————————————————————————————————— */

/** Lo que ha contestado una máquina a un número. */
function Contesta({ intento, maquina }: { readonly intento: Intento; readonly maquina: Maquina }) {
  const { propone, prepara, acepta } = intento;
  if (acepta[maquina] === 'si' && propone !== null)
    return (
      <span className="propone-voto" data-color={propone}>
        {propone}
      </span>
    );
  if (acepta[maquina] === 'no' || prepara[maquina] === 'no') return <span className="propone-no">no</span>;
  return prepara[maquina] === 'si' ? <span className="propone-si">promete</span> : null;
}

/**
 * Lo que espera para llegar a una máquina: una pregunta es una hoja, y una propuesta, un sobre. Si hay dos cosas, la pregunta
 * asoma por detrás de la propuesta. Y si la propuesta ha llegado antes que la pregunta, encima se ve lo que ha contestado.
 */
function Sobre({
  estado,
  intento,
  maquina,
  actuar,
  medio,
}: { readonly intento: Intento; readonly maquina: Maquina } & Con<'estado' | 'actuar' | 'medio'>) {
  const { numero, propone, prepara, acepta } = intento;
  const que = enCamino(intento, maquina);
  const yaDijo = que === 'prepara' && (acepta[maquina] === 'si' || acepta[maquina] === 'no');
  const llega = mesaDeDosProponentes.motor.describir({ tipo: 'entrega', numero, maquina }, estado);
  const suyo = {
    className: 'propone-sobre',
    'data-que': que,
    'data-color': que === 'acepta' ? propone : undefined,
    'data-dos': que === 'acepta' && prepara[maquina] === 'en-camino' ? '' : undefined,
  };
  const dentro = (
    <>
      {yaDijo && <Contesta intento={intento} maquina={maquina} />}
      <svg viewBox="0 0 28 20" aria-hidden="true">
        {que === 'prepara' ? (
          <>
            <path d="M3 1h16l6 6v12H3z" />
            <path d="M19 1v6h6" />
            <text x="12" y="15">
              ?
            </text>
          </>
        ) : (
          <>
            <path d="M1 1h26v18H1z" />
            <path d="M1 1l13 10L27 1" />
          </>
        )}
      </svg>
    </>
  );
  return medio === 'papel' ? (
    <span {...suyo}>{dentro}</span>
  ) : (
    <button
      type="button"
      {...suyo}
      disabled={actuar === null}
      aria-label={
        yaDijo
          ? `${llega}, que ya ha dicho ${acepta[maquina] === 'si' ? `sí al ${propone ?? ''}` : 'que no'}`
          : llega
      }
      onClick={() => actuar?.({ tipo: 'entrega', numero, maquina })}
    >
      {dentro}
    </button>
  );
}

function Fila({
  estado,
  intento,
  actual,
  pieza,
  actuar,
  medio,
}: { readonly intento: Intento; readonly actual: Maquina | null } & Con<
  'estado' | 'pieza' | 'actuar' | 'medio'
>) {
  const { numero, quien, propone, dejado } = intento;
  const elegido = estaElegido(intento);
  return (
    <div
      className="propone-fila"
      data-elegido={elegido ? '' : undefined}
      data-actual={actual === null ? undefined : ''}
    >
      <span
        className="propone-intento"
        data-quien={quien}
        data-dejado={dejado ? '' : undefined}
        {...pieza(`intento-${numero}`)}
      >
        <b>{numero}</b>
        <small>{elegido ? 'elegido' : (propone ?? 'pregunta')}</small>
      </span>
      {MAQUINAS.map((maquina) => {
        const { prometido } = estado.grupo.maquinas[maquina];
        return (
          <span
            key={maquina}
            className="propone-casilla"
            data-maquina={maquina}
            data-cerrada={numero < prometido ? '' : undefined}
            data-puerta={numero === prometido ? '' : undefined}
            data-reciente={actual === maquina ? '' : undefined}
          >
            {enCamino(intento, maquina) === null ? (
              <Contesta intento={intento} maquina={maquina} />
            ) : (
              <Sobre estado={estado} intento={intento} maquina={maquina} actuar={actuar} medio={medio} />
            )}
          </span>
        );
      })}
    </div>
  );
}

/* — Lo que hay al final ———————————————————————————————————————————————————————— */

const vecesQuePregunta = ({ intentos }: Grupo): string =>
  PROPONENTES.map((quien) => ({ quien, veces: intentos.filter((uno) => uno.quien === quien).length }))
    .filter(({ veces }) => veces > 0)
    .map(({ quien, veces }) => `${NOMBRE[quien]}, ${veces}`)
    .join('; ');

function Final({ estado: { grupo }, pieza }: Con<'estado' | 'pieza'>) {
  const valores = elegidos(grupo);
  const que =
    valores.length === 0
      ? 'Nada elegido'
      : valores.length === 1
        ? `Elegido el ${valores.join('')}`
        : `Elegidos los dos: ${valores.join(' y ')}`;
  return (
    <div className="propone-final">
      <p data-mal={valores.length > 1 ? '' : undefined} {...pieza('elegido')}>
        <b data-valor>{que}</b>
      </p>
      <p {...pieza('regla')}>
        {grupo.quitada === 'ninguna' ? (
          'Están todas las reglas'
        ) : (
          <>
            Falta una regla: <b>{REGLA_QUE_FALTA[grupo.quitada]}</b>
          </>
        )}
      </p>
      <p>
        {grupo.quitada === 'no-prepara' ? 'Han propuesto' : 'Han preguntado'}: {vecesQuePregunta(grupo)}
      </p>
    </div>
  );
}

function Vista({ estado, sucesos, paso, pieza, actuar, medio }: Props) {
  const ultima = sucesos.find((suceso) => suceso.tipo === 'contesta');
  return (
    <Dibujo paso={paso}>
      <Cede minimo={8}>
        <div className="propone-filas">
          <Cabeza estado={estado} pieza={pieza} />
          <div className="propone-fila propone-hueco">
            {MAQUINAS.map((maquina) => (
              <i key={maquina} data-maquina={maquina} />
            ))}
          </div>
          {estado.grupo.intentos.toReversed().map((intento) => (
            <Fila
              key={intento.numero}
              estado={estado}
              intento={intento}
              actual={ultima?.numero === intento.numero ? ultima.maquina : null}
              pieza={pieza}
              actuar={actuar}
              medio={medio}
            />
          ))}
        </div>
      </Cede>
      <Final estado={estado} pieza={pieza} />
    </Dibujo>
  );
}

/** El sobre va a la máquina, y la respuesta vuelve al que preguntó. */
function viajes({
  sucesos,
  anterior,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'contesta') return [];
    const { numero, maquina, que, dice, cuenta } = suceso;
    const intento = anterior.grupo.intentos.find((uno) => uno.numero === numero);
    const [fila, columna] = [`intento-${numero}`, `maquina-${maquina}`];
    return [
      {
        desde: fila,
        hacia: columna,
        que: que === 'prepara' ? `¿${numero}?` : (intento?.propone ?? ''),
        tramo: [0, 0.5],
      },
      {
        desde: columna,
        hacia: fila,
        que: cuenta === null ? (dice === 'si' ? 'sí' : 'no') : `${cuenta.valor}, ${cuenta.numero}`,
        tramo: [0.5, 1],
      },
    ];
  });
}

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    id: 'regla',
    rotulo: 'La regla que falta',
    clase: 'elegir',
    disponible: ({ guiada }) => guiada,
    opciones: QUITADAS.map((quitada) => ({ valor: quitada, rotulo: enMayuscula(REGLA_QUE_FALTA[quitada]) })),
    leer: ({ quitada }) => quitada,
    poner: (configuracion, valor) => ({
      ...configuracion,
      quitada: QUITADAS.find((una) => una === valor) ?? configuracion.quitada,
    }),
  },
  {
    id: 'cuantos',
    rotulo: 'Quién propone',
    clase: 'elegir',
    disponible: ({ guiada }) => !guiada,
    opciones: [
      { valor: '2', rotulo: 'Ana y Bea' },
      { valor: '1', rotulo: 'Solo Ana' },
    ],
    leer: ({ cuantos }) => String(cuantos),
    poner: (configuracion, valor) => ({ ...configuracion, cuantos: valor === '1' ? 1 : 2 }),
  },
];

export default registrarVista(mesaDeDosProponentes, {
  Vista,
  viajes,
  ajustes,
  ajustables: ['quitar-una-regla', 'que-no-acabe'],
});
