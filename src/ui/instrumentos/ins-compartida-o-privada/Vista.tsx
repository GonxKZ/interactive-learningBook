/**
 * La máquina, de arriba abajo: los dos procesos, la caché que comparten y el disco. De cada entrada de las tablas sale
 * un hilo, y se ve si acaba en la caché, que es de todos, o en una copia que es solo del proceso.
 */
import type { CSSProperties } from 'react';
import { loQueVe, QUIENES } from '#dominio/instrumentos/ins-compartida-o-privada/archivo.ts';
import type {
  Entrada,
  Estado,
  Proceso,
  Quien,
} from '#dominio/instrumentos/ins-compartida-o-privada/archivo.ts';
import { mesaDelArchivo } from '#dominio/instrumentos/ins-compartida-o-privada/instrumento.ts';
import type { Suceso } from '#dominio/instrumentos/ins-compartida-o-privada/instrumento.ts';
import { llamadaDeGuardar, NOMBRES } from '#dominio/instrumentos/ins-compartida-o-privada/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { hiloDe } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDelArchivo>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

// — Los procesos —————————————————————————————————————————————————————————————————————————————————

const COMO_LLEGA = {
  read: 'read y write',
  compartida: 'compartida',
  privada: 'privada',
} as const;

/** Lo que tiene a medias, dicho en tres palabras. */
function queHace({ enCurso, procesos }: Estado, quien: Quien): string {
  if (enCurso?.paso.quien !== quien) return '';
  const { paso } = enCurso;
  switch (paso.tipo) {
    case 'leer':
      return `lee la ${paso.pagina}`;
    case 'escribir':
      return `escribe ${paso.valor} en la ${paso.pagina}`;
    case 'guardar':
      return llamadaDeGuardar(procesos[quien].acceso).replaceAll('`', '');
  }
}

/** Una puerta con ojo para leer, y con lápiz si también se puede escribir. */
const OJO = 'M1 6C3.5 2.5 8.5 2.5 11 6 8.5 9.5 3.5 9.5 1 6ZM6 4.6A1.4 1.4 0 1 0 6 7.4 1.4 1.4 0 1 0 6 4.6Z';
const LAPIZ = 'M2 10L2.6 7.4 8.6 1.4 10.6 3.4 4.6 9.4ZM7.4 2.6L9.4 4.6';

const Permiso = ({ entrada }: { readonly entrada: Entrada }) => (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d={entrada.lleva === 'copia' || entrada.escribe ? LAPIZ : OJO} />
  </svg>
);

function Tabla({ quien, proceso, pieza, relacion }: PropsDeProceso) {
  return (
    <>
      <div className="archivo__copias">
        {proceso.tabla.map((entrada, numero) =>
          entrada?.lleva === 'copia' ? (
            <span
              key={numero}
              className="archivo__marco"
              data-de-uno
              {...pieza(`proceso-${quien}/copia-${numero}`)}
            >
              <b data-valor>{entrada.valor}</b>
            </span>
          ) : (
            <span key={numero} />
          ),
        )}
      </div>
      <div className="archivo__subidas">
        {proceso.tabla.map((entrada, numero) => (
          <svg key={numero} viewBox="0 0 10 10" aria-hidden="true">
            {entrada?.lleva === 'copia' && (
              <path
                d="M5 10V1M2 4L5 1 8 4"
                {...relacion(`proceso-${quien}/entrada-${numero}`, `proceso-${quien}/copia-${numero}`)}
              />
            )}
          </svg>
        ))}
      </div>
      <div className="archivo__tabla">
        {proceso.tabla.map((entrada, numero) => (
          <span
            key={numero}
            className="archivo__entrada"
            data-vacia={entrada === null ? '' : undefined}
            {...pieza(`proceso-${quien}/entrada-${numero}`)}
          >
            {numero}
            {entrada !== null && <Permiso entrada={entrada} />}
          </span>
        ))}
      </div>
    </>
  );
}

function Bufer({ quien, proceso, pieza }: PropsDeProceso) {
  return (
    <div className="archivo__bufer" {...pieza(`proceso-${quien}/bufer`)}>
      {proceso.bufer.map((valor, numero) => (
        <span key={numero} className="archivo__marco" data-de-uno={valor === null ? undefined : ''}>
          {valor === null ? <i>{numero}</i> : <b>{valor}</b>}
        </span>
      ))}
    </div>
  );
}

interface PropsDeProceso extends Pick<Props, 'pieza' | 'relacion'> {
  readonly quien: Quien;
  readonly proceso: Proceso;
}

function UnProceso({
  estado,
  quien,
  pieza,
  relacion,
}: Pick<Props, 'estado' | 'pieza' | 'relacion'> & { readonly quien: Quien }) {
  const proceso = estado.procesos[quien];
  const { acceso, vivo } = proceso;
  const suyo = { quien, proceso, pieza, relacion };
  return (
    <div className="archivo__proceso" data-muerto={vivo ? undefined : ''} {...pieza(`proceso-${quien}`)}>
      <span className="archivo__quien">
        <b>{NOMBRES[quien]}</b> <i>{COMO_LLEGA[acceso]}</i>
      </span>
      <span className="archivo__hace">
        {vivo ? queHace(estado, quien) : estado.luz ? 'ha terminado' : 'se ha apagado'}
      </span>
      {vivo && (acceso === 'read' ? <Bufer {...suyo} /> : <Tabla {...suyo} />)}
    </div>
  );
}

// — La caché y el disco ——————————————————————————————————————————————————————————————————————————

function Hilos({ estado, anterior, relacion }: Pick<Props, 'estado' | 'anterior' | 'relacion'>) {
  return (
    <svg className="archivo__hilos" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
      {QUIENES.flatMap((quien) =>
        estado.procesos[quien].tabla.map((entrada, numero) => {
          if (entrada?.lleva !== 'cache') return null;
          const recien = anterior !== null && anterior.procesos[quien].tabla[numero]?.lleva !== 'cache';
          return (
            <path
              key={`${quien}${numero}`}
              className={recien ? 'archivo__ahora' : undefined}
              data-de={quien}
              d={hiloDe(quien, numero)}
              {...relacion(`proceso-${quien}/entrada-${numero}`, `cache/pagina-${numero}`)}
            />
          );
        }),
      )}
    </svg>
  );
}

function Cache({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <div className="archivo__fila archivo__cache" {...pieza('cache')}>
      <span className="archivo__rotulo">Caché de páginas</span>
      {estado.cache.map((pagina, numero) =>
        pagina === null ? (
          <span key={numero} className="archivo__marco" data-sin-nada>
            <i>{numero}</i>
          </span>
        ) : (
          <span
            key={numero}
            className="archivo__marco"
            data-sucia={pagina.sucia ? '' : undefined}
            {...pieza(`cache/pagina-${numero}`)}
          >
            <i>{numero}</i>
            <b data-valor>{pagina.valor}</b>
            <span>{pagina.sucia && 'sucia'}</span>
          </span>
        ),
      )}
    </div>
  );
}

/** Mientras la página está limpia, la caché y el disco dicen lo mismo. */
function Copias({ estado, relacion }: Pick<Props, 'estado' | 'relacion'>) {
  return (
    <div className="archivo__iguales">
      {estado.cache.map((pagina, numero) => (
        <svg key={numero} viewBox="0 0 10 14" aria-hidden="true">
          {pagina !== null && !pagina.sucia && (
            <path d="M3.5 0V14M6.5 0V14" {...relacion(`cache/pagina-${numero}`, `disco/pagina-${numero}`)} />
          )}
        </svg>
      ))}
    </div>
  );
}

function Disco({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <div className="archivo__fila archivo__disco" {...pieza('disco')}>
      <span className="archivo__rotulo">Disco</span>
      {estado.disco.map((valor, numero) => (
        <span key={numero} className="archivo__marco" {...pieza(`disco/pagina-${numero}`)}>
          <i>{numero}</i>
          <b data-valor>{valor}</b>
          <span />
        </span>
      ))}
    </div>
  );
}

function Abajo({ estado, actuar, pieza }: Pick<Props, 'estado' | 'actuar' | 'pieza'>) {
  const { cuentas, luz, enCurso } = estado;
  const enchufe = (
    <svg viewBox="0 0 40 24" aria-hidden="true">
      <path d="M1 6H12V18H1ZM12 9H16M12 15H16" />
      <path className="archivo__clavija" d="M22 6H26V18H22ZM22 9H18M22 15H18M26 12H39" />
    </svg>
  );
  const sePuede = actuar !== null && luz && enCurso === null;
  return (
    <div className="archivo__abajo">
      <div className="archivo__cuentas" {...pieza('cuentas')}>
        <span>
          del disco <b>{cuentas.lecturas}</b>
        </span>
        <span>
          al disco <b>{cuentas.escrituras}</b>
        </span>
        <span>
          fallos <b>{cuentas.fallos}</b>
        </span>
      </div>
      {sePuede ? (
        <button
          type="button"
          className="archivo__enchufe"
          aria-label="Quitar la luz"
          data-con-luz
          onClick={() => {
            actuar({ tipo: 'apagon' });
          }}
        >
          {enchufe}
        </button>
      ) : (
        <span className="archivo__enchufe" data-con-luz={luz ? '' : undefined}>
          {enchufe}
        </span>
      )}
    </div>
  );
}

function Vista(props: Props) {
  const { estado, paso } = props;
  const medidas: Medidas = { '--este': paso };
  return (
    <div className="archivo banco__desliza" data-sin-luz={estado.luz ? undefined : ''} style={medidas}>
      <div className="archivo__lamina">
        <div className="archivo__procesos">
          {QUIENES.map((quien) => (
            <UnProceso key={quien} quien={quien} {...props} />
          ))}
        </div>
        <Hilos {...props} />
        <Cache {...props} />
        <Copias {...props} />
        <Disco {...props} />
        <Abajo {...props} />
      </div>
    </div>
  );
}

// — Lo que viaja —————————————————————————————————————————————————————————————————————————————————

function viajeDe({ que }: Suceso, estado: Estado): Viaje | null {
  switch (que.tipo) {
    case 'trae':
      return {
        desde: `disco/pagina-${que.pagina}`,
        hacia: `cache/pagina-${que.pagina}`,
        que: estado.disco[que.pagina] ?? '',
      };
    case 'copia-la-pagina':
      return {
        desde: `cache/pagina-${que.pagina}`,
        hacia: `proceso-${que.quien}/copia-${que.pagina}`,
        que: loQueVe(estado, que.quien, que.pagina) ?? '',
      };
    case 'copia-al-programa':
      return {
        desde: `cache/pagina-${que.pagina}`,
        hacia: `proceso-${que.quien}/bufer`,
        que: que.valor,
      };
    case 'write':
      return { desde: `proceso-${que.quien}`, hacia: `cache/pagina-${que.pagina}`, que: que.valor };
    case 'lee':
    case 'escribe': {
      const suya = estado.procesos[que.quien].tabla[que.pagina]?.lleva === 'copia';
      const entrada = `proceso-${que.quien}/entrada-${que.pagina}`;
      const pagina = suya ? `proceso-${que.quien}/copia-${que.pagina}` : `cache/pagina-${que.pagina}`;
      return que.tipo === 'lee'
        ? { desde: pagina, hacia: entrada, que: que.valor }
        : { desde: entrada, hacia: pagina, que: que.valor };
    }
    case 'guarda':
      return {
        desde: `cache/pagina-${que.pagina}`,
        hacia: `disco/pagina-${que.pagina}`,
        que: estado.disco[que.pagina] ?? '',
      };
    case 'falla':
    case 'proyecta':
    case 'da-permiso':
    case 'termina':
    case 'apagon':
    case 'privada-no-guarda':
    case 'ya-terminado':
    case 'nada-que-guardar':
    case 'fuera-del-archivo':
    case 'valor-raro':
    case 'sin-luz':
    case 'ocupado':
    case 'nada-por-hacer':
      return null;
  }
}

export default registrarVista(mesaDelArchivo, {
  Vista,
  viajes: ({ sucesos, estado }) => sucesos.flatMap((suceso) => viajeDe(suceso, estado) ?? []),
});
