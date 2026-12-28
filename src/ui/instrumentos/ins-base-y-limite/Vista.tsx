/**
 * A la derecha, la RAM de pie, con la dirección 0 abajo. A la izquierda, un programa por dentro: lo que él ve, que
 * empieza siempre en 0, y los números que dicen dónde está cada parte. Las cintas van de lo uno a lo otro, y por el
 * medio pasa el hilo de la dirección que ha pedido, con su cuenta escrita en la MMU.
 */
import { useState } from 'react';
import type { CSSProperties, KeyboardEvent } from 'react';
import { mesaDeRepartos } from '#dominio/instrumentos/ins-base-y-limite/instrumento.ts';
import type { Accion, Configuracion, Estado } from '#dominio/instrumentos/ins-base-y-limite/estado.ts';
import {
  enQueCae,
  idDeHueco,
  idDeTabla,
  idDeZona,
  idEnLaTabla,
} from '#dominio/instrumentos/ins-base-y-limite/identificadores.ts';
import {
  DIRECCIONES,
  ESPACIO,
  KIB,
  MEMORIA,
  PAGINA,
  SISTEMA,
  TRAMO,
  TRAMOS,
  cuentas,
  huecos,
  tramosDe,
} from '#dominio/instrumentos/ins-base-y-limite/reparto.ts';
import type { Esquema, Programa, Zona } from '#dominio/instrumentos/ins-base-y-limite/reparto.ts';
import { kib, libres } from '#dominio/instrumentos/ins-base-y-limite/textos.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import {
  AUMENTO,
  COMO_SE_LLAMA,
  HACE,
  cintas,
  cuentaDe,
  dondeEsta,
  elAbierto,
  elDeLaNota,
  elQueNoCabe,
  estaDentro,
  franjaDe,
  hiloDe,
  loQuePide,
  marcasDeLaRegla,
  rachas,
  sitioDelNombre,
} from './dibujo.ts';
import type { Abierto, Cinta, Franja, Racha } from './dibujo.ts';

type Props = PropsDeVista<typeof mesaDeRepartos>;
type Con = Pick<Props, 'estado' | 'pieza'>;
type ConPrograma = Con & { readonly programa: Programa };
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

const con = (medidas: Medidas): Medidas => medidas;
const enLaRam = ({ desde, mide }: Franja): Medidas => ({ '--desde': desde, '--mide': mide });
const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);

// — Los programas ——————————————————————————————————————————————————————————————

/** En la escena libre, tocar un programa lo abre. Su nota taparía las órdenes, y sale al tocarlo otra vez. */
type AlAbrir = ((programa: string) => void) | undefined;

function Programas({
  estado,
  pieza,
  programa: abierto,
  alAbrir,
}: ConPrograma & { readonly alAbrir: AlAbrir }) {
  return (
    <div className="tabiques__programas">
      {estado.programas.map((programa) => {
        const sitio = dondeEsta(estado, programa);
        return (
          <span
            key={programa.id}
            className="tabiques__programa"
            data-sitio={sitio}
            data-abierto={si(programa.id === abierto.id)}
            onClick={
              alAbrir === undefined || programa.id === abierto.id
                ? undefined
                : (evento) => {
                    evento.preventDefault();
                    alAbrir(programa.id);
                  }
            }
            {...pieza(programa.id)}
          >
            {programa.id}
            {sitio === 'no-cabe' && <i>no cabe</i>}
          </span>
        );
      })}
    </div>
  );
}

// — La cuenta ——————————————————————————————————————————————————————————————————

function Pedido({ estado: { acceso }, pieza, programa: abierto }: ConPrograma) {
  if (acceso === null) {
    return (
      <p className="tabiques__pedido" data-nadie="">
        no pide nada
      </p>
    );
  }
  const { programa, operacion, direccion, fase } = acceso;
  return (
    <p className="tabiques__pedido" data-fase={fase} {...pieza('acceso')}>
      {/* Si lo ha pedido uno que no es el que está abierto, hay que decir quién. */}
      <span>{programa === abierto.id ? HACE[operacion] : `el ${programa}`}</span>
      <b>{numeroEscrito(direccion)}</b>
    </p>
  );
}

const SALE = { si: 'sí', no: 'no' } as const;

function Cuenta({ estado, pieza }: Con) {
  return (
    <div className="tabiques__mmu" {...pieza('mmu')}>
      <b>MMU</b>
      {cuentaDe(estado).map(({ clave, rotulo, signo, numero, sale }) => (
        <p key={clave} data-clave={clave} data-sale={sale ?? undefined} data-falta={si(numero === null)}>
          <span>{rotulo}</span>
          <i>{signo}</i>
          <b>{numero}</b>
          <i>{sale === null || clave === 'fisica' ? '' : SALE[sale]}</i>
        </p>
      ))}
    </div>
  );
}

const TRABAJO: Readonly<Record<Esquema, string>> = {
  entero: 'compara y suma',
  segmentos: 'elige, compara y suma',
  paginas: 'busca en la tabla',
};

const MmuParada = ({ estado: { esquema }, pieza }: Con) => (
  <div className="tabiques__mmu" data-parada="" {...pieza('mmu')}>
    <b>MMU</b>
    <span>{TRABAJO[esquema]}</span>
  </div>
);

// — Un programa por dentro ————————————————————————————————————————————————————————

function TablaEntera({ estado: { conLimite, zonas }, pieza, programa: { id } }: ConPrograma) {
  const zona = zonas.find((otra) => otra.programa === id);
  if (zona === undefined) return null;
  return (
    <>
      <span className="tabiques__registro" data-parte="limite" {...pieza(idEnLaTabla(id, 'limite'))}>
        <span>límite</span>
        <b data-valor>{conLimite ? numeroEscrito(zona.tamano) : 'no se mira'}</b>
      </span>
      <span className="tabiques__registro" data-parte="base" {...pieza(idEnLaTabla(id, 'base'))}>
        <span>base</span>
        <b data-valor>{numeroEscrito(zona.base)}</b>
      </span>
    </>
  );
}

const TablaDeSegmentos = ({ estado: { zonas }, pieza, programa: { id } }: ConPrograma) =>
  TRAMOS.map((nombre) => {
    const zona = zonas.find((otra) => otra.programa === id && otra.tramo === nombre);
    return (
      <span
        key={nombre}
        className="tabiques__segmento"
        data-tramo={nombre}
        data-sin-sitio={si(zona === undefined)}
        {...pieza(idEnLaTabla(id, nombre))}
      >
        <b data-valor>{zona === undefined ? 'aún sin sitio' : numeroEscrito(zona.base)}</b>
        {zona !== undefined && <b>{numeroEscrito(zona.tamano)}</b>}
      </span>
    );
  });

const LINEAS_POR_TRAMO = TRAMO / PAGINA;

const TablaDePaginas = ({ estado: { acceso, zonas }, pieza, programa }: ConPrograma) =>
  TRAMOS.flatMap((nombre, tercio) =>
    Array.from({ length: LINEAS_POR_TRAMO }, (_, lugar) => {
      const linea = tercio * LINEAS_POR_TRAMO + lugar;
      const zona = zonas.find((otra) => otra.programa === programa.id && otra.pagina === linea);
      const pedida = acceso?.programa === programa.id && acceso.trozo === linea;
      const sitio: Medidas = { '--linea': linea, '--fila': tercio, '--columna': lugar };
      return (
        <span
          key={linea}
          className="tabiques__linea"
          data-tramo={zona === undefined ? undefined : nombre}
          data-pedida={si(pedida)}
          style={sitio}
          {...pieza(idEnLaTabla(programa.id, linea))}
        >
          <i>{linea}</i>
          <b data-valor>{zona === undefined ? '–' : numeroEscrito(zona.base / PAGINA)}</b>
        </span>
      );
    }),
  );

function LoQuePide({ estado: { esquema }, programa }: Omit<ConPrograma, 'pieza'>) {
  if (esquema === 'entero') return <span className="tabiques__quiere">pide {kib(ESPACIO)} seguidos</span>;
  return [...loQuePide(esquema, programa)].map(([nombre, cuanto]) => (
    <span key={nombre} className="tabiques__quiere" data-tramo={nombre}>
      {cuanto}
    </span>
  ));
}

const TABLAS = { entero: TablaEntera, segmentos: TablaDeSegmentos, paginas: TablaDePaginas } as const;

function Dentro({ estado, pieza, programa }: ConPrograma) {
  const { esquema } = estado;
  const Tabla = TABLAS[esquema];
  const dentro = estaDentro(estado, programa.id);
  return (
    <div className="tabiques__dentro">
      <p className="tabiques__titulo">
        lo que ve el <b>{programa.id}</b>
      </p>
      {esquema === 'segmentos' && (
        <p className="tabiques__columnas">
          <span>{dentro ? 'base' : 'pide'}</span>
          {dentro && <span>límite</span>}
        </p>
      )}
      {dentro ? (
        <div className="tabiques__tabla" {...pieza(idDeTabla(programa.id))}>
          <Tabla estado={estado} pieza={pieza} programa={programa} />
        </div>
      ) : (
        <div className="tabiques__tabla" data-fuera="">
          <LoQuePide estado={estado} programa={programa} />
        </div>
      )}
      <div className="tabiques__ve">
        {tramosDe(programa).map(({ nombre, desde, tamano }) => {
          const suya = franjaDe({ base: desde % TRAMO, tamano });
          return (
            <span
              key={nombre}
              className="tabiques__tercio"
              data-tramo={nombre}
              {...pieza(`${programa.id}/ve-${nombre}`)}
            >
              <i style={enLaRam(suya)} />
              <b>{COMO_SE_LLAMA[nombre]}</b>
            </span>
          );
        })}
      </div>
    </div>
  );
}

// — De lo que ve a la RAM ——————————————————————————————————————————————————————————

/** En unidades del dibujo, una por KiB de la RAM: 100 de lado a lado, con el 0 abajo. */
const LADO = 100;
const ALTO = MEMORIA / KIB;
const enLoQueVe = (sitio: number): number => ALTO - sitio * AUMENTO;
const enLaTira = (sitio: number): number => ALTO - sitio;
/** Sale y llega en horizontal, para que se vea de dónde a dónde va aunque suba mucho. */
const curva = (de: number, a: number): string => `C${LADO / 2} ${de} ${LADO / 2} ${a}`;

function trazoDeCinta({ ve, esta }: Cinta): string {
  const [ceja, techo] = [enLoQueVe(ve.desde), enLoQueVe(ve.desde + ve.mide)];
  const [suelo, tope] = [enLaTira(esta.desde), enLaTira(esta.desde + esta.mide)];
  return `M0 ${ceja}${curva(ceja, suelo)} ${LADO} ${suelo}V${tope}${curva(tope, techo)} 0 ${techo}Z`;
}

function Puente({
  estado,
  relacion,
  programa,
}: Pick<Props, 'estado' | 'relacion'> & { readonly programa: Programa }) {
  const { acceso, zonas } = estado;
  const suyo = acceso?.programa === programa.id ? acceso : null;
  const hilo = suyo === null ? null : hiloDe(suyo);
  const fisica = suyo?.fisica ?? null;
  const cae = fisica === null ? null : enQueCae(zonas, fisica);
  const sinSitio = elQueNoCabe(estado, programa);
  return (
    <div className="tabiques__puente">
      <svg viewBox={`0 0 ${LADO} ${ALTO}`} preserveAspectRatio="none" aria-hidden="true">
        {cintas(estado, programa).map((cinta) => (
          <path
            key={cinta.zona}
            className="tabiques__cinta"
            data-pedida={si(cae === cinta.zona)}
            d={trazoDeCinta(cinta)}
            {...relacion(cinta.parte, cinta.zona)}
          />
        ))}
        {hilo !== null && hilo.llega !== null && cae !== null && (
          <path
            className="tabiques__hilo"
            d={`M0 ${enLoQueVe(hilo.pide)}${curva(enLoQueVe(hilo.pide), enLaTira(hilo.llega))} ${LADO} ${enLaTira(hilo.llega)}`}
            {...relacion('acceso', cae)}
          />
        )}
        {hilo !== null && <path className="tabiques__punta" d={`M0 ${enLoQueVe(hilo.pide)}h.01`} />}
      </svg>
      {sinSitio?.probado.map((desde) => (
        <b key={desde} className="tabiques__prueba" style={enLaRam({ desde, mide: sinSitio.mide })}>
          {sinSitio.mide}
        </b>
      ))}
      {hilo?.cortado === true && (
        <i className="tabiques__corte" style={con({ '--desde': hilo.pide * AUMENTO })} />
      )}
    </div>
  );
}

// — La RAM —————————————————————————————————————————————————————————————————————

/** En KiB. En un trozo más bajo no cabe un renglón de letra, y lo que mide está en su ficha. */
const CON_LETRERO = 10;

/** Con el espacio entero, el nombre va dentro de la pieza. Si no, encima de la racha. */
function Nombre({
  estado,
  racha,
  programa,
  dentroDe,
}: Pick<ConPrograma, 'estado' | 'programa'> & { readonly racha: Racha; readonly dentroDe?: Franja }) {
  const { desde, mide } = sitioDelNombre(estado, racha);
  const [suelo, alto] = [dentroDe?.desde ?? 0, dentroDe?.mide ?? MEMORIA / KIB];
  return (
    <span
      className="tabiques__nombre"
      data-suyo={si(racha.programa === programa.id)}
      data-corta={si(racha.mide < CON_LETRERO)}
      style={con({ ...enLaRam({ desde: desde - suelo, mide }), '--de': alto })}
    >
      <b>{racha.programa}</b>
      {estado.esquema === 'entero' && <i>usa {racha.usa}</i>}
    </span>
  );
}

function Trozo({ estado, zona, pieza, programa }: ConPrograma & { readonly zona: Zona }) {
  const id = idDeZona(zona);
  const suyo = programa.id === zona.programa;
  const franja = franjaDe(zona);
  if (zona.tramo !== 'espacio') {
    const { 'data-elegida': elegida, 'data-senalada': senalada } = pieza(id);
    return (
      <span
        className="tabiques__trozo"
        data-tramo={zona.tramo}
        data-suyo={si(suyo)}
        data-marcado={elegida ?? senalada}
        style={enLaRam(franja)}
      >
        {zona.usados < zona.tamano && <i style={con({ '--sobra': 1 - zona.usados / zona.tamano })} />}
      </span>
    );
  }
  return (
    <span
      className="tabiques__trozo"
      data-tramo="espacio"
      data-suyo={si(suyo)}
      style={enLaRam(franja)}
      {...pieza(id)}
    >
      {rachas([zona]).map((racha) => (
        <Nombre key={racha.desde} estado={estado} racha={racha} programa={programa} dentroDe={franja} />
      ))}
    </span>
  );
}

function Interior({ estado: { programas, zonas }, programa }: Omit<ConPrograma, 'pieza'>) {
  return zonas.flatMap((zona) => {
    const dueno = programas.find(({ id }) => id === zona.programa);
    if (zona.tramo !== 'espacio' || dueno === undefined) return [];
    return tramosDe(dueno).map(({ nombre, desde, tamano }) => (
      <i
        key={`${dueno.id}-${nombre}`}
        className="tabiques__parte"
        data-tramo={nombre}
        data-suyo={si(dueno.id === programa.id)}
        style={enLaRam(franjaDe({ base: zona.base + desde, tamano }))}
      />
    ));
  });
}

function Ram({ estado, pieza, programa }: ConPrograma) {
  const { acceso, copiados, esquema, zonas } = estado;
  const { libre, huecos: cuantos } = cuentas(zonas);
  const enHuecos = cuantos === 1 ? 'en un hueco' : `en ${cuantos} huecos`;
  const fisica = acceso?.fisica ?? null;
  return (
    <div className="tabiques__ram" {...pieza('ram')}>
      <p className="tabiques__libres">
        <b data-valor>{libres(libre)}</b>
        <span>{copiados > 0 ? `${kib(copiados)} copiados` : cuantos > 0 && enHuecos}</span>
      </p>
      <div className="tabiques__tira">
        <span
          className="tabiques__sistema"
          style={enLaRam(franjaDe({ base: 0, tamano: SISTEMA }))}
          {...pieza('sistema')}
        >
          <b>sistema</b>
        </span>
        {zonas.map((zona) => (
          <Trozo key={idDeZona(zona)} estado={estado} zona={zona} pieza={pieza} programa={programa} />
        ))}
        <Interior estado={estado} programa={programa} />
        {huecos(zonas).map((hueco) => (
          <span
            key={hueco.base}
            className="tabiques__hueco"
            style={enLaRam(franjaDe(hueco))}
            {...pieza(idDeHueco(hueco))}
          >
            {hueco.tamano >= CON_LETRERO * KIB && <b>{kib(hueco.tamano)}</b>}
          </span>
        ))}
        {esquema !== 'entero' &&
          rachas(zonas).map((racha) => (
            <Nombre key={racha.desde} estado={estado} racha={racha} programa={programa} />
          ))}
        {fisica !== null && (
          <i
            className="tabiques__cae"
            data-ajeno={si(acceso?.cae !== acceso?.programa)}
            style={enLaRam({ desde: fisica / KIB, mide: 0 })}
          />
        )}
      </div>
    </div>
  );
}

function Regla({ estado: { acceso, esquema, zonas } }: Pick<Props, 'estado'>) {
  const unidad = esquema === 'paginas' ? PAGINA / KIB : 1;
  const fisica = acceso?.fisica ?? null;
  return (
    <div className="tabiques__regla">
      <p>{esquema === 'paginas' ? 'marco' : 'KiB'}</p>
      {marcasDeLaRegla(zonas, fisica).map((marca) => (
        <span key={marca} data-abajo={si(marca === 0)} style={enLaRam({ desde: marca, mide: 0 })}>
          {marca / unidad}
        </span>
      ))}
      {fisica !== null && <b style={enLaRam({ desde: fisica / KIB, mide: 0 })}>{numeroEscrito(fisica)}</b>}
    </div>
  );
}

// — Lo que se puede pedir en la escena libre ——————————————————————————————————————

/** Las flechas mueven el tirador, y no pasan de una pieza a otra. */
const conSusFlechas = (evento: KeyboardEvent<HTMLInputElement>): void => {
  if (/^(?:Arrow|Home|End|Page)/u.test(evento.key)) evento.stopPropagation();
};

type ConActuar = Pick<Props, 'actuar'> & { readonly programa: Programa; readonly direccion: number };

const VA_MONTADO =
  'permite-solape: el número sube y baja montado en el tirador, y quien lo toca toca el tirador';

/** Corre por el borde de lo que ve el programa, a su misma escala, y llega más allá del límite. */
function Tirador({
  actuar,
  programa: { id },
  direccion,
  alApuntar,
}: ConActuar & { readonly alApuntar: (direccion: number) => void }) {
  const aSuEscala = (sitio: number): number => (sitio / KIB) * AUMENTO;
  const medidas: Medidas = { '--alcance': aSuEscala(DIRECCIONES), '--apunta': aSuEscala(direccion) };
  return (
    <div className="tabiques__tirador" style={medidas}>
      <input
        type="range"
        min={0}
        max={DIRECCIONES - 1}
        value={direccion}
        disabled={actuar === null}
        aria-label={`Qué dirección pide el ${id}`}
        aria-valuetext={numeroEscrito(direccion)}
        onKeyDown={conSusFlechas}
        onChange={(evento) => {
          alApuntar(evento.target.valueAsNumber);
        }}
      />
      <output data-auditoria={VA_MONTADO}>{numeroEscrito(direccion)}</output>
    </div>
  );
}

function Ordenes({ estado, actuar, programa: { id }, direccion }: ConActuar & { readonly estado: Estado }) {
  const pedir = (operacion: 'leer' | 'escribir'): Accion => ({
    ...{ tipo: 'acceder', programa: id },
    ...{ direccion, operacion },
  });
  const ordenes: readonly (readonly [string, Accion])[] = estaDentro(estado, id)
    ? [
        ['lee', pedir('leer')],
        ['escribe', pedir('escribir')],
        ['termina', { tipo: 'descargar', programa: id }],
      ]
    : [[`carga el ${id}`, { tipo: 'cargar', programa: id }]];
  return (
    <div className="tabiques__ordenes">
      {ordenes.map(([rotulo, accion]) => (
        <button
          key={rotulo}
          type="button"
          className="toque"
          disabled={actuar === null}
          onClick={() => {
            actuar?.(accion);
          }}
        >
          {rotulo}
        </button>
      ))}
    </div>
  );
}

// — Todo junto —————————————————————————————————————————————————————————————————

function Vista(props: Props) {
  const { estado, sucesos, configuracion, escena, medio, pieza, relacion, actuar } = props;
  const [direccion, apuntar] = useState(TRAMO + 100);
  const [porElLector, abrir] = useState<Abierto | null>(null);
  const deLaNota = elDeLaNota(estado, (id) => pieza(id)['data-elegida'] !== undefined);
  // La nota tapa el dibujo. Al quitarla, su programa sigue abierto y se puede mirar.
  if (deLaNota !== undefined && (porElLector?.programa !== deLaNota.id || porElLector.estado !== estado)) {
    abrir({ programa: deLaNota.id, estado });
  }
  const programa = deLaNota ?? elAbierto(estado, sucesos, porElLector);
  if (programa === undefined) return null;
  const conMandos = escena === 'libre' && medio === 'pantalla';
  const conCuenta = escena === 'libre' || configuracion.guion.some(({ tipo }) => tipo === 'acceder');
  return (
    <div className="tabiques__hoja banco__desliza">
      <div
        className="tabiques"
        data-esquema={estado.esquema}
        data-con-cuenta={si(conCuenta)}
        data-con-mandos={si(conMandos)}
      >
        <div className="tabiques__lado">
          <div className="tabiques__columna">
            <Programas
              estado={estado}
              pieza={pieza}
              programa={programa}
              alAbrir={
                conMandos && deLaNota === undefined
                  ? (id) => {
                      abrir({ programa: id, estado });
                    }
                  : undefined
              }
            />
            {conCuenta ? (
              <div className="tabiques__cuenta">
                <Pedido estado={estado} pieza={pieza} programa={programa} />
                <Cuenta estado={estado} pieza={pieza} />
              </div>
            ) : (
              <MmuParada estado={estado} pieza={pieza} />
            )}
            <p className="tabiques__sin-usar">
              <i />
              <span>sin usar</span>
              <b>{kib(cuentas(estado.zonas).sinUsar)}</b>
            </p>
            {conMandos && (
              <Ordenes estado={estado} actuar={actuar} programa={programa} direccion={direccion} />
            )}
            <Dentro key={programa.id} estado={estado} pieza={pieza} programa={programa} />
          </div>
        </div>
        <Puente estado={estado} relacion={relacion} programa={programa} />
        {conMandos && estaDentro(estado, programa.id) && (
          <Tirador actuar={actuar} programa={programa} direccion={direccion} alApuntar={apuntar} />
        )}
        <Ram estado={estado} pieza={pieza} programa={programa} />
        <Regla estado={estado} />
      </div>
    </div>
  );
}

// — Lo que se puede cambiar —————————————————————————————————————————————————————————

const ESQUEMAS = {
  entero: 'una base y un límite',
  segmentos: 'un segmento por trozo',
  paginas: 'páginas',
} as const satisfies Readonly<Record<Esquema, string>>;
const esEsquema = (valor: string): valor is Esquema => valor in ESQUEMAS;

/** Un segmento puede medir 2 KiB y una página mide 4: más bajos que un dedo. Se leen en la ficha de la RAM. */
function guardadaEn(id: string, { programas, zonas }: Estado): string | null {
  const zona = zonas.find((otra) => idDeZona(otra) === id);
  if (zona !== undefined) return zona.tramo === 'espacio' ? null : 'ram';
  const programa = programas.find(
    (otro) => id.startsWith(`${otro.id}/`) || id.startsWith(idDeTabla(otro.id)),
  );
  return programa?.id ?? null;
}

/** Lo que puede hacer el lector cuando se acaba el guion: juntar los huecos, mudar a alguien o probar otra vez. */
function accionesDe(estado: Estado): readonly Accion[] {
  if (estado.guion.length > 0 || estado.tarea !== null) return [];
  const pedibles: readonly Accion[] = [
    { tipo: 'compactar' },
    ...estado.programas.map(({ id }): Accion => ({ tipo: 'mudar', programa: id })),
  ];
  const vuelveACaber = estado.rechazados.filter((id) =>
    estado.programas.some((programa) => programa.id === id && dondeEsta(estado, programa) === 'sin-cargar'),
  );
  return [
    ...pedibles.filter((accion) =>
      mesaDeRepartos.motor.reducir(estado, accion).sucesos.every(({ tipo }) => tipo !== 'no-procede'),
    ),
    ...vuelveACaber.map((programa): Accion => ({ tipo: 'cargar', programa })),
  ];
}

export default registrarVista(mesaDeRepartos, {
  Vista,
  guardadaEn,
  acciones: accionesDe,
  ajustes: [
    {
      clase: 'elegir',
      id: 'esquema',
      rotulo: 'Cómo se reparte la RAM',
      opciones: Object.entries(ESQUEMAS).map(([valor, rotulo]) => ({ valor, rotulo })),
      leer: ({ esquema }) => esquema,
      poner: (configuracion, valor): Configuracion =>
        esEsquema(valor) ? { ...configuracion, esquema: valor } : configuracion,
    },
    {
      clase: 'activar',
      id: 'limite',
      rotulo: 'Comparar con el límite antes de sumar',
      disponible: ({ esquema }) => esquema === 'entero',
      leer: ({ conLimite }) => conLimite,
      poner: (configuracion, conLimite): Configuracion => ({ ...configuracion, conLimite }),
    },
  ],
});
