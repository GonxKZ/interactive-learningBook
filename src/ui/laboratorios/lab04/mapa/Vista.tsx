/**
 * Tres papeles, y lo mismo en los tres: el archivo de C, el ejecutable partido en secciones y el proceso, con las
 * direcciones altas arriba. De cada declaración sale un hilo hasta el sitio que le ha tocado.
 */
import { Fragment, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import {
  FUERA,
  LITERAL,
  bytesDe,
  cabeceraDe,
  escribirObjeto,
} from '#dominio/laboratorios/lab04/mapa/codigo.ts';
import type { Objeto } from '#dominio/laboratorios/lab04/mapa/codigo.ts';
import { SECCIONES, SEGMENTOS, SIN_BYTES } from '#dominio/laboratorios/lab04/mapa/colocar.ts';
import { mesaDeMapa } from '#dominio/laboratorios/lab04/mapa/mesa.ts';
import type { EstadoDeMapa, MarcoVivo } from '#dominio/laboratorios/lab04/mapa/motor.ts';
import { NOMBRE_DE_SECCION, enBytes } from '#dominio/laboratorios/lab04/mapa/narrar.ts';
import {
  examinarPieza,
  idDeCodigo,
  idDeMarco,
  idDeObjeto,
  idDeSeccion,
  idDeSegmento,
} from '#dominio/laboratorios/lab04/mapa/piezas.ts';
import { useEfectoDeDibujo } from '../../../laboratorio/Lienzos.tsx';
import { registrarVista } from '../../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../../laboratorio/vista.ts';
import {
  buscanSitio,
  caminoEntre,
  dondeEsta,
  hilosDe,
  loQueAsoma,
  loQueOcupa,
  objetosEn,
  porRenglones,
  tironesDe,
} from './geometria.ts';
import type { Caja, Extremo } from './geometria.ts';
import { viajesDe } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeMapa>;
type Medidas<Nombre extends `--${string}`> = CSSProperties & Readonly<Record<Nombre, number | string>>;

const LITERALES = 'literal/hola';

/** Las flechas mueven el papel que tiene el foco y no pasan de una pieza a otra. */
const conSusFlechas = (evento: KeyboardEvent<HTMLElement>): void => {
  if (evento.target === evento.currentTarget && /^(?:Arrow(?:Up|Down)|Home|End|Page)/u.test(evento.key))
    evento.stopPropagation();
};

/**
 * Uno de los tres papeles: su nombre y lo que lleva escrito, que se corre si no cabe. Todo mide un número entero de
 * renglones, y la ventana también, así que nada se queda cortado por la mitad.
 */
function Papel({
  cual,
  rotulo,
  medio,
  pieza,
  children,
}: Pick<Props, 'medio' | 'pieza'> & {
  readonly cual: 'codigo' | 'ejecutable' | 'proceso';
  readonly rotulo: string;
  readonly children: ReactNode;
}) {
  const seCorre =
    medio === 'papel'
      ? {}
      : { role: 'group', tabIndex: 0, 'aria-label': `Lo que hay en ${rotulo}`, onKeyDown: conSusFlechas };
  return (
    <div className="caida__papel" data-cual={cual} {...pieza(cual)}>
      <p className="caida__rotulo">{rotulo}</p>
      <div className="caida__escrito banco__desliza" {...seCorre}>
        {children}
      </div>
    </div>
  );
}

// — El archivo de C ————————————————————————————————————————————————————————————————

const PALABRAS = /\b(?:static|_Thread_local|const|int|char|short|long|double|void)\b/gu;
/** Las que deciden dónde cae. */
const DECIDEN = new Set(['static', '_Thread_local', 'const']);

/** Una línea de C, con las palabras que deciden el sitio en su tinta. */
function Codigo({ texto }: { readonly texto: string }) {
  const trozos = [];
  let leido = 0;
  for (const { 0: palabra, index } of texto.matchAll(PALABRAS)) {
    if (!DECIDEN.has(palabra)) continue;
    if (index > leido) trozos.push(texto.slice(leido, index));
    trozos.push(<b key={index}>{palabra}</b>);
    leido = index + palabra.length;
  }
  return (
    <>
      {trozos}
      {texto.slice(leido)}
    </>
  );
}

function Archivo({ actual, ...props }: Props & { readonly actual: string | null }) {
  const { estado, sucesos, medio, pieza } = props;
  const { archivo } = estado;
  const recientes = buscanSitio(sucesos, estado);
  const linea = (objeto: Objeto) => (
    <span
      key={objeto.nombre}
      className="caida__linea"
      data-puesta={dondeEsta(estado, objeto).length > 0 ? '' : undefined}
      data-reciente={recientes.includes(objeto.nombre) ? '' : undefined}
      data-actual={objeto.nombre === actual ? '' : undefined}
      {...pieza(idDeCodigo(objeto.nombre))}
    >
      <Codigo texto={`${escribirObjeto(objeto)};`} />
    </span>
  );
  return (
    <Papel cual="codigo" rotulo="el archivo de C" medio={medio} pieza={pieza}>
      {archivo.objetos.filter(({ donde }) => donde === FUERA).map(linea)}
      {archivo.funciones.map(({ nombre }) => {
        const suyos = archivo.objetos.filter(
          ({ donde, parametro }) => donde === nombre && parametro !== true,
        );
        const parametros = archivo.objetos.filter(
          ({ donde, parametro }) => donde === nombre && parametro === true,
        );
        return (
          <div
            key={nombre}
            className="caida__cuerpo"
            data-puesta={estado.colocados.includes(nombre) ? '' : undefined}
            data-reciente={recientes.includes(nombre) ? '' : undefined}
            {...pieza(idDeCodigo(nombre))}
          >
            <span className="caida__firma">
              {parametros.length === 0 ? (
                `${cabeceraDe(archivo, nombre)} {`
              ) : (
                <>
                  {`${cabeceraDe(archivo, nombre).split('(')[0] ?? ''}(`}
                  {parametros.map((objeto, lugar) => (
                    <Fragment key={objeto.nombre}>
                      <span
                        className="caida__parametro"
                        data-reciente={recientes.includes(objeto.nombre) ? '' : undefined}
                        {...pieza(idDeCodigo(objeto.nombre))}
                      >
                        {escribirObjeto(objeto)}
                      </span>
                      {lugar < parametros.length - 1 && ', '}
                    </Fragment>
                  ))}
                  {') {'}
                </>
              )}
            </span>
            {suyos.map(linea)}
            <span className="caida__cierre">{'}'}</span>
          </div>
        );
      })}
    </Papel>
  );
}

// — El ejecutable ———————————————————————————————————————————————————————————————————

function Ejecutable({ estado, sucesos, medio, pieza }: Props) {
  const { archivo, colocados } = estado;
  const { disco, memoria } = loQueOcupa(estado);
  const recientes = buscanSitio(sucesos, estado);
  const barraDe = (bytes: number): Medidas<'--parte'> => ({
    '--parte': `${memoria === 0 ? 0 : (bytes / memoria) * 100}%`,
  });
  return (
    <Papel cual="ejecutable" rotulo="el ejecutable" medio={medio} pieza={pieza}>
      {[
        { donde: 'en disco', bytes: disco },
        { donde: 'en memoria', bytes: memoria },
      ].map(({ donde, bytes }) => (
        <p key={donde} className="caida__ocupa">
          <span>{donde}</span>
          <b>{enBytes(bytes)}</b>
          <i style={barraDe(bytes)} data-nada={bytes === 0 ? '' : undefined} />
        </p>
      ))}
      {SECCIONES.map((seccion) => (
        <div
          key={seccion}
          className="caida__seccion"
          data-sin-bytes={SIN_BYTES.has(seccion) ? '' : undefined}
          {...pieza(idDeSeccion(seccion))}
        >
          <strong>{NOMBRE_DE_SECCION[seccion]}</strong>
          {seccion === 'text' &&
            archivo.funciones
              .filter(({ nombre }) => colocados.includes(nombre))
              .map(({ nombre }) => (
                <span key={nombre} className="caida__objeto" {...pieza(idDeObjeto(nombre))}>
                  {`${nombre}()`}
                </span>
              ))}
          {objetosEn(estado, seccion).map((objeto) => (
            <span
              key={objeto.nombre}
              className="caida__objeto"
              data-vale={objeto.valor === 'otro' ? '' : undefined}
              data-reciente={recientes.includes(objeto.nombre) ? '' : undefined}
              {...pieza(idDeObjeto(objeto.nombre))}
            >
              {objeto.nombre}
              <small data-valor>{enBytes(bytesDe(objeto))}</small>
            </span>
          ))}
          {seccion === 'rodata' && examinarPieza(estado, LITERALES) !== null && (
            <span className="caida__objeto" data-vale="" {...pieza(LITERALES)}>
              {`"${LITERAL}"`}
            </span>
          )}
        </div>
      ))}
    </Papel>
  );
}

// — El proceso ——————————————————————————————————————————————————————————————————————

function Marco({ marco, estado, sucesos, pieza }: Props & { readonly marco: MarcoVivo }) {
  const { numero, funcion, objetos, reserva } = marco;
  const id = idDeMarco(numero);
  const quienLlama = estado.marcos[estado.marcos.indexOf(marco) - 1];
  const recientes = buscanSitio(sucesos, estado);
  return (
    <div className="caida__marco" {...pieza(id)}>
      <p>
        <strong>{funcion}</strong>
        <small data-valor>{examinarPieza(estado, id)?.valor}</small>
      </p>
      <span className="caida__vuelta">
        <span {...pieza(`${id}/retorno`)}>{`vuelve a ${quienLlama?.funcion ?? 'libc'}`}</span>
        <span {...pieza(`${id}/rbp`)}>{`%rbp de ${quienLlama?.funcion ?? 'antes'}`}</span>
      </span>
      {objetos
        .toSorted((uno, otro) => otro.desde - uno.desde)
        .map(({ nombre, desde, bytes }) => {
          const declarado = estado.archivo.objetos.find((uno) => uno.nombre === nombre);
          const conValor = declarado?.parametro === true || declarado?.valor === 'otro';
          return (
            <span
              key={nombre}
              className="caida__local"
              data-vale={conValor ? '' : undefined}
              data-reciente={recientes.includes(nombre) ? '' : undefined}
              {...pieza(`${id}/${idDeObjeto(nombre).slice('objeto/'.length)}`)}
            >
              <span data-valor>{`${desde}(%rbp)`}</span>
              <strong>{nombre}</strong>
              <small>{enBytes(bytes)}</small>
            </span>
          );
        })}
      <p className="caida__reserva">{`${enBytes(reserva)} por debajo de %rbp`}</p>
    </div>
  );
}

function UnHilo({ id, estado, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly id: string }) {
  const partes = examinarPieza(estado, id)?.partes ?? [];
  const nombre = id.slice('hilo/'.length);
  return (
    <div className="caida__hilo" {...pieza(id)}>
      <strong>{`hilo ${nombre}`}</strong>
      {partes.map((parte) => {
        const suya = parte.slice(id.length + 1);
        const objeto = estado.archivo.objetos.find((uno) => idDeObjeto(uno.nombre) === `objeto/${suya}`);
        return (
          <span
            key={parte}
            className="caida__objeto"
            data-vale={objeto?.valor === 'otro' ? '' : undefined}
            {...pieza(parte)}
          >
            {objeto === undefined ? 'su pila' : objeto.nombre}
          </span>
        );
      })}
    </div>
  );
}

/** El papel rasgado: entre una zona y otra faltan direcciones que no llevan a nada. */
const Rasgon = () => <i className="caida__rasgon" aria-hidden="true" />;

function Proceso(props: Props) {
  const { estado, medio, pieza } = props;
  const { marcos, bloques, proyectados } = estado;
  const deHilos = (examinarPieza(estado, 'proceso')?.partes ?? []).filter((id) => id.startsWith('hilo/'));
  return (
    <Papel cual="proceso" rotulo="el proceso" medio={medio} pieza={pieza}>
      <div className="caida__zona" data-cual="pila" {...pieza('pila')}>
        <strong>pila</strong>
        {marcos.length === 0 && <em>sin marcos</em>}
        {marcos.map((marco) => (
          <Marco key={marco.numero} {...props} marco={marco} />
        ))}
      </div>
      <Rasgon />
      {deHilos.length > 0 && (
        <>
          {deHilos.toReversed().map((id) => (
            <UnHilo key={id} id={id} estado={estado} pieza={pieza} />
          ))}
          <Rasgon />
        </>
      )}
      <div className="caida__zona" data-cual="monton" {...pieza('monton')}>
        <strong>montón</strong>
        {bloques.length === 0 && <em>vacío</em>}
        {bloques.map(({ numero, puntero, marco, bytes }) => {
          const suelto = !marcos.some((uno) => uno.numero === marco);
          return (
            <span
              key={numero}
              className="caida__objeto"
              data-suelto={suelto ? '' : undefined}
              {...pieza(`bloque/${numero}`)}
            >
              <span data-valor>{enBytes(bytes)}</span>
              <small>{suelto ? 'de nadie' : `de ${puntero}`}</small>
            </span>
          );
        })}
      </div>
      {SEGMENTOS.filter(({ id }) => proyectados.includes(id))
        .toReversed()
        .map(({ id, permisos, secciones }) => (
          <div key={id} className="caida__zona" data-cual="segmento" {...pieza(idDeSegmento(id))}>
            <strong>{NOMBRE_DEL_SEGMENTO[id]}</strong>
            <b data-valor>{permisos}</b>
            {secciones
              .filter((seccion) => (examinarPieza(estado, idDeSeccion(seccion))?.partes.length ?? 0) > 0)
              .map((seccion) => (
                <em key={seccion} data-sin-bytes={SIN_BYTES.has(seccion) ? '' : undefined}>
                  {NOMBRE_DE_SECCION[seccion]}
                </em>
              ))}
          </div>
        ))}
    </Papel>
  );
}

const NOMBRE_DEL_SEGMENTO = {
  cabeceras: 'cabeceras',
  codigo: 'código',
  constantes: 'constantes',
  datos: 'datos',
} as const;

// — Los hilos ———————————————————————————————————————————————————————————————————————

/** Los hilos, por encima de los tres papeles. Los que salen o acaban en lo que no se ve no se dibujan. */
function Hilos({ estado, sucesos, relacion, elegida }: Props & { readonly elegida: Objeto | undefined }) {
  const lienzo = useRef<SVGSVGElement>(null);
  const recientes = [...new Set([...buscanSitio(sucesos, estado), ...(elegida ? [elegida.nombre] : [])])];
  const hilos = hilosDe(estado, recientes);
  useEfectoDeDibujo(() => {
    const suyo = lienzo.current;
    const lamina = suyo?.parentElement;
    if (!suyo || !lamina) return;
    const cajaDe = (elemento: Element): Caja => {
      const origen = lamina.getBoundingClientRect();
      const { x, y, width: ancho, height: alto } = elemento.getBoundingClientRect();
      return { x: x - origen.x, y: y - origen.y, ancho, alto };
    };
    /** Dónde empieza o acaba un hilo: en el código, el renglón entero; en el ejecutable, su sección. */
    const extremo = (id: string, llega: boolean): Extremo | null => {
      const pieza = lamina.querySelector(`[data-pieza="${CSS.escape(id)}"]`);
      const [escrito, papel] = [pieza?.closest('.caida__escrito'), pieza?.closest('.caida__papel')];
      if (!pieza || !escrito || !papel) return null;
      const entero = pieza.closest(llega ? '.caida__seccion' : '.caida__linea, .caida__firma') ?? pieza;
      const [suya, toda] = [cajaDe(pieza), cajaDe(entero)];
      const caja = loQueAsoma({ ...suya, x: toda.x, ancho: toda.ancho }, cajaDe(escrito));
      return caja === null ? null : { caja, papel: cajaDe(papel) };
    };
    const tender = (): void => {
      const enMedio = lamina.querySelector('.caida__papel[data-cual="ejecutable"]');
      for (const [carril, trazo] of [...suyo.querySelectorAll('[data-relacion]')].entries()) {
        const [id = '', otro = ''] = [trazo.getAttribute('data-desde'), trazo.getAttribute('data-hacia')].map(
          (uno) => uno ?? '',
        );
        const [desde, hasta] = [extremo(id, false), extremo(otro, true)];
        const pasaPorDetras = id.startsWith('codigo/') && otro.startsWith('marco/') && enMedio !== null;
        trazo.setAttribute(
          'd',
          desde === null || hasta === null
            ? ''
            : caminoEntre(desde, hasta, { tapa: pasaPorDetras ? cajaDe(enMedio) : null, carril: carril % 3 }),
        );
      }
    };
    /** Lo que acaba de cambiar tiene que verse en su papel, y se corre por renglones enteros. */
    const asomar = (): void => {
      for (const escrito of lamina.querySelectorAll<HTMLElement>('.caida__escrito')) {
        const cambiada = [
          ...escrito.querySelectorAll<HTMLElement>('[data-cambiada], [data-reciente]'),
        ].findLast((una) => una.querySelector('[data-pieza]') === null);
        if (cambiada === undefined) continue;
        const [suya, ventana] = [cajaDe(cambiada), cajaDe(escrito)];
        const arriba = suya.y - ventana.y + escrito.scrollTop;
        const renglon = Number.parseFloat(getComputedStyle(escrito).lineHeight);
        escrito.scrollTop = porRenglones(
          escrito.scrollTop,
          { arriba, abajo: arriba + suya.alto },
          { alto: ventana.alto, renglon },
        );
      }
    };
    asomar();
    tender();
    const vigia = new ResizeObserver(tender);
    vigia.observe(lamina);
    lamina.addEventListener('scroll', tender, { capture: true, passive: true });
    return () => {
      vigia.disconnect();
      lamina.removeEventListener('scroll', tender, { capture: true });
    };
  }, [estado, elegida?.nombre]);
  return (
    <svg ref={lienzo} className="caida__hilos" aria-hidden="true">
      {hilos.map(({ desde, hacia }) => (
        <path key={`${desde} ${hacia}`} {...relacion(desde, hacia)} />
      ))}
    </svg>
  );
}

// — Lo que se le puede cambiar ——————————————————————————————————————————————————————————

function Mandos({
  objeto,
  estado: { archivo },
  actuar,
  alPasar,
}: Pick<Props, 'estado' | 'actuar'> & {
  readonly objeto: Objeto;
  readonly alPasar: (nombre: string) => void;
}) {
  const { objetos } = archivo;
  const siguiente =
    objetos[(objetos.findIndex(({ nombre }) => nombre === objeto.nombre) + 1) % objetos.length];
  return (
    <div className="caida__mandos">
      <button
        type="button"
        className="caida__declaracion"
        aria-label={`${escribirObjeto(objeto)}. Pasar a la siguiente declaración`}
        onClick={() => {
          if (siguiente !== undefined) alPasar(siguiente.nombre);
        }}
      >
        <Codigo texto={`${escribirObjeto(objeto)};`} />
      </button>
      {tironesDe(objeto, archivo).map(({ que, dice, puesto, cambio }) => (
        <button
          key={que}
          type="button"
          className="caida__tiron"
          aria-pressed={que === 'valor' || que === 'donde' ? undefined : puesto}
          data-puesto={puesto ? '' : undefined}
          disabled={actuar === null}
          onClick={() => {
            alPasar(objeto.nombre);
            actuar?.({ tipo: 'cambiar', nombre: objeto.nombre, cambio });
          }}
        >
          {dice}
        </button>
      ))}
    </div>
  );
}

/** Qué dos papeles se están usando: en un teléfono, el otro se queda plegado. */
const faseDe = ({ proyectados, marcos, hilos }: EstadoDeMapa): 'coloca' | 'proyecta' | 'ejecuta' => {
  if (marcos.length > 0 || hilos.length > 0) return 'ejecuta';
  return proyectados.length > 0 ? 'proyecta' : 'coloca';
};

function Vista(props: Props) {
  const { estado, escena, medio, pieza } = props;
  const { objetos } = estado.archivo;
  const [mirado, mirar] = useState(objetos[0]?.nombre ?? '');
  const elegida = objetos.find((objeto) =>
    [idDeCodigo(objeto.nombre), ...dondeEsta(estado, objeto)].some(
      (id) => pieza(id)['data-elegida'] !== undefined,
    ),
  );
  if (elegida !== undefined && elegida.nombre !== mirado) mirar(elegida.nombre);
  const conMandos = escena === 'libre' && medio === 'pantalla';
  const actual = conMandos
    ? (elegida ?? objetos.find(({ nombre }) => nombre === mirado) ?? objetos[0])
    : undefined;
  return (
    <div
      className="caida"
      data-en-papel={medio === 'papel' ? '' : undefined}
      data-fase={faseDe(estado)}
      data-con-mandos={conMandos ? '' : undefined}
    >
      <Archivo {...props} actual={actual?.nombre ?? null} />
      <Ejecutable {...props} />
      <Proceso {...props} />
      {medio === 'pantalla' && <Hilos {...props} elegida={elegida} />}
      {actual !== undefined && (
        <Mandos objeto={actual} estado={estado} actuar={props.actuar} alPasar={mirar} />
      )}
    </div>
  );
}

export default registrarVista(mesaDeMapa, { Vista, altoFijo: true, viajes: viajesDe });
