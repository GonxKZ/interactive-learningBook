import { useEffect, useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { duracion } from '#dominio/laboratorios/lab03/comun/numeros.ts';
import { esReloj, tieneCopia } from '#dominio/laboratorios/lab03/reemplazo/atender.ts';
import { mesaDeReemplazo } from '#dominio/laboratorios/lab03/reemplazo/mesa.ts';
import { bitsQueCuentan, loQueFalta } from '#dominio/laboratorios/lab03/reemplazo/piezas.ts';
import {
  idDeConjunto,
  idDeCopia,
  idDeMarco,
  idDeModificada,
  idDeProceso,
  idDeUso,
} from '#dominio/laboratorios/lab03/reemplazo/textos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import {
  ahoraEn,
  columnasDe,
  filasDe,
  gruposDe,
  laRegla,
  medidasDe,
  nombreCorto,
  tirasDe,
  velosDe,
} from './geometria.ts';
import type { Columna, Fila, Grupo, Medida, Tira } from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

type Props = PropsDeVista<typeof mesaDeReemplazo>;
type ConVariables = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);
const conVariables = (variables: Readonly<Record<`--${string}`, number | string>>): ConVariables => variables;
const { motor } = mesaDeReemplazo;

/** Al construir el sitio no hay nada que medir. */
const useAlDibujar = typeof document === 'undefined' ? useEffect : useLayoutEffect;

// ── Arriba: la regla y las cuentas ──

function Politica({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { nombre, regla } = laRegla(estado);
  return (
    <span className="reem-politica" {...pieza('politica')}>
      <span>
        <b>{nombre}</b>: {regla}
      </span>
    </span>
  );
}

/** Los fallos y un taco por cada espera al disco. Lo que se tarda en llegar a la memoria no se ve a esa escala. */
function Cuentas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { configuracion, cuentas, instante } = estado;
  const { fallos, lecturasDeDisco, escriturasEnDisco, escriturasPerdidas, ns } = cuentas;
  return (
    <span className="reem-cuentas" {...pieza('cuentas')}>
      <b data-valor>{`${fallos} ${fallos === 1 ? 'fallo' : 'fallos'} de ${instante}`}</b>
      <span className="reem-esperas" aria-hidden="true">
        {Array.from({ length: lecturasDeDisco }, (_, cual) => (
          <i key={`lee-${cual}`} />
        ))}
        {Array.from({ length: escriturasEnDisco }, (_, cual) => (
          <i key={`escribe-${cual}`} data-escribe="" />
        ))}
      </span>
      <span>{duracion(ns)}</span>
      {!configuracion.escribirSucias && (
        <span className="reem-perdidas">{`${escriturasPerdidas} ${escriturasPerdidas === 1 ? 'escritura perdida' : 'escrituras perdidas'}`}</span>
      )}
    </span>
  );
}

// ── Los procesos ──

function Proceso({ estado, proceso, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly proceso: string }) {
  const suyo = estado.procesos.find(({ nombre }) => nombre === proceso);
  const solo = estado.procesos.length === 1;
  return (
    <span
      className="reem-proceso"
      data-suspendido={si(suyo?.suspendido === true)}
      {...pieza(idDeProceso(proceso))}
    >
      {solo ? `Proceso ${proceso}` : proceso}
    </span>
  );
}

/** Las páginas que ha usado en sus últimas peticiones. Con varios procesos no caben todas, y se dice cuántas son. */
function Conjunto({
  estado,
  proceso,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly proceso: string }) {
  const id = idDeConjunto(proceso);
  if (motor.examinar(estado, id) === null) return null;
  const recientes = estado.procesos.find(({ nombre }) => nombre === proceso)?.recientes ?? [];
  const paginas = [...new Set(recientes.slice(-estado.ventana))].toSorted((una, otra) => una - otra);
  const solo = estado.procesos.length === 1;
  return (
    <span className="reem-conjunto" data-paginas={paginas.join()} {...pieza(id)}>
      {solo ? (
        `en uso: ${paginas.length === 0 ? 'ninguna' : paginas.join(', ')}`
      ) : (
        <span>
          <span className="reem-usa">usa </span>
          {paginas.length}
        </span>
      )}
    </span>
  );
}

// ── El disco ──

/** Cómo está la copia que guarda el disco y cuántas escrituras le faltan. */
function laCopia(
  estado: Props['estado'],
  clave: string,
): { readonly como: 'al-dia' | 'sin-copia' | 'vieja' | 'perdida'; readonly faltan: number } {
  const { pendientes, perdidas } = loQueFalta(estado, clave);
  const faltan = pendientes + perdidas;
  if (perdidas > 0) return { como: 'perdida', faltan };
  if (!tieneCopia(estado, clave)) return { como: 'sin-copia', faltan };
  return { como: faltan === 0 ? 'al-dia' : 'vieja', faltan };
}

/** Un carrete por página: de él sale su hilo. */
function Carrete({
  columna,
  lugar,
  estado,
  pieza,
  actuar,
}: { readonly columna: Columna; readonly lugar: number } & Pick<Props, 'estado' | 'pieza' | 'actuar'>) {
  const id = idDeCopia(columna);
  const { como, faltan } = laCopia(estado, columna.clave);
  const pedirla =
    actuar === null || !estado.configuracion.sePide
      ? undefined
      : (): void => {
          const { proceso, pagina } = columna;
          actuar({ tipo: 'pedir', proceso, pagina, escritura: false });
        };
  return (
    <span
      className="reem-carrete"
      data-copia={como}
      data-par={si(lugar % 2 === 1)}
      style={conVariables({ '--columna': lugar })}
      onClick={pedirla}
      {...pieza(id)}
    >
      <b data-valor>{columna.pagina}</b>
      {faltan > 0 && (
        <span className="reem-faltan" aria-hidden="true">
          {Array.from({ length: faltan }, (_, cual) => (
            <i key={cual} />
          ))}
        </span>
      )}
    </span>
  );
}

// ── La historia ──

function LaTira({ tira, ahora }: { readonly tira: Tira; readonly ahora: number }) {
  const { columna, desde, hasta, sigue, escritaEn, marco } = tira;
  const donde = { '--columna': columna, '--desde': desde, '--hasta': hasta };
  return (
    <span
      className="reem-tira"
      data-sigue={si(sigue)}
      data-crece={si(sigue && hasta === ahora)}
      data-marco={marco}
      style={conVariables(donde)}
    >
      {escritaEn !== null && (
        <i className="reem-escrita" style={conVariables({ '--baja': escritaEn - desde })} />
      )}
    </span>
  );
}

const LO_QUE_PASO: Partial<Record<Fila['como'], string>> = { fallo: 'fallo', 'en-curso': 'fallo' };

function LaFila({
  fila,
  lugar,
  ahora,
  estado,
  medidas,
  pieza,
}: {
  readonly fila: Fila;
  /** Contando desde uno. */
  readonly lugar: number;
  readonly ahora: number;
  readonly medidas: readonly Medida[];
} & Pick<Props, 'estado' | 'pieza'>) {
  const { como, id, columna, escritura } = fila;
  return (
    <span
      className="reem-fila"
      data-como={como}
      data-ahora={si(lugar === ahora)}
      data-escribe={si(escritura)}
      style={conVariables({ '--lugar': lugar })}
      {...(id === null ? {} : pieza(id))}
    >
      <b className="reem-pide">{nombreCorto(estado, fila)}</b>
      <i className="reem-nudo" style={conVariables({ '--columna': columna })} />
      {medidas.map((medida) => (
        <span
          key={medida.columna}
          className="reem-cuantas"
          data-sale={si(medida.sale === true)}
          style={conVariables({ '--columna': medida.columna })}
        >
          {medida.cuantas ?? 'no'}
        </span>
      ))}
      <span className="reem-paso">{id === null ? 'tú' : LO_QUE_PASO[como]}</span>
    </span>
  );
}

/** Si no cabe entera, la historia se corre sola para que se vea la petición de ahora y algo de lo que viene. */
function useSeguirElAhora(estado: Props['estado']) {
  const rollo = useRef<HTMLDivElement>(null);
  useAlDibujar(() => {
    const historia = rollo.current;
    if (historia === null) return;
    // Con la letra muy grande la historia va entera, y lo que se corre es la lámina.
    const cabe = historia.scrollHeight <= historia.clientHeight + 1;
    const elemento = cabe ? (historia.closest<HTMLElement>('.reem') ?? historia) : historia;
    const ahora = historia.querySelector<HTMLElement>('.reem-fila[data-ahora]');
    if (ahora === null) {
      elemento.scrollTop = 0;
      return;
    }
    const { bottom, height } = ahora.getBoundingClientRect();
    // Debajo del ahora quedan a la vista las tres peticiones siguientes.
    elemento.scrollTop += Math.ceil(bottom + 3 * height - elemento.getBoundingClientRect().bottom) + 1;
  }, [estado]);
  return rollo;
}

/** La historia entera de un vistazo, cuando tiene tantas peticiones que no se ven todas a la vez. */
const MUCHAS_FILAS = 20;

function Miniatura({
  tiras,
  filas,
  columnas,
  ahora,
}: {
  readonly tiras: readonly Tira[];
  readonly filas: readonly Fila[];
  readonly columnas: number;
  readonly ahora: number;
}) {
  return (
    <svg
      className="reem-miniatura"
      viewBox={`0 0 ${filas.length} ${columnas}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {tiras.map(({ clave, columna, desde, hasta }) => (
        <rect key={clave} x={desde - 1} y={columna + 0.15} width={hasta - desde + 0.7} height={0.7} />
      ))}
      <path d={`M${ahora} 0V${columnas}`} />
    </svg>
  );
}

// ── La memoria ──

/** Con más marcos, van en dos renglones y en cada uno solo cabe la página. */
const MUCHOS_MARCOS = 6;

function Marco({ estado, indice, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly indice: number }) {
  const marco = estado.marcos[indice] ?? null;
  const libre = estado.marcos.length > MUCHOS_MARCOS ? '' : 'libre';
  const que = marco === null ? libre : nombreCorto(estado, marco);
  const { uso, modificada } = bitsQueCuentan(estado);
  return (
    <span className="reem-marco" data-libre={si(marco === null)} {...pieza(idDeMarco(indice))}>
      <small aria-hidden="true">{indice}</small>
      <b data-valor={si(que !== '')}>{que}</b>
      {marco !== null && uso && (
        <span className="reem-bit" data-encendido={si(marco.uso)} {...pieza(idDeUso(indice))}>
          <span data-valor>{`uso ${marco.uso ? 1 : 0}`}</span>
        </span>
      )}
      {marco !== null && modificada && (
        <span
          className="reem-bit"
          data-modificada=""
          data-encendido={si(marco.sucia)}
          {...pieza(idDeModificada(indice))}
        >
          <span data-valor>{marco.sucia ? 'escrita' : 'limpia'}</span>
        </span>
      )}
      {/* Uno libre deja el sitio de los bits que tendrá. */}
      {marco === null && uso && <i className="reem-bit" />}
      {marco === null && modificada && <i className="reem-bit" />}
    </span>
  );
}

function Memoria({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const conAguja = esReloj(estado.configuracion.politica);
  const cuantos = estado.marcos.length;
  return (
    <div
      className="reem-memoria"
      data-con-aguja={si(conAguja)}
      data-muchos={si(cuantos > MUCHOS_MARCOS)}
      style={conVariables({ '--por-fila': cuantos > MUCHOS_MARCOS ? Math.ceil(cuantos / 2) : cuantos })}
      {...pieza('memoria')}
    >
      {estado.marcos.map((_, indice) => (
        <Marco key={indice} estado={estado} indice={indice} pieza={pieza} />
      ))}
      {conAguja && <span className="reem-vuelta" aria-hidden="true" />}
    </div>
  );
}

function LoQueFalta({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { enCurso } = estado;
  if (enCurso === null) return <span className="reem-curso" aria-hidden="true" />;
  const cual = nombreCorto(estado, enCurso.peticion);
  return (
    <span className="reem-curso" {...pieza('peticion')}>
      {enCurso.fase === 'elegir'
        ? `La ${cual} no está. ¿Cuál sale?`
        : `La ${cual} va al marco ${enCurso.marco}`}
    </span>
  );
}

// ── La lámina ──

const etiquetas = (estado: Props['estado'], grupos: readonly Grupo[]): readonly Grupo[] =>
  estado.procesos.length > 1 || estado.configuracion.politica === 'conjunto-de-trabajo' ? grupos : [];

function Vista({ estado, anterior, sucesos, paso, pieza, actuar }: Props) {
  const columnas = columnasDe(estado);
  const grupos = gruposDe(estado, columnas);
  const filas = filasDe(estado, columnas);
  const tiras = tirasDe(estado, columnas);
  const medidas = medidasDe(estado, anterior, sucesos, columnas);
  const ahora = ahoraEn(estado);
  const rollo = useSeguirElAhora(estado);
  const conEtiqueta = etiquetas(estado, grupos);
  const { configuracion, enCurso, manecilla } = estado;
  return (
    <div
      className="reem banco__desliza"
      data-se-pide={si(configuracion.sePide)}
      data-apretada={si(columnas.length > 6)}
      data-avanza={si(anterior !== null && anterior.instante < estado.instante)}
      style={conVariables({ '--columnas': columnas.length, '--filas': filas.length, '--este': paso })}
    >
      <div className="reem-arriba">
        <div className="reem-cabeza">
          <Politica estado={estado} pieza={pieza} />
          {conEtiqueta.length === 0 &&
            estado.procesos.map(({ nombre }) => (
              <Proceso key={nombre} estado={estado} proceso={nombre} pieza={pieza} />
            ))}
          <Cuentas estado={estado} pieza={pieza} />
        </div>
        {filas.length > MUCHAS_FILAS && (
          <Miniatura tiras={tiras} filas={filas} columnas={columnas.length} ahora={ahora} />
        )}
        {conEtiqueta.length > 0 && (
          <div className="reem-procesos">
            {conEtiqueta.map(({ proceso, desde, cuantas }) => (
              <span
                key={proceso}
                className="reem-grupo"
                style={conVariables({ '--columna': desde, '--cuantas': Math.max(1, cuantas) })}
              >
                <Proceso estado={estado} proceso={proceso} pieza={pieza} />
                <Conjunto estado={estado} proceso={proceso} pieza={pieza} />
              </span>
            ))}
          </div>
        )}
        <div className="reem-disco" {...pieza('disco')}>
          <span className="reem-rotulo">disco</span>
          {columnas.map((columna, lugar) => (
            <Carrete key={columna.clave} {...{ columna, lugar, estado, pieza, actuar }} />
          ))}
        </div>
      </div>
      <div className="reem-rollo banco__desliza" ref={rollo}>
        <div className="reem-pautado">
          {columnas.map(({ clave }, lugar) => (
            <i key={clave} className="reem-hilo" style={conVariables({ '--columna': lugar })} />
          ))}
          {velosDe(estado, grupos, filas).map(({ grupo, desde, hasta }) => (
            <i
              key={grupo.proceso}
              className="reem-velo"
              style={conVariables({
                '--columna': grupo.desde,
                '--cuantas': grupo.cuantas,
                '--desde': desde,
                '--hasta': hasta,
              })}
            />
          ))}
          {tiras.map((tira) => (
            <LaTira key={tira.clave} tira={tira} ahora={ahora} />
          ))}
          {medidas
            .filter(({ desde, hasta }) => hasta > desde)
            .map(({ columna, desde, hasta, sale, cuantas }) => (
              <i
                key={columna}
                className="reem-medida"
                data-sale={si(sale === true)}
                data-sin-fin={si(cuantas === null)}
                style={conVariables({ '--columna': columna, '--desde': desde, '--hasta': hasta })}
              />
            ))}
          {filas.map((fila, lugar) => (
            <LaFila
              key={fila.clave}
              fila={fila}
              lugar={lugar + 1}
              ahora={ahora}
              estado={estado}
              medidas={lugar + 1 === ahora ? medidas : []}
              pieza={pieza}
            />
          ))}
        </div>
      </div>
      <div className="reem-abajo">
        {(configuracion.detalle === 'pasos' || configuracion.sePide) && (
          <LoQueFalta estado={estado} pieza={pieza} />
        )}
        <div className="reem-marcos">
          <Memoria estado={estado} pieza={pieza} />
          {esReloj(configuracion.politica) && (
            <span
              className="reem-aguja"
              data-busca={si(enCurso?.fase === 'elegir')}
              style={conVariables({ '--donde': manecilla, '--marcos': estado.marcos.length })}
              {...pieza('manecilla')}
            >
              <span aria-hidden="true" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default registrarVista(mesaDeReemplazo, {
  Vista,
  viajes,
  acciones: accionesDelLector,
  ajustes,
});
