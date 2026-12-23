import { useEffect, useLayoutEffect, useRef } from 'react';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { arquitecturaDe, primeraTabla } from '#dominio/laboratorios/lab03/traduccion/consultas.ts';
import { mesaDeTraduccion } from '#dominio/laboratorios/lab03/traduccion/mesa.ts';
import {
  idDeAcceso,
  idDeAvisos,
  idDeMarco,
  idDeNiveles,
  idDeNucleo,
  idDeRegistro,
  idDeTabla,
  idDeTlb,
} from '#dominio/laboratorios/lab03/traduccion/textos.ts';
import type { Tarea } from '#dominio/laboratorios/lab03/traduccion/tipos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import {
  accesosContados,
  cifras,
  columnasDe,
  conVecinas,
  lomosAparte,
  laMarcha,
  marcosDibujados,
  nivelesDibujados,
  numeroDelProceso,
  porDondeVa,
  recordadasPor,
  tiritasDe,
  tlbQueLoSabia,
  trozosDibujados,
} from './geometria.ts';
import type {
  BitDibujado,
  LineaDibujada,
  MarcoDibujado,
  Marcha,
  NivelDibujado,
  Tirita,
  TrozoDibujado,
} from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

type Props = PropsDeVista<typeof mesaDeTraduccion>;
type Tocable = Pick<Props, 'pieza' | 'actuar' | 'configuracion'>;
type ConVariables = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

/** Un atributo que solo está cuando se cumple algo. */
const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);
const conVariables = (variables: Readonly<Record<`--${string}`, number | string>>): ConVariables => variables;

/** Al construir el sitio no hay nada que medir. */
const useAlDibujar = typeof document === 'undefined' ? useEffect : useLayoutEffect;

// ── La dirección ──

/** Una tira de papel perforada: agujero es uno. */
function Trozo({ dibujado, pieza, actuar, configuracion }: { readonly dibujado: TrozoDibujado } & Tocable) {
  const { trozo, bits, escrito } = dibujado;
  const retocar =
    actuar === null || configuracion.seRetoca === 'nada'
      ? undefined
      : ({ target: tocado }: MouseEvent<HTMLElement>): void => {
          const celda = tocado instanceof Element ? tocado.closest('[data-bit]') : null;
          // Con el teclado, o si el dedo cae en el número, cambia el de menos peso.
          actuar({ tipo: 'cambiar-bit', bit: Number(celda?.getAttribute('data-bit') ?? trozo.bit) });
        };
  return (
    <span
      className="trad-trozo"
      style={conVariables({ '--celdas': trozo.ancho })}
      onClick={retocar}
      {...pieza(trozo.id)}
    >
      <span className="trad-celdas" aria-hidden="true">
        {bits.map((uno, lugar) => {
          const bit = trozo.bit + trozo.ancho - 1 - lugar;
          return <i key={bit} data-bit={bit} data-uno={si(uno)} />;
        })}
      </span>
      <b data-valor>{escrito}</b>
    </span>
  );
}

function Direccion({
  estado,
  trozos,
  children,
  ...tocable
}: { readonly trozos: readonly TrozoDibujado[]; readonly children: ReactNode } & Pick<Props, 'estado'> &
  Tocable) {
  const { pieza } = tocable;
  const cortada = estado.mirada.enUnAcceso;
  const entera = cifras(estado.direccion).padStart(4, '0');
  return (
    <div className="trad-cabeza">
      <code className="trad-direccion" {...pieza('direccion')}>
        <span data-valor>{`0x${entera}`}</span>
      </code>
      {children}
      <span className="trad-tira" data-cortada={si(cortada)}>
        {trozos.map((dibujado) =>
          dibujado.sitio === 'tira' ? (
            <Trozo key={dibujado.trozo.id} dibujado={dibujado} {...tocable} />
          ) : (
            <span
              key={dibujado.trozo.id}
              className="trad-hueco"
              style={conVariables({ '--celdas': dibujado.trozo.ancho })}
            />
          ),
        )}
      </span>
    </div>
  );
}

/** Palitos a lápiz, uno por lectura: una columna por acceso, y al pie el dato. */
function Cuentas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  return (
    <span className="trad-cuentas" {...pieza('cuentas')}>
      <span className="trad-palitos" aria-hidden="true">
        {accesosContados(estado).map(({ leidas, ahorradas, final }, acceso) => (
          <span key={acceso} data-final={final}>
            {Array.from({ length: ahorradas }, (_, cual) => (
              <i key={`ahorrada-${cual}`} data-ahorrada="" />
            ))}
            {Array.from({ length: leidas }, (_, cual) => (
              <i key={`leida-${cual}`} />
            ))}
          </span>
        ))}
      </span>
      <b data-valor>{estado.cuentas.lecturasDeTablas}</b>
    </span>
  );
}

// ── Los núcleos ──

/** Una traducción apuntada: la página arriba y el marco debajo. */
function TiritaDeTlb({
  tirita: { id, pagina, marco, de },
  pieza,
}: { readonly tirita: Tirita } & Pick<Props, 'pieza'>) {
  return (
    <span className="trad-tirita" {...pieza(id)}>
      {de !== null && <em>{de}</em>}
      <span>{pagina}</span>
      <b data-valor>{marco}</b>
    </span>
  );
}

/** Las traducciones que caben en un renglón. */
const POR_FILA = 4;
const NOMBRES_DE_TLB = { 1: 'TLB', 2: 'TLB 2' } as const;

function Tlb({
  estado,
  anterior,
  nucleo,
  cual,
  marcha,
  pieza,
}: Pick<Props, 'estado' | 'anterior' | 'pieza'> & {
  readonly nucleo: number;
  readonly cual: 1 | 2;
  readonly marcha: Marcha | null;
}) {
  const caben = cual === 1 ? estado.configuracion.tlb1 : estado.configuracion.tlb2;
  if (caben === 0) return null;
  const tiritas = tiritasDe(estado, nucleo, cual);
  const siguen = new Set(tiritas.map(({ id }) => id));
  // Lo que se acaba de olvidar se cae: la hoja de estilos lo deja en nada al acabar el paso.
  const caidas =
    anterior === null ? [] : tiritasDe(anterior, nucleo, cual).filter(({ id }) => !siguen.has(id));
  const varios = estado.configuracion.conIdentificador && estado.configuracion.procesos.length > 1;
  const suya = estado.mirada.nucleo === nucleo;
  return (
    <span
      className="trad-tlb"
      data-toca={si(suya && marcha?.toca === (cual === 1 ? 'tlb1' : 'tlb2'))}
      data-acierta={si(suya && tlbQueLoSabia(marcha) === cual)}
      style={conVariables({ '--caben': Math.min(caben, POR_FILA) })}
      {...pieza(idDeTlb(nucleo, cual))}
    >
      <span className="trad-rotulo">{NOMBRES_DE_TLB[cual]}</span>
      <span className="trad-huecos" data-varios={si(varios)}>
        {tiritas.map((tirita) => (
          <TiritaDeTlb key={tirita.id} tirita={tirita} pieza={pieza} />
        ))}
        {Array.from({ length: caben - tiritas.length }, (_, libre) => (
          <span key={`libre-${libre}`} className="trad-libre" />
        ))}
        {caidas.map(({ id, pagina }) => (
          <span key={`${id}-olvidada`} className="trad-caida" aria-hidden="true">
            {pagina}
          </span>
        ))}
      </span>
    </span>
  );
}

/** Señaladores: las tablas por las que este núcleo puede empezar sin pasar por las de antes. */
function Recordadas({
  estado,
  nucleo,
  marcha,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly nucleo: number; readonly marcha: Marcha | null }) {
  const caben = estado.configuracion.cacheDeNiveles;
  if (caben === 0) return null;
  const recordadas = recordadasPor(estado, nucleo);
  return (
    <span
      className="trad-recordadas"
      data-toca={si(estado.mirada.nucleo === nucleo && marcha?.toca === 'niveles')}
      style={conVariables({ '--caben': caben })}
      {...pieza(idDeNiveles(nucleo))}
    >
      <span className="trad-rotulo">tablas</span>
      <span className="trad-huecos">
        {recordadas.map(({ id, marco }) => (
          <span key={id} className="trad-senalador" {...pieza(id)}>
            <b data-valor>{marco}</b>
          </span>
        ))}
        {Array.from({ length: caben - recordadas.length }, (_, libre) => (
          <span key={`libre-${libre}`} className="trad-libre" />
        ))}
      </span>
    </span>
  );
}

function Registro({ estado, nucleo, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly nucleo: number }) {
  const { proceso = '' } = estado.nucleos[nucleo] ?? {};
  const { registro, id } = arquitecturaDe(estado);
  const alta = id === 'aarch64' && estado.direccion >> 63n === 1n;
  const numero = numeroDelProceso(estado, proceso);
  // El del núcleo que se mira va delante, y los de los demás, detrás de él.
  const deOtro = nucleo !== estado.mirada.nucleo;
  return (
    <span className="trad-registro" data-otro={si(deOtro)} {...pieza(idDeRegistro(nucleo))}>
      <span>{deOtro ? `núcleo ${nucleo}: ` : alta ? 'TTBR1' : registro}</span>
      <b data-valor>{cifras(primeraTabla(estado, proceso, estado.direccion))}</b>
      {numero !== null && !deOtro && <small>{numero}</small>}
    </span>
  );
}

const VERBOS = { leer: 'lee', escribir: 'escribe', ejecutar: 'ejecuta' } as const;
/** Lo que le queda por hacer al que quita una página. */
const RETIRADA = {
  invalidar: 'borra su TLB',
  avisar: 'avisa',
  esperar: 'espera',
  soltar: 'suelta el marco',
} as const;

/** Lo que tiene entre manos: «lee x». Si se está mirando a otro núcleo, también por dónde va. */
function TareaDelNucleo({
  estado,
  nucleo,
  pieza,
}: Pick<Props, 'estado' | 'pieza'> & { readonly nucleo: number }) {
  const tarea = estado.nucleos[nucleo]?.tarea ?? null;
  if (tarea === null) return null;
  return (
    <span className="trad-tarea" {...pieza(idDeAcceso(nucleo))}>
      {tarea.tipo === 'quitar' ? RETIRADA[tarea.fase] : elAcceso(estado, nucleo, tarea)}
    </span>
  );
}

function elAcceso(
  estado: Props['estado'],
  nucleo: number,
  tarea: Extract<Tarea, { tipo: 'acceder' }>,
): string {
  const { clase, variable, direccion } = tarea.orden;
  const final = `0x…${cifras(BigInt.asUintN(12, direccion)).padStart(3, '0')}`;
  const que = `${VERBOS[clase]} ${variable ?? final}`;
  return estado.mirada.nucleo === nucleo ? que : `${que} · ${porDondeVa(estado, tarea)}`;
}

function Nucleo({
  estado,
  anterior,
  nucleo,
  marcha,
  pieza,
}: Pick<Props, 'estado' | 'anterior' | 'pieza'> & {
  readonly nucleo: number;
  readonly marcha: Marcha | null;
}) {
  const suyo = estado.nucleos[nucleo];
  if (suyo === undefined) return null;
  const varios = estado.nucleos.length > 1;
  return (
    <div
      className="trad-nucleo"
      data-mira={si(estado.mirada.nucleo === nucleo)}
      {...pieza(idDeNucleo(nucleo))}
    >
      <div className="trad-quien">
        <span className="trad-rotulo">
          {`Núcleo ${nucleo}${varios ? ': ' : ', proceso '}`}
          <b>{suyo.proceso}</b>
        </span>
        <TareaDelNucleo estado={estado} nucleo={nucleo} pieza={pieza} />
        {varios && (
          <span className="trad-avisos" data-hay={si(suyo.avisos.length > 0)} {...pieza(idDeAvisos(nucleo))}>
            {suyo.avisos.length === 0 ? 'sin avisos' : 'un aviso'}
          </span>
        )}
      </div>
      <Tlb {...{ estado, anterior, nucleo, marcha, pieza }} cual={1} />
      <Tlb {...{ estado, anterior, nucleo, marcha, pieza }} cual={2} />
      <Recordadas {...{ estado, nucleo, marcha, pieza }} />
    </div>
  );
}

// ── Las tablas ──

function Bit({
  bit: { id, bit, vale, columna, aparte, corto, cierra, para },
  donde: { marco, linea },
  pieza,
  actuar,
  configuracion,
}: {
  readonly bit: BitDibujado;
  readonly donde: { readonly marco: number; readonly linea: number };
} & Tocable) {
  const retocar =
    actuar === null || configuracion.seRetoca !== 'todo'
      ? undefined
      : (): void => {
          actuar({ tipo: 'cambiar-bit-de-linea', marco, linea, bit });
        };
  return (
    <span
      className="trad-bit"
      data-cierra={si(cierra)}
      data-para={si(para)}
      data-aparte={si(aparte)}
      style={conVariables({ '--columna': columna + 1 })}
      onClick={retocar}
      {...pieza(id)}
    >
      <span className="trad-corto" aria-hidden="true">
        {corto}
      </span>
      {!aparte && (
        <span className="trad-ojal" data-valor>
          {vale}
        </span>
      )}
    </span>
  );
}

function Linea({
  marco,
  linea: { id, linea, lleva, aPagina, valida, usada, entera, bits },
  elegida,
  ...tocable
}: {
  readonly marco: number;
  readonly linea: LineaDibujada;
  /** El trozo de la dirección que la elige hace de número. */
  readonly elegida: boolean;
} & Tocable) {
  const donde = { marco, linea };
  return (
    <span
      className="trad-linea"
      data-con-trozo={si(elegida)}
      data-usada={si(usada)}
      data-entera={entera}
      {...tocable.pieza(id)}
    >
      {!elegida && <span className="trad-numero">{linea}</span>}
      <span className="trad-lleva" data-pagina={si(aPagina)} data-nada={si(!valida)}>
        <b data-valor>{lleva}</b>
      </span>
      {bits.length > 0 && (
        <span className="trad-bits">
          {bits.map((bit) => (
            <Bit key={bit.id} bit={bit} donde={donde} {...tocable} />
          ))}
        </span>
      )}
    </span>
  );
}

const SIN_LEER: Partial<Record<NivelDibujado['situacion'], string>> = {
  ahorrada: 'sin abrir',
  parada: 'aquí se para',
};

function Nivel({
  dibujado,
  trozo,
  reciente,
  ...tocable
}: {
  readonly dibujado: NivelDibujado;
  readonly trozo: TrozoDibujado | undefined;
  /** Se ha abierto en este paso. */
  readonly reciente: boolean;
} & Tocable) {
  const { nombre, situacion, abierta, cerradas } = dibujado;
  const { pieza, configuracion } = tocable;
  const queDice = abierta === null ? 'no hace falta' : SIN_LEER[situacion];
  const hayMas = configuracion.tablasPorDentro ? conVecinas(dibujado) : cerradas.length > 0;
  const nota = queDice !== undefined && !hayMas && <span className="trad-nota">{queDice}</span>;
  /** Las demás tablas de este nivel, que asoman por detrás de la abierta. */
  const lomos = cerradas.length > 0 && (
    <span className="trad-cerradas">
      {cerradas.map((marco) => (
        <span key={marco} className="trad-cerrada" {...pieza(idDeTabla(marco))}>
          {cifras(marco)}
        </span>
      ))}
    </span>
  );
  const enSuRenglon = lomosAparte(dibujado);
  return (
    <div
      className="trad-nivel"
      data-lomos-aparte={si(enSuRenglon)}
      style={conVariables({ '--lomos': enSuRenglon ? 0 : cerradas.length })}
      data-situacion={situacion}
      data-reciente={si(reciente)}
      data-toca={si(situacion === 'toca')}
    >
      {abierta === null ? (
        <span className="trad-sin-tabla">
          <span className="trad-nombre">{nombre}</span>
          {nota}
        </span>
      ) : (
        <div className="trad-cuaderno" {...pieza(idDeTabla(abierta.marco))}>
          <i
            className="trad-canto"
            style={conVariables({ '--altura': abierta.linea.linea / 511 })}
            aria-hidden="true"
          />
          <span className="trad-nombre">{nombre}</span>
          <span className="trad-marco">{cifras(abierta.marco)}</span>
          <span className="trad-vecinas">
            {abierta.vecinas.map(({ id, linea }) => (
              <span key={id} className="trad-vecina" {...pieza(id)}>
                {linea}
              </span>
            ))}
          </span>
          <Linea marco={abierta.marco} linea={abierta.linea} elegida={trozo !== undefined} {...tocable} />
          {trozo !== undefined && <Trozo dibujado={trozo} {...tocable} />}
          {nota}
          {lomos}
        </div>
      )}
      {abierta === null && lomos}
    </div>
  );
}

// ── Los marcos ──

function Hoja({ marco: { marco, de }, pieza }: { readonly marco: MarcoDibujado } & Pick<Props, 'pieza'>) {
  return (
    <span className="trad-hoja" {...pieza(idDeMarco(marco))}>
      <b>{cifras(marco)}</b>
      <span>{de.length === 0 ? 'libre' : de.join('')}</span>
    </span>
  );
}

/** Si lo que guarda ya dice de quién es, no se repite. */
function deQuien({ contenido, de }: MarcoDibujado): string {
  const duenos = de.length === 0 ? 'de nadie' : `de ${de.join(' y ')}`;
  return contenido.endsWith(duenos) ? '' : duenos;
}

function Marcos({
  estado,
  marcha,
  trozos,
  ...tocable
}: Pick<Props, 'estado'> &
  Tocable & {
    readonly marcha: Marcha | null;
    readonly trozos: readonly TrozoDibujado[];
  }) {
  const { pieza } = tocable;
  const { elSuyo, demas } = marcosDibujados(estado, marcha);
  const fisica = marcha?.traduccion?.fisica ?? null;
  return (
    <div
      className="trad-ram"
      data-toca={si(marcha?.toca === 'dato')}
      data-llega={si(fisica !== null && marcha?.toca === null)}
      {...pieza('ram')}
    >
      {elSuyo === null ? (
        <span className="trad-sin-hoja">RAM</span>
      ) : (
        <span className="trad-hoja trad-la-suya">
          <span className="trad-lo-suyo" {...pieza(idDeMarco(elSuyo.marco))}>
            <b>{cifras(elSuyo.marco)}</b>
            <span className="trad-contenido">
              <span data-valor>{elSuyo.contenido}</span>
              <span className="trad-dueno">{deQuien(elSuyo)}</span>
            </span>
          </span>
          {trozos.length > 0 && (
            <span className="trad-union">
              {trozos.map((dibujado) => (
                <Trozo key={dibujado.trozo.id} dibujado={dibujado} {...tocable} />
              ))}
            </span>
          )}
          {fisica !== null && <code>{`0x${cifras(fisica)}`}</code>}
        </span>
      )}
      <span className="trad-pila">
        {demas.map((marco) => (
          <Hoja key={marco.marco} marco={marco} pieza={pieza} />
        ))}
      </span>
    </div>
  );
}

// ── La lámina ──

/** Lo siguiente que mira el núcleo, dónde se ha parado o adónde ha llegado. */
const LO_QUE_PASA = '[data-toca], [data-situacion="parada"], [data-llega]';

/** Si la página es tan pequeña que no cabe todo, el dibujo se corre hasta donde está pasando algo. */
function useSeguirLoQuePasa(estado: Props['estado']) {
  const rollo = useRef<HTMLDivElement>(null);
  useAlDibujar(() => {
    const elemento = rollo.current;
    if (elemento === null) return;
    const noCabe = elemento.scrollHeight > elemento.clientHeight + 1;
    elemento.toggleAttribute('data-no-cabe', noCabe);
    const donde = elemento.querySelector<HTMLElement>(LO_QUE_PASA);
    if (!noCabe || donde === null) return;
    const marco = elemento.getBoundingClientRect();
    const cabeza = elemento.firstElementChild?.getBoundingClientRect().height ?? 0;
    const { top, bottom } = donde.getBoundingClientRect();
    if (top < marco.top + cabeza) elemento.scrollTop -= marco.top + cabeza - top;
    else if (bottom > marco.bottom) elemento.scrollTop += bottom - marco.bottom;
  }, [estado]);
  return rollo;
}

/** Lo que cabe en un renglón de lo que guarda un marco, en caracteres. */
const UN_RENGLON = 22;

function Vista({ estado, anterior, paso, pieza, actuar, configuracion }: Props) {
  const marcha = laMarcha(estado);
  const niveles = nivelesDibujados(estado, marcha);
  const antes = anterior === null ? null : nivelesDibujados(anterior, laMarcha(anterior));
  const trozos = trozosDibujados(estado, marcha);
  const tocable = { pieza, actuar, configuracion };
  const rollo = useSeguirLoQuePasa(estado);
  const { id } = arquitecturaDe(estado);
  const columnas = columnasDe(id);
  const marcos = Object.values(estado.marcos);
  const largo = marcos.some(({ contenido }) => contenido.length > UN_RENGLON);
  const lee = (situacion: NivelDibujado['situacion'] | undefined): boolean =>
    situacion === 'leida' || situacion === 'parada';
  return (
    <div
      className="trad banco__desliza"
      ref={rollo}
      data-de-lejos={si(!configuracion.tablasPorDentro)}
      data-atajo={tlbQueLoSabia(marcha) ?? undefined}
      data-con-numero={si(
        numeroDelProceso(estado, estado.nucleos[estado.mirada.nucleo]?.proceso ?? '') !== null,
      )}
      data-muchos-marcos={si(marcos.length > 3 || largo)}
      data-contenido-largo={si(largo)}
      data-muchas-columnas={si(columnas.length > 6)}
      data-apretada={si(niveles.some(conVecinas) || configuracion.seRetoca !== 'nada')}
      style={conVariables({ '--este': paso })}
    >
      <Direccion estado={estado} trozos={trozos} {...tocable}>
        <Cuentas estado={estado} pieza={pieza} />
      </Direccion>
      <div className="trad-nucleos">
        {estado.nucleos.map((_, nucleo) => (
          <Nucleo key={nucleo} {...{ estado, anterior, nucleo, marcha, pieza }} />
        ))}
      </div>
      <div className="trad-niveles">
        <div className="trad-arranque">
          <Registro estado={estado} nucleo={estado.mirada.nucleo} pieza={pieza} />
          {estado.nucleos.map(
            (_, nucleo) =>
              nucleo !== estado.mirada.nucleo && (
                <Registro key={nucleo} estado={estado} nucleo={nucleo} pieza={pieza} />
              ),
          )}
          {configuracion.tablasPorDentro && (
            <span className="trad-columnas" aria-hidden="true">
              {columnas.map((corto) => (
                <span key={corto}>{corto}</span>
              ))}
            </span>
          )}
        </div>
        {niveles.map((dibujado) => (
          <Nivel
            key={dibujado.nivel}
            dibujado={dibujado}
            trozo={trozos.find(
              ({ sitio, trozo }) => sitio === 'linea' && trozo.id === `direccion/indice-${dibujado.nivel}`,
            )}
            reciente={antes !== null && lee(dibujado.situacion) && !lee(antes[dibujado.nivel]?.situacion)}
            {...tocable}
          />
        ))}
      </div>
      <Marcos
        estado={estado}
        marcha={marcha}
        trozos={trozos.filter(({ sitio }) => sitio === 'marco')}
        {...tocable}
      />
    </div>
  );
}

export default registrarVista(mesaDeTraduccion, { Vista, viajes, acciones: accionesDelLector, ajustes });
