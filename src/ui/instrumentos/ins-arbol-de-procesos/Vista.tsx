import type { CSSProperties } from 'react';
import { mesaDelArbol } from '#dominio/instrumentos/ins-arbol-de-procesos/instrumento.ts';
import type { Accion } from '#dominio/instrumentos/ins-arbol-de-procesos/instrumento.ts';
import {
  abiertoDe,
  escribirLlamada,
  esperaDe,
  extremosAbiertos,
  llamadaPendiente,
} from '#dominio/instrumentos/ins-arbol-de-procesos/maquina.ts';
import type {
  Configuracion,
  Estado,
  Fin,
  Proceso,
  Tuberia,
} from '#dominio/instrumentos/ins-arbol-de-procesos/maquina.ts';
import { leerOrden } from '#dominio/instrumentos/ins-arbol-de-procesos/orden.ts';
import {
  ARCHIVOS_COMO_MUCHO,
  escribirCarpeta,
  leerCarpeta,
} from '#dominio/instrumentos/ins-arbol-de-procesos/carpeta-escrita.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import {
  altoDeHoja,
  alturasDe,
  anchoDeHoja,
  bocasDe,
  centroDe,
  centroDeArchivo,
  centroDeProceso,
  filaDeNumero,
  filasDe,
  hilosDe,
  papelPara,
  PID_DE_BASH,
  ramaDe,
  sitioDeAbierto,
  sitioDeNumero,
} from './geometria.ts';
import type { Hilo, Papel } from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelArbol>;
interface Medidas extends CSSProperties {
  readonly [variable: `--${string}`]: number | string;
}

const papeles = new WeakMap<Configuracion, Papel>();
function elPapel(configuracion: Configuracion): Papel {
  const papel = papeles.get(configuracion) ?? papelPara(configuracion);
  papeles.set(configuracion, papel);
  return papel;
}

const idDe = (pid: number): string => `proceso-${String(pid)}`;
const enTanto = (parte: number): string => `${String(Number(parte.toFixed(3)))}%`;
const lineas = (cuantas: number): string => `${String(cuantas)} ${cuantas === 1 ? 'línea' : 'líneas'}`;
const comoAcabo = (fin: Fin): string => (fin.clase === 'codigo' ? `código ${String(fin.codigo)}` : fin.senal);

/* — La terminal —————————————————————————————————————————————————————————————— */

const EN_PANTALLA = 2;

/** El papel continuo de una teletipo: la línea que se ha escrito y, debajo, lo último que ha salido. */
function Terminal({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { terminal, orden } = estado;
  const visto = terminal.length > EN_PANTALLA ? terminal.slice(1 - EN_PANTALLA) : terminal;
  return (
    <div className="prc-terminal" {...pieza('terminal')}>
      <code className="prc-orden">
        <i>$</i> {orden}
      </code>
      <span className="prc-pantalla">
        {terminal.length > EN_PANTALLA && <code>…</code>}
        {visto.map((linea, lugar) => (
          <code key={terminal.length - visto.length + lugar}>{linea}</code>
        ))}
      </span>
      <p>
        <b>Terminal</b>{' '}
        <span data-valor>{terminal.length === 0 ? 'sin salida' : lineas(terminal.length)}</span>
      </p>
    </div>
  );
}

/* — Los procesos ————————————————————————————————————————————————————————————— */

function situacion(estado: Estado, proceso: Proceso): 'zombi' | 'espera' | 'libre' | 'listo' {
  if (proceso.fin !== null) return 'zombi';
  if (esperaDe(estado, proceso) !== null) return 'espera';
  return llamadaPendiente(proceso) === null ? 'libre' : 'listo';
}

const DICHO = { zombi: 'zombi', espera: 'espera', libre: 'libre', listo: 'listo' } as const;

function Llamada({
  estado,
  proceso,
  actuar,
}: Pick<Props, 'estado' | 'actuar'> & { readonly proceso: Proceso }) {
  if (proceso.fin !== null) return <span className="prc-llamada">{comoAcabo(proceso.fin)}</span>;
  const llamada = llamadaPendiente(proceso);
  if (llamada === null)
    return (
      <span className="prc-llamada">{estado.error === null ? 'espera otra línea' : 'no la entiende'}</span>
    );
  const escrita = escribirLlamada(llamada);
  if (actuar === null || esperaDe(estado, proceso) !== null)
    return (
      <span className="prc-llamada">
        <code>{escrita}</code>
      </span>
    );
  const { pid } = proceso;
  return (
    <button
      type="button"
      className="prc-llamada"
      aria-label={`El ${String(pid)} avanza: ${escrita}`}
      onClick={() => {
        actuar({ tipo: 'avanza', pid });
      }}
    >
      <code>{escrita}</code>
    </button>
  );
}

/** La hoja de un proceso: su número, su programa, lo que va a pedir al núcleo y sus descriptores, cada uno en su hueco. */
function Hoja(props: Props & { readonly proceso: Proceso; readonly papel: Papel }) {
  const { estado, anterior, pieza, proceso, papel } = props;
  const { pid, nombre, descriptores } = proceso;
  const antes = anterior?.procesos.find((otro) => otro.pid === pid);
  const nace = anterior !== null && antes === undefined;
  const cambiaDePrograma = antes !== undefined && antes.nombre !== nombre;
  const estilo: Medidas = { '--x': centroDeProceso(papel, pid) };
  const enSuSitio = (numero: number): Medidas => ({
    '--x': sitioDeNumero(papel, pid, numero),
    '--fila': filaDeNumero(papel, pid, numero),
  });
  const como = situacion(estado, proceso);
  return (
    <div
      className="prc-hoja"
      data-es={pid === PID_DE_BASH ? 'bash' : 'hijo'}
      data-situacion={como}
      data-nace={nace ? '' : undefined}
      style={estilo}
      {...pieza(idDe(pid))}
    >
      <p className="prc-nombre">
        <b>{pid}</b>
        <span className={cambiaDePrograma ? 'prc-otro-programa' : undefined}>
          {nombre}
          {cambiaDePrograma && <s aria-hidden>{antes.nombre}</s>}
        </span>
        <small data-valor>{DICHO[como]}</small>
      </p>
      <Llamada {...props} />
      <span className="prc-numeros" data-filas={filasDe(papel, pid)}>
        {/* Los huecos libres también se ven: el siguiente se queda con el más pequeño. */}
        {Array.from({ length: papel.numeros }, (_, numero) => (
          <i key={numero} className="prc-libre" style={enSuSitio(numero)} aria-hidden />
        ))}
        {descriptores.map(({ numero }) => (
          <span
            key={numero}
            className="prc-numero"
            data-lleva={abiertoDe(estado, proceso, numero)?.clase ?? 'terminal'}
            style={enSuSitio(numero)}
            {...pieza(`${idDe(pid)}/descriptor-${String(numero)}`)}
          >
            {numero}
          </span>
        ))}
      </span>
    </div>
  );
}

/** Dónde irá un hijo que no ha nacido, o dónde estuvo uno que ya se ha recogido. */
function Hueco({
  estado,
  anterior,
  orden,
  palabras,
  papel,
}: Pick<Props, 'estado' | 'anterior'> & {
  readonly orden: number;
  readonly palabras: string;
  readonly papel: Papel;
}) {
  const pid = PID_DE_BASH + 1 + orden;
  const recogido = estado.recogidos.find((uno) => uno.pid === pid);
  const estaba = anterior?.procesos.find((uno) => uno.pid === pid);
  const estilo: Medidas = { '--x': centroDe(papel, orden) };
  return (
    <>
      <p className="prc-hueco" style={estilo}>
        <code>{palabras}</code>
        <small>{recogido === undefined ? 'aún no ha nacido' : `recogido, ${comoAcabo(recogido.fin)}`}</small>
      </p>
      {recogido !== undefined && estaba !== undefined && (
        <span className="prc-recogido" style={estilo} aria-hidden>
          <b>{pid}</b> {comoAcabo(recogido.fin)}
        </span>
      )}
    </>
  );
}

/* — Las tuberías y los archivos ——————————————————————————————————————————————— */

const EXTREMOS = ['escritura', 'lectura'] as const;
/** Lo que se puede leer dentro de un hueco de la tubería. */
const LETRAS_EN_EL_TUBO = 2;

function Tubo({
  tuberia,
  estado,
  papel,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly tuberia: Tuberia; readonly papel: Papel }) {
  const bocas = bocasDe(papel, Number(/\d+/u.exec(tuberia.id)?.[0] ?? 1) - 1);
  const estilo: Medidas = {
    '--desde': bocas.escritura,
    '--hasta': bocas.lectura,
    '--caben': estado.capacidad,
  };
  const legibles = tuberia.lineas.every((linea) => linea.length <= LETRAS_EN_EL_TUBO);
  return (
    <div className="prc-tubo" style={estilo} {...pieza(tuberia.id)}>
      {EXTREMOS.map((clase) => {
        const cuantos = extremosAbiertos(estado, tuberia.id, clase);
        return cuantos === 0 ? (
          <i key={clase} className="prc-boca" data-clase={clase} data-cerrada="" />
        ) : (
          <span key={clase} className="prc-boca" data-clase={clase} {...pieza(`${tuberia.id}/${clase}`)}>
            <b data-valor>{cuantos}</b>
          </span>
        );
      })}
      <span className="prc-dentro">
        {tuberia.lineas.map((linea, lugar) => (
          <i key={lugar}>{legibles ? linea : ''}</i>
        ))}
      </span>
      <small data-valor>{tuberia.lineas.length === 0 ? 'vacía' : lineas(tuberia.lineas.length)}</small>
    </div>
  );
}

/** Las que caben al lado del nombre. */
const RAYAS_COMO_MUCHO = 5;
const LETRAS_DE_UNA_LINEA = 8;

function Archivos({ estado, papel, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly papel: Papel }) {
  const { archivos, abiertos } = estado;
  return archivos.map(({ nombre, lineas: suyas }, lugar) => {
    const estilo: Medidas = { '--x': centroDeArchivo(papel, lugar) };
    const deEste = abiertos.flatMap((uno) => (uno.clase === 'archivo' && uno.nombre === nombre ? [uno] : []));
    const [primera = ''] = suyas;
    const corta = suyas.length === 1 && primera.length <= LETRAS_DE_UNA_LINEA;
    return [
      <div key={nombre} className="prc-archivo" style={estilo} {...pieza(`archivo-${String(lugar + 1)}`)}>
        <code>{nombre}</code>
        <small data-valor>
          {suyas.length === 0 ? 'vacío' : corta ? `pone ${primera}` : lineas(suyas.length)}
        </small>
        <span className="prc-rayas">
          {(corta ? [] : suyas).slice(0, RAYAS_COMO_MUCHO).map((linea, cual) => {
            const raya: Medidas = { '--letras': Math.min(linea.length, 16) };
            return <i key={cual} style={raya} />;
          })}
        </span>
      </div>,
      ...deEste.map(({ id, posicion }, cual) => {
        const sitio: Medidas = { '--x': sitioDeAbierto(papel, lugar, cual, deEste.length) };
        return (
          <span key={id} className="prc-abierto" style={sitio} {...pieza(id)}>
            {`línea ${String(posicion)}`}
          </span>
        );
      }),
    ];
  });
}

/* — Los hilos ———————————————————————————————————————————————————————————————— */

function Hilos({
  estado,
  anterior,
  papel,
  relacion,
}: Pick<Props, 'estado' | 'anterior' | 'relacion'> & { readonly papel: Papel }) {
  const alto = alturasDe(papel);
  const ahora = hilosDe(estado, papel);
  const antes = anterior === null ? null : hilosDe(anterior, papel);
  const esta = (unos: readonly Hilo[] | null, { id, hacia }: Hilo): boolean =>
    unos?.some((uno) => uno.id === id && uno.hacia === hacia) ?? true;
  const nacido = (pid: number): boolean => anterior?.procesos.some((uno) => uno.pid === pid) ?? true;
  const bash = estado.procesos.find(({ pid }) => pid === PID_DE_BASH);
  const bashEspera = bash !== undefined && esperaDe(estado, bash)?.clase === 'hijos';
  return (
    <svg
      className="prc-hilos"
      viewBox={`0 0 100 ${String(alto.entero)}`}
      preserveAspectRatio="none"
      aria-hidden
      focusable="false"
    >
      {estado.procesos
        .filter(({ pid }) => pid !== PID_DE_BASH)
        .map(({ pid }) => (
          <path
            key={pid}
            className="prc-rama"
            data-nace={nacido(pid) ? undefined : ''}
            data-espera={bashEspera ? '' : undefined}
            d={ramaDe(papel, pid - PID_DE_BASH - 1)}
            {...(bashEspera ? relacion(idDe(PID_DE_BASH), idDe(pid)) : {})}
          />
        ))}
      {antes
        ?.filter((hilo) => !esta(ahora, hilo))
        .map(({ id, clase, camino }) => (
          <path key={`fue-${id}`} className="prc-hilo" data-clase={clase} data-se-suelta="" d={camino} />
        ))}
      {ahora.map((hilo) => (
        <path
          key={hilo.id}
          className="prc-hilo"
          data-clase={hilo.clase}
          data-nuevo={esta(antes, hilo) ? undefined : nacido(hilo.pid) ? 'suyo' : 'heredado'}
          d={hilo.camino}
          {...relacion(`${idDe(hilo.pid)}/descriptor-${String(hilo.numero)}`, hilo.hacia)}
        />
      ))}
      {estado.procesos.flatMap((proceso) => {
        const espera = proceso.fin === null ? esperaDe(estado, proceso) : null;
        if (espera === null || espera.clase === 'hijos') return [];
        const { escritura, lectura } = bocasDe(papel, Number(/\d+/u.exec(espera.tuberia)?.[0] ?? 1) - 1);
        const x = espera.clase === 'datos' ? lectura - 7 : escritura + 7;
        return [
          <path
            key={`espera-${String(proceso.pid)}`}
            className="prc-espera"
            d={`M${String(x)} ${String(alto.hijos + altoDeHoja(papel, proceso.pid))}V${String(alto.tubos)}`}
            {...relacion(idDe(proceso.pid), espera.tuberia)}
          />,
        ];
      })}
    </svg>
  );
}

/* — Todo junto ———————————————————————————————————————————————————————————————— */

const PRIMER_HIJO = PID_DE_BASH + 1;

/** Lo más estrecho que puede ser el papel, en `rem`. Si no cabe, se desliza. */
function anchoMinimo(papel: Papel): number {
  // Un descriptor, para que se acierte con el dedo; un nombre con su situación, y un archivo con el suyo.
  const [dedo, letrero, archivo] = [1.5, 6.5, 4.5];
  const [bash, hijo] = [anchoDeHoja(papel, PID_DE_BASH) / 100, anchoDeHoja(papel, PRIMER_HIJO) / 100];
  return Math.max((dedo * papel.numeros + 0.125) / bash, letrero / hijo, archivo * papel.archivos);
}

function Vista(props: Props) {
  const { estado, configuracion, paso, pieza } = props;
  const papel = elPapel(configuracion);
  const alto = alturasDe(papel);
  const medidas: Medidas = {
    '--este-paso': paso,
    '--minimo': `${anchoMinimo(papel).toFixed(2)}rem`,
    '--alto': `${String(alto.entero)}rem`,
    '--y-bash': `${String(alto.bash)}rem`,
    '--y-hijos': `${String(alto.hijos)}rem`,
    '--y-tubos': `${String(alto.tubos)}rem`,
    '--y-lenguetas': `${String(alto.lenguetas)}rem`,
    '--y-archivos': `${String(alto.archivos)}rem`,
    '--bash': enTanto(anchoDeHoja(papel, PID_DE_BASH)),
    '--hoja': enTanto(anchoDeHoja(papel, PRIMER_HIJO)),
    '--alto-de-hijo': `${String(altoDeHoja(papel, PRIMER_HIJO))}rem`,
    '--numeros': papel.numeros,
    '--archivo': enTanto(100 / Math.max(1, papel.archivos) - 2),
  };
  return (
    <div className="prc banco__desliza" style={medidas}>
      <div className="prc-papel">
        <Terminal estado={estado} pieza={pieza} />
        {papel.ordenes.map((palabras, orden) =>
          estado.procesos.some(({ pid }) => pid === PID_DE_BASH + 1 + orden) ? null : (
            <Hueco key={orden} {...props} orden={orden} palabras={palabras} papel={papel} />
          ),
        )}
        <Hilos {...props} papel={papel} />
        {estado.procesos.map((proceso) => (
          <Hoja key={proceso.pid} {...props} proceso={proceso} papel={papel} />
        ))}
        {estado.tuberias.map((tuberia) => (
          <Tubo key={tuberia.id} tuberia={tuberia} estado={estado} papel={papel} pieza={pieza} />
        ))}
        <Archivos estado={estado} papel={papel} pieza={pieza} />
      </div>
    </div>
  );
}

/* — Lo que se puede cambiar ——————————————————————————————————————————————————— */

const ORDEN_COMO_MUCHO = 48;

/** Avanzar ya se ofrece solo. Además, se puede matar a cualquiera que siga en marcha. */
const acciones = ({ procesos }: Estado): readonly Accion[] =>
  procesos
    .filter(({ pid, fin }) => pid !== PID_DE_BASH && fin === null)
    .map(({ pid }) => ({ tipo: 'mata', pid }));

export default registrarVista(mesaDelArbol, {
  Vista,
  viajes,
  acciones,
  ajustes: [
    {
      clase: 'texto',
      id: 'orden',
      rotulo: 'La línea',
      ayuda:
        'Entiende `|`, `<` y `>`, y sabe ejecutar `cat`, `echo`, `false`, `grep`, `head`, `ls`, `sort`, `true`, `uniq`, `wc` y `yes`.',
      renglones: 1,
      leer: ({ orden }) => orden,
      poner: (configuracion, escrita) => {
        const orden = escrita.trim();
        if (orden.length > ORDEN_COMO_MUCHO)
          return { error: `Caben ${String(ORDEN_COMO_MUCHO)} letras como mucho.` };
        const leida = leerOrden(orden);
        return leida.valida ? { ...configuracion, orden } : { error: leida.motivo };
      },
    },
    {
      clase: 'texto',
      id: 'archivos',
      rotulo: 'La carpeta',
      ayuda: `Un archivo por renglón, hasta ${String(ARCHIVOS_COMO_MUCHO)}: su nombre, dos puntos y sus líneas separadas por barras.`,
      renglones: 3,
      leer: ({ archivos }) => escribirCarpeta(archivos),
      poner: (configuracion, escrita) => {
        const archivos = leerCarpeta(escrita);
        return 'error' in archivos ? archivos : { ...configuracion, archivos };
      },
    },
    {
      clase: 'activar',
      id: 'olvida',
      rotulo: 'Bash se olvida de cerrar',
      ayuda: 'Se queda con su copia del extremo de escritura de cada tubería.',
      disponible: ({ orden }) => orden.includes('|'),
      leer: ({ olvidaCerrar }) => olvidaCerrar,
      poner: (configuracion, olvidaCerrar) => ({ ...configuracion, olvidaCerrar }),
    },
    {
      clase: 'numero',
      id: 'capacidad',
      rotulo: 'Lo que cabe en una tubería',
      minimo: 1,
      maximo: 6,
      escribir: lineas,
      disponible: ({ orden }) => orden.includes('|'),
      leer: ({ capacidad }) => capacidad,
      poner: (configuracion, capacidad) => ({ ...configuracion, capacidad }),
    },
  ],
});
