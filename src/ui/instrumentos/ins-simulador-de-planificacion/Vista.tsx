import type { ReactNode } from 'react';
import {
  COMO_MUCHO,
  escribirEncargos,
  leerEncargos,
} from '#dominio/instrumentos/ins-simulador-de-planificacion/encargos-escritos.ts';
import { mesaDePlanificacion } from '#dominio/instrumentos/ins-simulador-de-planificacion/instrumento.ts';
import {
  leQueda,
  leToca,
  media,
  REPARTEN_POR_TURNOS,
  respuesta,
  retorno,
} from '#dominio/instrumentos/ins-simulador-de-planificacion/maquina.ts';
import type { Configuracion, Trabajo } from '#dominio/instrumentos/ins-simulador-de-planificacion/maquina.ts';
import {
  idDe,
  idDeCuenta,
  idDeTramo,
  losDe,
  nombresDeCola,
  porColas,
  trozosDe,
} from '#dominio/instrumentos/ins-simulador-de-planificacion/piezas.ts';
import type { Trozo } from '#dominio/instrumentos/ins-simulador-de-planificacion/piezas.ts';
import { conComa, NOMBRES, REGLAS } from '#dominio/instrumentos/ins-simulador-de-planificacion/textos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Eje, enElInstante, enElTiempo, Rollo } from '../linea-de-tiempo/Rollo.tsx';
import type { Medidas } from '../linea-de-tiempo/Rollo.tsx';
import { DEDO, numerosDelEje, zonasDe } from '../linea-de-tiempo/tiempo.ts';
import type { Escala, Trecho } from '../linea-de-tiempo/tiempo.ts';
import {
  cuandoAsoma,
  dondeSeClava,
  escalaDe,
  hastaDonde,
  lleva,
  loQuePone,
  pisosDe,
  ratosDe,
} from './geometria.ts';
import type { Piso as PisoDeTrozo } from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDePlanificacion>;

/* — La escala, una vez por configuración ————————————————————————————————— */

const escalas = new WeakMap<Configuracion, Escala>();

function laEscala(escena: string, configuracion: Configuracion): Escala {
  const sabida = escalas.get(configuracion);
  if (sabida !== undefined) return sabida;
  const suya = mesaDePlanificacion.escenarios.find(({ id }) => id === escena);
  const historias =
    suya?.comparar === undefined ? [configuracion] : [suya.configuracion, suya.comparar.configuracion];
  const escala = escalaDe(historias, suya?.horizonte ?? 0);
  escalas.set(configuracion, escala);
  return escala;
}

/* — Las fichas ————————————————————————————————————————————————————————————— */

interface PropsDeFicha extends Pick<Props, 'estado' | 'anterior' | 'sucesos' | 'pieza'> {
  readonly trabajo: Trabajo;
  readonly children?: ReactNode;
  readonly estilo?: Medidas;
}

/** El papel de un trabajo. Lleva siempre su letra y su tinta, esté donde esté. */
function Ficha({ trabajo, estado, anterior, sucesos, pieza, children, estilo }: PropsDeFicha) {
  const asoma = anterior === null ? null : cuandoAsoma(trabajo, sucesos, anterior.ahora, estado.ahora);
  return (
    <span
      className="pla-ficha"
      data-tinte={estado.trabajos.indexOf(trabajo)}
      data-empezado={trabajo.hecho > 0 ? '' : undefined}
      data-situacion={trabajo.situacion}
      data-viaja={asoma === null ? undefined : ''}
      style={{ ...estilo, ...(asoma === null ? {} : { '--asoma': asoma }) }}
      {...pieza(idDe(trabajo))}
    >
      <b>{trabajo.nombre}</b>
      {children}
    </span>
  );
}

function FichaEnCola({
  relacion,
  toca,
  ...resto
}: Omit<PropsDeFicha, 'children' | 'estilo'> & Pick<Props, 'relacion'> & { readonly toca: boolean }) {
  const { estado, trabajo } = resto;
  const { politica, cuanto } = estado.reglas;
  const porBilletes = politica === 'loteria' || politica === 'pasos';
  const estilo: Medidas = {
    '--peso': porBilletes ? trabajo.billetes : leQueda(trabajo),
    // Por dónde se cortará el papel, si se reparte por turnos.
    '--corte': REPARTEN_POR_TURNOS.has(politica) && !porBilletes ? cuanto / leQueda(trabajo) : 2,
  };
  return (
    <Ficha {...resto} estilo={estilo}>
      <span>{loQuePone(estado, trabajo)}</span>
      {toca && (
        <svg className="pla-toca" viewBox="0 0 10 8" aria-hidden>
          <path d="M5 0V7M1.5 3.5 5 7 8.5 3.5" {...relacion('procesador', idDe(trabajo))} />
        </svg>
      )}
    </Ficha>
  );
}

/* — La cola, o las tres colas ——————————————————————————————————————————————— */

function Colas(props: Pick<Props, 'estado' | 'anterior' | 'sucesos' | 'pieza' | 'relacion'>) {
  const { estado, pieza } = props;
  const { politica } = estado.reglas;
  const varias = porColas(estado);
  // En el sorteo no se sabe a quién le toca hasta que sale el billete, y a mano lo decide quien lee.
  const sigue = politica === 'loteria' || politica === 'a-mano' ? undefined : leToca(estado);
  const titulo = (
    <p className="pla-titulo">
      <i className="pla-rato" data-que="espera" />
      <b>{varias ? 'Colas' : 'Cola'}</b> <span>{REGLAS[politica]}</span>
    </p>
  );
  const estantes = nombresDeCola(estado).map((cola) => {
    const fichas = losDe(estado, cola).map((trabajo) => (
      <FichaEnCola key={trabajo.nombre} {...props} trabajo={trabajo} toca={trabajo === sigue} />
    ));
    return varias ? (
      <div key={cola} className="pla-estante" {...pieza(cola)}>
        <span className="pla-nivel">{cola.slice('cola-'.length)}</span>
        {fichas}
      </div>
    ) : (
      <div key={cola} className="pla-cola" {...pieza(cola)}>
        {titulo}
        <div className="pla-estante">{fichas}</div>
      </div>
    );
  });
  return varias ? (
    <div className="pla-cola">
      {titulo}
      {estantes}
    </div>
  ) : (
    estantes
  );
}

/** Lo que cruza el papel de arriba abajo: cuándo subieron todos, y por dónde se va. */
const Instantes = ({ impulsos }: { readonly impulsos: readonly number[] }) => (
  <>
    {impulsos.map((cuando) => (
      <i key={cuando} className="pla-impulso" style={enElInstante(cuando)} />
    ))}
    <i className="tiempo-ahora" />
  </>
);

/* — El procesador ————————————————————————————————————————————————————————— */

/** La parte de un trozo que corrió desde una misma cola. */
function Piso({ piso, desde }: { readonly piso: PisoDeTrozo; readonly desde: number }) {
  const estilo: Medidas = {
    ...enElTiempo({ desde: piso.desde - desde, hasta: piso.hasta - desde }),
    '--nivel': piso.nivel,
  };
  return <i className="tiempo-bloque" style={estilo} />;
}

function TrozoDibujado({
  trozo,
  zona,
  estado,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly trozo: Trozo; readonly zona: Trecho }) {
  const { clase, quien, desde, hasta } = trozo;
  const pisos = clase === 'corre' && porColas(estado) ? pisosDe(trozo) : [];
  const enSuPiso: Medidas = { '--nivel': pisos[0]?.nivel ?? 0 };
  const estilo: Medidas = {
    ...enElTiempo(trozo),
    // Hasta dónde llega el dedo a cada lado, en milisegundos. Los estrechos van por encima de los anchos.
    '--antes-de': desde - zona.desde,
    '--despues-de': zona.hasta - hasta,
    zIndex: Math.max(1, 999 - Math.round(hasta - desde)),
  };
  return (
    <span
      className="tiempo-trozo"
      data-clase={clase}
      data-tinte={estado.trabajos.findIndex(({ nombre }) => nombre === quien)}
      style={estilo}
      {...pieza(idDeTramo(trozo))}
    >
      {pisos.length === 0 ? (
        <i className="tiempo-bloque" />
      ) : (
        pisos.map((piso) => <Piso key={piso.desde} piso={piso} desde={desde} />)
      )}
      {clase !== 'parado' && <b style={enSuPiso}>{quien}</b>}
    </span>
  );
}

function Procesador({
  estado,
  pieza,
  escala,
  ancho,
  impulsos,
}: Pick<Props, 'estado' | 'pieza'> & {
  readonly escala: Escala;
  readonly ancho: number;
  readonly impulsos: readonly number[];
}) {
  const { tramos, ahora } = estado;
  const trozos = trozosDe(estado);
  const zonas = zonasDe(trozos, DEDO / escala.minima);
  const trabaja = tramos
    .filter(({ clase }) => clase === 'corre')
    .reduce((suma, { desde, hasta }) => suma + hasta - desde, 0);
  return (
    <div className="pla-procesador" {...pieza('procesador')}>
      <p className="pla-titulo">
        <i className="pla-rato" data-que="corre" />
        <b>Procesador</b>{' '}
        <span>{ahora === 0 ? 'libre' : `trabaja ${conComa(trabaja)} de ${conComa(ahora)} ms`}</span>
      </p>
      <span className="tiempo-tira" data-pisos={porColas(estado) ? '' : undefined}>
        {tramos.map(
          (tramo) =>
            tramo.clase === 'cambia' && (
              <i key={tramo.desde} className="pla-cambio" style={enElTiempo(tramo)} />
            ),
        )}
        {trozos.map((trozo, lugar) => (
          <TrozoDibujado
            key={trozo.desde}
            trozo={trozo}
            zona={zonas[lugar] ?? trozo}
            estado={estado}
            pieza={pieza}
          />
        ))}
      </span>
      <Eje hasta={ancho} salto={escala.salto} />
      <Instantes impulsos={impulsos} />
    </div>
  );
}

/* — Un carril por trabajo ——————————————————————————————————————————————————— */

function Carril(
  props: Pick<Props, 'estado' | 'anterior' | 'sucesos' | 'pieza'> & { readonly trabajo: Trabajo },
) {
  const { estado, anterior, sucesos, trabajo, pieza } = props;
  const { nombre, llega, situacion, acabo } = trabajo;
  return (
    <div className="pla-fila" data-tinte={estado.trabajos.indexOf(trabajo)}>
      <div
        className="pla-carril"
        data-acabado={acabo === null ? undefined : ''}
        {...pieza(idDeCuenta(trabajo))}
      >
        <span className="pla-cuenta">
          <b>{nombre}</b>
          <span data-valor>{conComa(lleva(estado, trabajo))}</span>
        </span>
        <span className="tiempo-tira">
          {ratosDe(estado, trabajo).map((rato) => (
            <i key={rato.desde} className="pla-rato" data-que={rato.que} style={enElTiempo(rato)} />
          ))}
        </span>
        <i className="pla-llegada" style={enElInstante(llega)} />
      </div>
      {situacion !== 'listo' && (
        <Ficha
          {...{ estado, anterior, sucesos, trabajo, pieza }}
          estilo={enElInstante(dondeSeClava(trabajo))}
        />
      )}
    </div>
  );
}

/* — Lo que se mide ————————————————————————————————————————————————————————— */

const SITIOS = [
  ['llegadas', 'Por llegar', 'llega'],
  ['disco', 'En el disco', 'disco'],
  ['terminados', 'Acabados', 'acaba'],
] as const;

function Medida({
  estado,
  pieza,
  id,
  rotulo,
  resto,
  de,
}: Pick<Props, 'estado' | 'pieza'> & {
  readonly id: string;
  readonly rotulo: string;
  /** Lo que se deja de leer si no hay sitio. */
  readonly resto: string;
  readonly de: (trabajo: Trabajo) => number | null;
}) {
  const suya = media(estado, de);
  const faltan = suya !== null && suya.de < estado.trabajos.length;
  return (
    <p className="pla-medida" {...pieza(id)}>
      <span>
        {rotulo} <i className="pla-de-sobra">{resto}</i>
      </span>{' '}
      <b data-valor>{suya === null ? 'sin datos' : `${conComa(suya.valor)} ms`}</b>
      {faltan && <span>{` (${String(suya.de)} de ${String(estado.trabajos.length)})`}</span>}
    </p>
  );
}

function Vista(props: Props) {
  const { estado, anterior, escena, configuracion, paso, medio, pieza } = props;
  const { trabajos, ahora, reglas } = estado;
  const escala = laEscala(escena, configuracion);
  const ancho = hastaDonde(estado, escala.ventana);
  const enPapel = medio === 'papel';
  const medidas: Medidas = {
    '--antes': anterior?.ahora ?? ahora,
    '--ahora': ahora,
    '--este-paso': paso,
    // En papel no hay quien desplace nada: la historia entera se ajusta al ancho.
    '--minima': enPapel ? 0 : escala.minima,
    '--ventana': enPapel ? ancho : escala.ventana,
  };
  const { impulso } = reglas;
  const impulsos =
    porColas(estado) && impulso !== null ? numerosDelEje(ancho, impulso).filter((cuando) => cuando > 0) : [];
  return (
    <div className="tiempo pla" style={medidas}>
      <Colas {...props} />
      <Rollo ancho={ancho}>
        <Procesador {...{ estado, pieza, escala, ancho, impulsos }} />
        <div className="pla-carriles">
          {trabajos.map((trabajo) => (
            <Carril key={trabajo.nombre} {...props} trabajo={trabajo} />
          ))}
          <Instantes impulsos={impulsos} />
        </div>
      </Rollo>
      <div className="pla-sitios">
        {SITIOS.filter(([id]) => id !== 'disco' || trabajos.some(({ disco }) => disco !== null)).map(
          ([id, rotulo, que]) => (
            <p key={id} {...pieza(id)}>
              <i className="pla-rato" data-que={que} />
              {rotulo} <b data-valor>{losDe(estado, id).length}</b>
            </p>
          ),
        )}
      </div>
      <div className="pla-medidas" {...pieza('medidas')}>
        <Medida
          estado={estado}
          pieza={pieza}
          id="medidas/retorno"
          rotulo="Retorno"
          resto="medio"
          de={retorno}
        />
        <Medida
          estado={estado}
          pieza={pieza}
          id="medidas/respuesta"
          rotulo="Respuesta"
          resto="media"
          de={respuesta}
        />
      </div>
    </div>
  );
}

/* — Lo que se puede cambiar ————————————————————————————————————————————————— */

const POLITICAS = ['fifo', 'sjf', 'stcf', 'turnos', 'mlfq', 'loteria', 'pasos', 'a-mano'] as const;
const conColas = ({ politica }: Configuracion): boolean => politica === 'mlfq';
const enMilisegundos = (ms: number): string => `${String(ms)} ms`;

export default registrarVista(mesaDePlanificacion, {
  Vista,
  viajes,
  ajustes: [
    {
      clase: 'elegir',
      id: 'politica',
      rotulo: 'A quién le toca',
      opciones: POLITICAS.map((politica) => ({ valor: politica, rotulo: NOMBRES[politica] })),
      leer: ({ politica }) => politica,
      poner: (configuracion, valor) => ({
        ...configuracion,
        politica: POLITICAS.find((politica) => politica === valor) ?? configuracion.politica,
      }),
    },
    {
      clase: 'texto',
      id: 'encargos',
      rotulo: 'Los trabajos',
      ayuda: `Uno por renglón, hasta ${String(COMO_MUCHO)}: letra, cuándo llega y cuánto dura. Si va al disco, «disco 4/12» es correr 4 ms y esperar 12. Para el sorteo, «billetes 50».`,
      renglones: 4,
      leer: ({ encargos }) => escribirEncargos(encargos),
      poner: (configuracion, escrito) => {
        const encargos = leerEncargos(escrito);
        return 'error' in encargos ? encargos : { ...configuracion, encargos };
      },
    },
    {
      clase: 'numero',
      id: 'cuanto',
      rotulo: 'Lo que dura un turno',
      minimo: 2,
      maximo: 40,
      escribir: enMilisegundos,
      disponible: ({ politica }) => REPARTEN_POR_TURNOS.has(politica),
      leer: ({ cuanto }) => cuanto,
      poner: (configuracion, cuanto) => ({ ...configuracion, cuanto }),
    },
    {
      clase: 'numero',
      id: 'cambio',
      rotulo: 'Lo que cuesta cambiar',
      minimo: 0,
      maximo: 5,
      escribir: (ms) => (ms === 0 ? 'nada' : enMilisegundos(ms)),
      leer: ({ cambio }) => cambio,
      poner: (configuracion, cambio) => ({ ...configuracion, cambio }),
    },
    {
      clase: 'activar',
      id: 'retiene',
      rotulo: 'No suelta el procesador',
      ayuda: 'El que espera al disco se lo queda hasta que el disco contesta.',
      disponible: ({ encargos }) => encargos.some(({ disco }) => disco !== undefined),
      leer: ({ retiene }) => retiene,
      poner: (configuracion, retiene) => ({ ...configuracion, retiene }),
    },
    {
      clase: 'numero',
      id: 'cupo',
      rotulo: 'Lo que se gasta en cada cola',
      ayuda: 'Al gastarlo, se baja a la siguiente.',
      minimo: 2,
      maximo: 40,
      escribir: enMilisegundos,
      disponible: conColas,
      leer: ({ cupo }) => cupo,
      poner: (configuracion, cupo) => ({ ...configuracion, cupo }),
    },
    {
      clase: 'activar',
      id: 'olvida',
      rotulo: 'Perdona lo gastado',
      ayuda: 'El que suelta el procesador antes de gastarlo todo vuelve a empezar de cero.',
      disponible: conColas,
      leer: ({ olvida }) => olvida,
      poner: (configuracion, olvida) => ({ ...configuracion, olvida }),
    },
    {
      clase: 'numero',
      id: 'impulso',
      rotulo: 'Suben todos',
      minimo: 0,
      maximo: 200,
      salto: 5,
      escribir: (ms) => (ms === 0 ? 'nunca' : `cada ${enMilisegundos(ms)}`),
      disponible: conColas,
      leer: ({ impulso }) => impulso ?? 0,
      poner: (configuracion, impulso) => ({ ...configuracion, impulso: impulso === 0 ? null : impulso }),
    },
  ],
});
