/**
 * El programa, impreso arriba. Debajo, el terreno de cada asignador en una tira a escala, y los recortes de papel en
 * los que lo ha partido, en el orden de sus direcciones y con lo que mide cada parte escrito.
 */
import { useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { trozosDe } from '#dominio/laboratorios/lab04/asignadores/asignadores.ts';
import type { EstadoDeAsignador } from '#dominio/laboratorios/lab04/asignadores/asignadores.ts';
import { mesaDeAsignadores } from '#dominio/laboratorios/lab04/asignadores/mesa.ts';
import { medidasDe, vivos } from '#dominio/laboratorios/lab04/asignadores/motor.ts';
import type { Puesto } from '#dominio/laboratorios/lab04/asignadores/motor.ts';
import { clavesDe, examinarPieza, idDeOrden } from '#dominio/laboratorios/lab04/asignadores/piezas.ts';
import type { Trozo } from '#dominio/laboratorios/lab04/asignadores/terreno.ts';
import { numero, tamano } from '#dominio/laboratorios/lab04/comun/textos.ts';
import { useEfectoDeDibujo } from '../../../laboratorio/Lienzos.tsx';
import { registrarVista } from '../../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../../laboratorio/vista.ts';
import {
  ALTO_DE_TIRA,
  cuentasDe,
  escribirOrden,
  fallosDe,
  finDe,
  largoDeLaTira,
  loQueMira,
  marchaDe,
  materiales,
  mayorHueco,
  noCupo,
  nombresEnLaTira,
  notaDeHueco,
  porLiberar,
  porPaginas,
  siguientesDe,
} from './geometria.ts';
import type { Material } from './geometria.ts';
import { viajesDe } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeAsignadores>;
type Medidas<Nombre extends `--${string}`> = CSSProperties & Readonly<Record<Nombre, number | string>>;

const enParte = (parte: number): string => `${Math.round(parte * 1e4) / 100}%`;

/** Las flechas mueven el papel que tiene el foco y no pasan de una pieza a otra. */
const conSusFlechas = (evento: KeyboardEvent<HTMLElement>): void => {
  if (evento.target === evento.currentTarget && /^(?:Arrow(?:Up|Down)|Home|End|Page)/u.test(evento.key))
    evento.stopPropagation();
};

/** Corre un papel lo justo para que se vea algo suyo. */
function asomar(papel: HTMLElement, algo: Element | null | undefined): void {
  if (!algo) return;
  const [marco, caja] = [papel.getBoundingClientRect(), algo.getBoundingClientRect()];
  if (caja.top < marco.top) papel.scrollTop -= marco.top - caja.top + 2;
  else if (caja.bottom > marco.bottom)
    papel.scrollTop += Math.min(caja.bottom - marco.bottom + 2, caja.top - marco.top);
}

// — El programa ——————————————————————————————————————————————————————————————————————

function Programa({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const hoja = useRef<HTMLDivElement>(null);
  const { ordenes, empezadas, puestos } = estado;
  useEfectoDeDibujo(() => {
    const suya = hoja.current;
    if (suya === null) return;
    suya.tabIndex = suya.scrollHeight > suya.clientHeight + 1 ? 0 : suya.tabIndex;
    if (empezadas === 0) suya.scrollTop = 0;
    // Con la orden de ahora a la vista, también la siguiente.
    asomar(suya, suya.querySelectorAll('.reparto__orden')[empezadas]);
    asomar(suya, suya.querySelectorAll('.reparto__orden')[empezadas - 1]);
  }, [empezadas, ordenes.length]);
  return (
    <div
      ref={hoja}
      className="reparto__programa banco__desliza"
      onKeyDown={conSusFlechas}
      {...pieza('programa')}
    >
      {ordenes.map((orden, lugar) => {
        const fallos = fallosDe(estado, orden);
        return (
          <span
            key={orden.numero}
            className="reparto__orden"
            data-marcha={marchaDe(estado, lugar)}
            data-fallo={fallos > 0 ? '' : undefined}
            {...pieza(idDeOrden(orden))}
          >
            <code>{escribirOrden(orden)};</code>
            {orden.tipo === 'pedir' && orden.objeto !== undefined && <em>{orden.objeto}</em>}
            {fallos > 0 && <b>{puestos.length === 1 ? 'no cupo' : `${fallos} sin sitio`}</b>}
          </span>
        );
      })}
    </div>
  );
}

// — La tira, a escala ————————————————————————————————————————————————————————————————

const MATERIALES: readonly Material[] = ['gestion', 'muerto', 'sobra', 'datos', 'cabecera', 'cortes'];

function Tira({
  puesto,
  largo,
  children,
}: {
  readonly puesto: Puesto;
  readonly largo: number;
  readonly children?: ReactNode;
}) {
  const { asignador } = puesto;
  const trozos = trozosDe(asignador);
  const trazos = materiales(trozos, largo);
  const mira = loQueMira(puesto);
  const fin = finDe(asignador);
  return (
    <span className="reparto__tira" data-sigue={fin > largo ? '' : undefined}>
      <svg viewBox={`0 0 ${largo} ${ALTO_DE_TIRA}`} preserveAspectRatio="none" aria-hidden="true">
        <rect className="reparto__papel" width={Math.min(fin, largo)} height={ALTO_DE_TIRA} />
        {MATERIALES.map((material) =>
          trazos[material] === '' ? null : (
            <path key={material} data-material={material} d={trazos[material]} />
          ),
        )}
        {mira !== null && (
          <>
            <rect
              className="reparto__mirado"
              x={mira.desde}
              width={Math.min(mira.bytes, largo - mira.desde)}
              height={ALTO_DE_TIRA}
            />
            <path
              className="reparto__necesita"
              d={`M${mira.desde} 4H${mira.desde + mira.necesita}V${ALTO_DE_TIRA - 4}H${mira.desde}Z`}
            />
          </>
        )}
      </svg>
      {children}
    </span>
  );
}

const lugarEnLaTira = (desde: number, ancho: number): Medidas<'--desde' | '--ancho'> => ({
  '--desde': enParte(desde),
  '--ancho': enParte(ancho),
});

/** Los cinco, uno debajo de otro y a la misma escala. */
function VariasTiras({ estado, configuracion, pieza }: Pick<Props, 'estado' | 'configuracion' | 'pieza'>) {
  const largo = largoDeLaTira(configuracion);
  const claves = clavesDe(estado);
  return (
    <div className="reparto__varios">
      <p className="reparto__cabecera" aria-hidden="true">
        <span>{`de 0 a ${numero(largo)} bytes`}</span>
        <span>ocupa</span>
        <span>de más</span>
        <span>fallos</span>
      </p>
      {estado.puestos.map((puesto, lugar) => {
        const clave = claves[lugar] ?? '';
        const { datos, dentro, perdidos } = medidasDe(puesto);
        return (
          <div key={clave} className="reparto__fila" {...pieza(clave)}>
            <strong>{NOMBRES[puesto.asignador.clase]}</strong>
            <Tira puesto={puesto} largo={largo} />
            <span data-valor>{numero(datos + dentro + perdidos)}</span>
            <b>{numero(dentro + perdidos)}</b>
            <span data-hay={puesto.sinAtender.length > 0 ? '' : undefined}>{puesto.sinAtender.length}</span>
          </div>
        );
      })}
    </div>
  );
}

const NOMBRES: Readonly<Record<EstadoDeAsignador['clase'], string>> = {
  arena: 'arena',
  pool: 'pool',
  slab: 'slab',
  buddy: 'parejas',
  lista: 'listas',
  glibc: 'glibc',
};

/** Las cuentas que no caben en media tira de un teléfono, con su número al lado. */
const LARGAS: ReadonlySet<string> = new Set(['huecos mirados', 'memoria física']);

/** Uno solo: su tira con los nombres dentro, la regla y adónde se va cada byte. */
function UnaTira({ estado, configuracion, pieza }: Pick<Props, 'estado' | 'configuracion' | 'pieza'>) {
  const [puesto] = estado.puestos;
  const [clave = ''] = clavesDe(estado);
  if (puesto === undefined) return null;
  const { asignador } = puesto;
  const largo = largoDeLaTira(configuracion);
  const [mayor, fin, rechazo] = [mayorHueco(puesto), finDe(asignador), noCupo(puesto)];
  const cima = asignador.clase === 'glibc' ? asignador.cima : null;
  return (
    <div className="reparto__una" {...pieza(clave)}>
      <p className="reparto__quien">
        <strong>{examinarPieza(estado, clave)?.nombre.replaceAll('`', '')}</strong>
        {rechazo !== null && (
          <em>{`no cabe: hacen falta ${numero(rechazo.necesita)} y el mayor hueco tiene ${numero(rechazo.mayor)}`}</em>
        )}
      </p>
      <Tira puesto={puesto} largo={largo}>
        {nombresEnLaTira(trozosDe(asignador), largo).map(({ id, desde, ancho, vivo }) => (
          <i key={id} data-vivo={vivo ? '' : undefined} style={lugarEnLaTira(desde, ancho)}>
            {id}
          </i>
        ))}
      </Tira>
      {asignador.clase === 'glibc' && (
        <svg
          className="reparto__fisica"
          viewBox={`0 0 ${largo} 4`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d={asignador.residentes
              .filter(({ desde }) => desde < largo)
              .map(({ desde, hasta }) => `M${desde} 0H${Math.min(hasta, largo)}V4H${desde}Z`)
              .join('')}
          />
        </svg>
      )}
      <p className="reparto__regla">
        <span>0</span>
        {cima === null && mayor !== null && mayor.desde < largo && (
          <i
            className="reparto__llave"
            style={lugarEnLaTira(
              mayor.desde / largo,
              (Math.min(largo, mayor.desde + mayor.bytes) - mayor.desde) / largo,
            )}
          />
        )}
        <span>{fin > largo ? `sigue hasta ${tamano(fin)}` : tamano(largo)}</span>
      </p>
      <p className="reparto__cuentas">
        {cuentasDe(puesto).map(({ que, cuanto, material }) => (
          <span key={que} data-larga={LARGAS.has(que) ? '' : undefined}>
            {material !== undefined && <i data-material={material} />}
            <em>{que}</em> <b>{cuanto}</b>
          </span>
        ))}
      </p>
    </div>
  );
}

// — Los recortes —————————————————————————————————————————————————————————————————————

const USO_DE_GESTION = {
  alineacion: 'alinea',
  sobra: 'sobra',
  'datos-del-slab': 'cuentas',
  color: 'color',
  borde: 'orilla',
  'cache-del-hilo': 'caché del hilo',
} as const;

/** El identificador de un trozo es el que le da el motor: se busca entre las partes de su asignador. */
const idDe = (clave: string, trozo: Trozo): string => {
  if (trozo.clase === 'bloque' || trozo.clase === 'muerto') return `${clave}/bloque/${trozo.id}`;
  if (trozo.clase === 'hueco')
    return trozo.guardado === 'cima' ? `${clave}/cima` : `${clave}/hueco/${trozo.desde}`;
  return trozo.uso === 'cache-del-hilo' ? `${clave}/cache-del-hilo` : `${clave}/gestion/${trozo.desde}`;
};

function Recorte({
  clave,
  trozo,
  puesto,
  siguientes,
  pieza,
}: Pick<Props, 'pieza'> & {
  readonly clave: string;
  readonly trozo: Trozo;
  readonly puesto: Puesto;
  readonly siguientes: ReadonlyMap<number, number>;
}) {
  const { clase, desde, bytes } = trozo;
  const id = idDe(clave, trozo);
  const mirado = loQueMira(puesto)?.desde === desde && clase === 'hueco';
  if (clase === 'bloque') {
    const sobra = bytes - trozo.cabecera - trozo.pedidos;
    return (
      <span className="reparto__recorte" data-clase="bloque" {...pieza(id)}>
        <small>{numero(desde)}</small>
        <strong>{trozo.id}</strong>
        {trozo.cabecera > 0 && (
          <span data-material="cabecera" {...pieza(`${id}/cabecera`)}>
            {numero(trozo.cabecera)}
          </span>
        )}
        <span data-material="datos" {...pieza(`${id}/datos`)}>
          {numero(trozo.pedidos)}
        </span>
        {sobra > 0 && (
          <span data-material="sobra" {...pieza(`${id}/sobra`)}>
            <b>{numero(sobra)}</b>
          </span>
        )}
      </span>
    );
  }
  const nota = clase === 'hueco' ? notaDeHueco(puesto.asignador, trozo, siguientes) : null;
  const dice = ((): string | null => {
    if (clase === 'muerto') return null;
    if (clase === 'gestion') return USO_DE_GESTION[trozo.uso];
    if (trozo.guardado === 'cima') return 'cima';
    return trozo.guardado === 'cache' ? 'en la caché' : 'libre';
  })();
  return (
    <span
      className="reparto__recorte"
      data-clase={clase}
      data-mirado={mirado ? '' : undefined}
      {...pieza(id)}
    >
      <small>{numero(desde)}</small>
      {clase === 'muerto' ? <s>{trozo.id}</s> : <em>{dice}</em>}
      <span>{bytes < 64 * 1024 ? numero(bytes) : tamano(bytes)}</span>
      {nota !== null && <small>{nota}</small>}
    </span>
  );
}

/** Lo que no está en el terreno: el puntero de la arena, las cachés del slab y las zonas que se piden con `mmap`. */
function Aparte({
  clave,
  asignador,
  estado,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly clave: string; readonly asignador: EstadoDeAsignador }) {
  const suelta = (id: string, dentro: ReactNode) => (
    <span key={id} className="reparto__recorte" data-clase="aparte" {...pieza(id)}>
      {dentro}
    </span>
  );
  switch (asignador.clase) {
    case 'arena':
      return suelta(
        `${clave}/puntero`,
        <>
          <em>puntero</em>
          <span>{`→ ${numero(asignador.avance)}`}</span>
        </>,
      );
    case 'slab':
      return (examinarPieza(estado, clave)?.partes ?? [])
        .filter((id) => id.startsWith(`${clave}/cache/`))
        .map((id, lugar) => {
          const cache = asignador.caches[lugar];
          if (cache === undefined) return null;
          const suyos = asignador.paginas.filter((slab) => slab?.cache === cache.nombre);
          const [enUso, total] = [
            suyos.reduce((suma, slab) => suma + (slab?.bloques.length ?? 0), 0),
            suyos.reduce((suma, slab) => suma + (slab?.cuantos ?? 0), 0),
          ];
          return suelta(
            id,
            <>
              <em>{`caché ${cache.nombre.replaceAll('`', '')}`}</em>
              <span>{`${numero(enUso)} de ${numero(total)}, en ${numero(suyos.length)}`}</span>
            </>,
          );
        });
    case 'glibc':
      return asignador.proyecciones.map(({ id, bytes }) =>
        suelta(
          `${clave}/bloque/${id}`,
          <>
            <em>aparte, con mmap</em>
            <strong>{id}</strong>
            <span>{tamano(bytes)}</span>
          </>,
        ),
      );
    case 'pool':
    case 'buddy':
    case 'lista':
      return null;
  }
}

/** Todos los recortes, en el orden de sus direcciones. */
function DeCerca({
  estado,
  pieza,
  elegido,
}: Pick<Props, 'estado' | 'pieza'> & { readonly elegido: string | null }) {
  const hoja = useRef<HTMLDivElement>(null);
  const claves = clavesDe(estado);
  const varios = claves.length > 1;
  useEfectoDeDibujo(() => {
    const suya = hoja.current;
    if (suya === null) return;
    suya.tabIndex = suya.scrollHeight > suya.clientHeight + 1 ? 0 : -1;
    if (varios) {
      const parte = elegido === null ? null : suya.querySelector<HTMLElement>(`[data-de="${elegido}"]`);
      if (parte !== null) suya.scrollTop = parte.offsetTop;
    } else
      asomar(
        suya,
        suya.querySelector('[data-mirado]') ?? [...suya.querySelectorAll('[data-cambiada]')].at(-1),
      );
  }, [estado, elegido, varios]);
  return (
    <div
      ref={hoja}
      className="reparto__cerca banco__desliza"
      role="group"
      aria-label="Los trozos, por orden de dirección"
      onKeyDown={conSusFlechas}
    >
      {estado.puestos.map((puesto, lugar) => {
        const clave = claves[lugar] ?? '';
        const { asignador } = puesto;
        const siguientes = siguientesDe(asignador);
        const recorte = (trozo: Trozo) => (
          <Recorte key={idDe(clave, trozo)} {...{ clave, trozo, puesto, siguientes, pieza }} />
        );
        return (
          <div key={clave} className="reparto__suyos" data-de={clave}>
            {varios && <strong className="reparto__rotulo">{NOMBRES[asignador.clase]}</strong>}
            <Aparte {...{ clave, asignador, estado, pieza }} />
            {asignador.clase === 'slab'
              ? porPaginas(asignador).map((trozos, cual) => {
                  const id = `${clave}/pagina/${cual}`;
                  return (
                    <span key={id} className="reparto__pagina">
                      <small {...pieza(id)}>{`página ${numero(cual)}`}</small>
                      {trozos.map(recorte)}
                    </span>
                  );
                })
              : porPaginas(asignador).flat().map(recorte)}
          </div>
        );
      })}
    </div>
  );
}

// — Lo que puede pedir el lector ———————————————————————————————————————————————————————

/** Tamaños de papel en blanco, por escena. Los dos últimos no salen en un teléfono. */
const EN_BLANCO: Readonly<Record<string, readonly number[]>> = {
  'rompelo-tu': [56, 120, 200, 24, 400],
  libre: [16, 100, 400, 60, 250],
};

function Mandos({
  estado,
  actuar,
  tamanos,
  elegido,
}: Pick<Props, 'estado' | 'actuar'> & {
  readonly tamanos: readonly number[];
  readonly elegido: string | null;
}) {
  // La nota de un bloque tapa estos botones. Al cerrarla ya no hay nada elegido, y se sigue queriendo liberar ese.
  const [ultimo, setUltimo] = useState<string | null>(null);
  if (elegido !== null && elegido !== ultimo) setUltimo(elegido);
  const suyo = porLiberar(estado, elegido ?? ultimo);
  return (
    <div className="reparto__mandos">
      {tamanos.map((bytes) => (
        <button
          key={bytes}
          type="button"
          className="reparto__blanco"
          style={{ order: bytes }}
          aria-label={`Pide ${numero(bytes)} bytes`}
          disabled={actuar === null}
          onClick={() => {
            actuar?.({ tipo: 'pedir', bytes });
          }}
        >
          <span>pide</span> <b>{numero(bytes)}</b>
        </button>
      ))}
      <button
        type="button"
        className="toque"
        disabled={actuar === null || suyo === null}
        onClick={() => {
          if (suyo !== null) actuar?.({ tipo: 'liberar', id: suyo });
        }}
      >
        {suyo === null ? 'libera' : `libera ${suyo}`}
      </button>
      <button
        type="button"
        className="toque"
        disabled={actuar === null || suyo === null}
        onClick={() => {
          actuar?.({ tipo: 'liberar-todo' });
        }}
      >
        vacía
      </button>
    </div>
  );
}

function Vista(props: Props) {
  const { estado, configuracion, escena, medio, pieza, actuar } = props;
  const claves = clavesDe(estado);
  const varios = claves.length > 1;
  const tamanos = medio === 'pantalla' ? EN_BLANCO[escena] : undefined;
  const elegida = (id: string): boolean => pieza(id)['data-elegida'] !== undefined;
  const bloqueElegido =
    tamanos === undefined
      ? null
      : (vivos(estado).find((id) =>
          claves.some((clave) =>
            ['', '/cabecera', '/datos', '/sobra'].some((parte) => elegida(`${clave}/bloque/${id}${parte}`)),
          ),
        ) ?? null);
  return (
    <div
      className="reparto"
      data-varios={varios ? '' : undefined}
      data-con-mandos={tamanos === undefined ? undefined : ''}
      data-en-papel={medio === 'papel' ? '' : undefined}
    >
      <Programa estado={estado} pieza={pieza} />
      {varios ? (
        <VariasTiras estado={estado} configuracion={configuracion} pieza={pieza} />
      ) : (
        <UnaTira estado={estado} configuracion={configuracion} pieza={pieza} />
      )}
      <DeCerca estado={estado} pieza={pieza} elegido={claves.find(elegida) ?? null} />
      {tamanos !== undefined && (
        <Mandos estado={estado} actuar={actuar} tamanos={tamanos} elegido={bloqueElegido} />
      )}
    </div>
  );
}

export default registrarVista(mesaDeAsignadores, { Vista, altoFijo: true, viajes: viajesDe });
