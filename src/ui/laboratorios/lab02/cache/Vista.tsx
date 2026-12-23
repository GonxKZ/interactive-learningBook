/**
 * La caché y la memoria, con la misma regla: una fila es una línea, y el byte 24 cae siempre en la columna del 24.
 * Encima va la dirección cortada en tres, y cada trozo lleva el número de lo que elige: la etiqueta con la que se
 * compara, el conjunto en el que se busca y el byte por el que se empieza.
 */
import { useRef } from 'react';
import type { CSSProperties, PropsWithChildren } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { mesaDeCache } from '#dominio/laboratorios/lab02/cache/mesa.ts';
import { conjuntosDe } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { ProgramaPreparado } from '#dominio/laboratorios/lab02/cache/programas.ts';
import { cifrasDe } from '#dominio/laboratorios/lab02/cache/textos.ts';
import { conMayuscula, contar, hexadecimal } from '#dominio/laboratorios/lab02/comun/palabras.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { useEfectoDeDibujo } from '#ui/laboratorio/Lienzos.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { acciones, ajustes } from './ajustes.ts';
import {
  ALTO_DE_MINIATURA,
  FICHAS_POR_RENGLON,
  callesDe,
  claveDe,
  codigoALaVista,
  columnaPedida,
  datoPedido,
  direccionDe,
  gemelaDe,
  lineasEnCamino,
  memoriaDe,
  miniaturaDe,
  nivelesDe,
  peticionVisible,
  principiosDe,
  rayasDe,
  reglaDe,
  relevoDe,
  sinHuecos,
  veredictoDe,
} from './geometria.ts';
import type {
  Calle,
  Casilla,
  ConjuntoDibujado,
  EnCamino,
  LineaDeMemoria,
  NivelDibujado,
  Plano,
  Regla,
  ViaDibujada,
} from './geometria.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeCache>;
type Repartir = Pick<Props, 'pieza'>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

/** React no conoce las variables de la hoja de estilos, y aquí se comprueba que lo sean. */
const medidas = (suyas: Medidas): Medidas => suyas;

const puesto = (si: boolean): '' | undefined => (si ? '' : undefined);

/** Lo que hace falta para dibujar una calle por dentro. */
interface DeCalle extends Repartir {
  readonly calle: Calle;
  readonly regla: Regla;
}

/** Dice por qué lado sigue lo que no cabe, para que se vea dónde está cortado. */
function marcarElCorte(caja: HTMLElement): void {
  const { scrollTop, scrollHeight, clientHeight } = caja;
  const lados = [
    ...(scrollTop > 1 ? ['arriba'] : []),
    ...(scrollTop + clientHeight < scrollHeight - 1 ? ['abajo'] : []),
  ];
  caja.dataset['sigue'] = lados.join(' ');
}

/** Con más filas de las que caben, deja a la vista la que toca. Mueve la ventana, y la página no. */
function useALaVista(clave: string) {
  const ventana = useRef<HTMLDivElement>(null);
  useEfectoDeDibujo(() => {
    const caja = ventana.current;
    const fila = caja?.querySelector('[data-ahora]') ?? null;
    if (caja === null || fila === null) return;
    const [marco, suya] = [caja.getBoundingClientRect(), fila.getBoundingClientRect()];
    caja.scrollTop += Math.min(0, suya.top - marco.top) + Math.max(0, suya.bottom - marco.bottom);
  }, [clave]);
  useEfectoDeDibujo(() => {
    const caja = ventana.current;
    if (caja === null) return undefined;
    const marcar = (): void => {
      marcarElCorte(caja);
    };
    const medidor = new ResizeObserver(marcar);
    medidor.observe(caja);
    caja.addEventListener('scroll', marcar, { passive: true });
    return () => {
      medidor.disconnect();
      caja.removeEventListener('scroll', marcar);
    };
  }, []);
  return ventana;
}

// — El programa y el núcleo ———————————————————————————————————————————————————————————————————————

function Programa({ calle, medio, pieza }: Omit<DeCalle, 'regla'> & Pick<Props, 'medio'>) {
  const { prefijo, carril, preparado } = calle;
  const actual = carril.empezados === 0 ? -1 : (preparado.pasos[carril.empezados - 1]?.linea ?? -1);
  const ventana = useALaVista(String(actual));
  return (
    <div className="cache-codigo banco__desliza" ref={ventana} {...pieza(`${prefijo}programa`)}>
      {codigoALaVista(calle, medio === 'papel').map(({ linea, texto }) => (
        <code
          key={linea}
          data-ahora={puesto(linea === actual)}
          style={medidas({ '--sangria': (texto.length - texto.trimStart().length) / 2 })}
          {...pieza(`${prefijo}programa/linea-${linea + 1}`)}
        >
          {texto.trim()}
        </code>
      ))}
    </div>
  );
}

const RESULTADO: Readonly<Record<ProgramaPreparado['resultado'], string>> = {
  suma: 'suma',
  x: 'x',
  p: 'p',
  'el dato': 'dato',
};

/** Los accesos hechos, uno detrás de otro: raya baja si acertó y alta si falló. */
function Accesos({ calle }: { readonly calle: Calle }) {
  const { rayas, caben } = rayasDe(calle);
  return (
    <svg
      className="cache-accesos"
      viewBox={`0 0 ${caben} 10`}
      preserveAspectRatio="none"
      style={medidas({ '--rayas': caben })}
      aria-hidden
    >
      {rayas.map(({ fallos }, lugar) => (
        <rect
          key={lugar}
          data-falla={puesto(fallos > 0)}
          x={lugar + 0.15}
          width={0.7}
          y={7 - 7 * fallos}
          height={3 + 7 * fallos}
        />
      ))}
    </svg>
  );
}

function Nucleo({ calle, pieza }: Omit<DeCalle, 'regla'>) {
  const { prefijo, carril, configurado, preparado, estrecha } = calle;
  const sube = datoPedido(calle);
  const guarda =
    preparado.resultado === 'suma'
      ? numeroEscrito(carril.suma)
      : preparado.resultado === 'p'
        ? hexadecimal(carril.guardado, cifrasDe(configurado))
        : numeroEscrito(carril.guardado);
  const veredicto = veredictoDe(calle);
  return (
    <>
      <div className="cache-nucleo" {...pieza(`${prefijo}nucleo`)}>
        <span>
          <b>Núcleo</b> {RESULTADO[preparado.resultado]} = <b data-valor>{guarda}</b>
        </span>
        <span className="cache-ciclos">{contar(carril.ciclos, 'ciclo')}</span>
      </div>
      <div className="cache-veredicto">
        {estrecha ? <b>{configurado.nombre}</b> : <Accesos calle={calle} />}
        <span data-falla={puesto(veredicto?.includes('fallo') === true)}>{veredicto}</span>
        {sube !== null && (
          <span className="cache-sube" {...pieza(`${prefijo}dato-pedido`)}>
            ↑ {sube}
          </span>
        )}
      </div>
    </>
  );
}

// — La dirección ——————————————————————————————————————————————————————————————————————————————————

function Direccion({ calle, pieza }: Omit<DeCalle, 'regla'>) {
  const { prefijo, preparado } = calle;
  const pedida = peticionVisible(calle);
  const primero = preparado.pasos[0];
  // Antes de la primera petición se le guarda el sitio, con la forma que va a tener.
  const { enHexadecimal, partes } = direccionDe(
    calle,
    pedida ?? {
      tipo: 'lectura',
      direccion: primero?.acceso.direccion ?? 0,
      bytes: 1,
      celda: null,
      efecto: null,
      valor: null,
    },
  );
  const id = `${prefijo}direccion`;
  return (
    <div
      className="cache-direccion"
      data-vacia={puesto(pedida === null)}
      style={medidas({ '--partes': partes.length })}
      aria-hidden={pedida === null ? true : undefined}
      {...(pedida === null ? {} : pieza(id))}
    >
      <span className="cache-hexadecimal">
        <span>dirección</span> <b>{enHexadecimal}</b>
      </span>
      {partes.map(({ parte, rotulo, numero, bits }) => (
        <span
          key={parte}
          className="cache-parte"
          data-parte={parte}
          {...(pedida === null ? {} : pieza(`${id}/${parte}`))}
        >
          <i>{bits}</i>
          <span>
            {rotulo} <b>{numero}</b>
          </span>
        </span>
      ))}
    </div>
  );
}

// — Una línea —————————————————————————————————————————————————————————————————————————————————————

/** Una línea en pequeño. Los números no se leen, y solo se ve cuánto valen. */
function EnPequeno({ calle, casillas }: { readonly calle: Calle; readonly casillas: readonly Casilla[] }) {
  const { casillas: cuantas, tinta, usadas, pedidas } = miniaturaDe(calle, casillas);
  return (
    <svg
      className="cache-miniatura"
      viewBox={`0 0 ${cuantas} ${ALTO_DE_MINIATURA}`}
      preserveAspectRatio="none"
      style={medidas({ '--cuantas': cuantas })}
      aria-hidden="true"
    >
      {tinta !== '' && <path d={tinta} />}
      {usadas !== '' && <path data-usada="" d={usadas} />}
      {pedidas !== '' && <path data-pedida="" d={pedidas} />}
    </svg>
  );
}

/** Las casillas de una línea, cada una en la columna de su byte. */
function Casillas({
  casillas,
  de,
  pieza,
}: Pick<DeCalle, 'pieza'> & {
  readonly casillas: readonly Casilla[];
  /** La línea a la que pertenecen, si sus datos se tocan uno a uno. */
  readonly de: IdPieza | null;
}) {
  const seguidas = sinHuecos(casillas);
  return (
    <span className="cache-casillas">
      {casillas.map(({ dato, lugar, ancho, texto, pedido, usado, viejo, nuevo }) => (
        <span
          key={dato}
          className="cache-casilla"
          data-pedida={puesto(pedido)}
          data-usada={puesto(usado)}
          data-vieja={puesto(viejo)}
          data-nueva={puesto(nuevo)}
          data-valor={puesto(de !== null)}
          // Casi todas miden una columna y van una detrás de otra, y a esas no hay que decirles su sitio.
          style={seguidas && ancho === 1 ? undefined : medidas({ '--lugar': lugar, '--ancho': ancho })}
          {...(de === null ? {} : pieza(`${de}/dato-${dato}`))}
        >
          {texto}
        </span>
      ))}
    </span>
  );
}

function Via({
  via: { id, etiqueta, sucia, proxima, compara, copia },
  ...calle
}: DeCalle & { readonly via: ViaDibujada }) {
  const { pieza, calle: suya } = calle;
  return (
    <div
      className="cache-via"
      data-libre={puesto(copia === null)}
      data-sucia={puesto(sucia)}
      data-proxima={puesto(proxima)}
      {...pieza(id)}
    >
      <span className="cache-etiqueta" data-compara={compara ?? undefined}>
        {etiqueta}
      </span>
      {copia !== null && (
        <span className="cache-tira" {...pieza(copia.id)}>
          {suya.estrecha ? (
            <EnPequeno calle={suya} casillas={copia.casillas} />
          ) : (
            <Casillas pieza={calle.pieza} casillas={copia.casillas} de={suya.seAbren ? copia.id : null} />
          )}
        </span>
      )}
    </div>
  );
}

/** Cuántas fichas van en un renglón. Las tiras no lo miran: cada una ocupa el suyo. */
const enRenglones = (vias: number): Medidas => ({ '--fichas': Math.min(vias, FICHAS_POR_RENGLON) });

/** El sitio de un conjunto en el que todavía no ha entrado nada, cuando hay demasiados para dibujarlos todos. */
function ConjuntoPorVenir({ vias }: Pick<ConjuntoDibujado, 'vias'>) {
  return (
    <div className="cache-vias" style={enRenglones(vias.length)} aria-hidden>
      {vias.map(({ via }) => (
        <div key={via} className="cache-via" data-libre="">
          <span className="cache-etiqueta" />
        </div>
      ))}
    </div>
  );
}

function Conjunto({
  conjunto: { conjunto, id, existe, buscado, vias },
  unico,
  ...calle
}: DeCalle & { readonly conjunto: ConjuntoDibujado; readonly unico: boolean }) {
  return (
    <div
      className="cache-conjunto"
      data-ahora={puesto(buscado)}
      {...(existe ? calle.pieza(id) : { 'data-por-venir': '' })}
    >
      <span className="cache-numero">{unico ? null : <b>{conjunto}</b>}</span>
      {existe ? (
        <div className="cache-vias" style={enRenglones(vias.length)}>
          {vias.map((via) => (
            <Via key={via.via} via={via} {...calle} />
          ))}
        </div>
      ) : (
        <ConjuntoPorVenir vias={vias} />
      )}
    </div>
  );
}

/** La caché entera en pequeño: cada columna es un conjunto, y cada punto, un hueco para una línea. */
function PlanoDeLaCache({ plano: { columnas, filas, llenos } }: { readonly plano: Plano }) {
  const marca = (columna: number, fila: number): string => `M${columna + 0.15} ${fila + 0.15}h.7v.7h-.7z`;
  return (
    <svg className="cache-plano" viewBox={`0 0 ${columnas} ${filas}`} preserveAspectRatio="none" aria-hidden>
      <path
        d={Array.from({ length: columnas * filas }, (_, i) =>
          marca(i % columnas, Math.floor(i / columnas)),
        ).join('')}
      />
      <path data-llenos="" d={llenos.map(([columna, fila]) => marca(columna, fila)).join('')} />
    </svg>
  );
}

function Nivel({ nivel, ...calle }: DeCalle & { readonly nivel: NivelDibujado }) {
  const { regla, pieza } = calle;
  const { id, nombre, dentro, caben, contesta, conjuntos, plano, renglones } = nivel;
  const buscado = conjuntos.findIndex((conjunto) => conjunto.buscado);
  const ventana = useALaVista(`${buscado} ${dentro}`);
  const columna = columnaPedida(calle.calle, regla);
  const conRegla = nivel.nivel === 0 && regla.forma === 'tiras' && !calle.calle.estrecha;
  return (
    <div
      className="cache-nivel"
      data-nivel={nivel.nivel + 1}
      data-con-plano={puesto(plano !== null)}
      style={medidas({
        '--filas-a-la-vista': Math.min(renglones, nivel.nivel === 0 ? 2 : 1),
        '--parejas-a-la-vista': Math.min(Math.ceil(renglones / 2), nivel.nivel === 0 ? 2 : 1),
        '--filas': plano?.filas ?? 0,
      })}
      {...pieza(id)}
    >
      <p className="cache-titulo" data-regla={puesto(conRegla)}>
        <b>{conMayuscula(nombre)}</b>
        {conRegla ? (
          // Con las vías de dos en dos, la segunda lleva su propia regla.
          [false, true].map((otra) =>
            principiosDe(regla).map((byte, lugar) => (
              <i
                key={`${byte} ${otra}`}
                data-ahora={puesto(lugar === columna)}
                data-otra={puesto(otra)}
                aria-hidden={otra ? true : undefined}
              >
                {byte}
              </i>
            )),
          )
        ) : (
          <span>
            {contesta !== null && nivel.nivel > 0 && `${contesta} · `}
            {numeroEscrito(dentro)} de {calle.calle.estrecha ? numeroEscrito(caben) : contar(caben, 'línea')}
          </span>
        )}
      </p>
      {plano !== null && <PlanoDeLaCache plano={plano} />}
      <div className="cache-ventana banco__desliza" ref={ventana}>
        {conjuntos.map((conjunto) => (
          <Conjunto
            key={conjunto.conjunto}
            conjunto={conjunto}
            unico={conjuntos.length === 1 && plano === null}
            {...calle}
          />
        ))}
      </div>
    </div>
  );
}

// — Lo que va de camino ———————————————————————————————————————————————————————————————————————————

function LineaEnCamino({ linea, ...calle }: DeCalle & { readonly linea: EnCamino }) {
  const abierta = calle.calle.seAbren && linea.entera;
  return (
    <span className="cache-tira" data-sentido={linea.sentido} {...calle.pieza(linea.id)}>
      <span className="cache-etiqueta">
        {linea.sentido === 'sube' ? '↑' : '↓'}
        {linea.linea}
      </span>
      <Casillas pieza={calle.pieza} casillas={linea.casillas} de={abierta ? linea.id : null} />
    </span>
  );
}

function Camino(calle: DeCalle) {
  const { calle: suya, pieza } = calle;
  const lineas = lineasEnCamino(suya);
  const existe = suya.carril.datos.viajes.length > 0;
  return (
    <div className="cache-camino" {...(existe ? pieza(`${suya.prefijo}camino`) : {})}>
      {lineas.map((linea) => (
        <LineaEnCamino key={linea.id} linea={linea} {...calle} />
      ))}
      {existe && lineas.length === 0 && <span className="cache-nota">solo sube el dato</span>}
    </div>
  );
}

// — La memoria y la caché sin conjuntos ———————————————————————————————————————————————————————————

function Gemela({ calle, pieza }: Omit<DeCalle, 'regla'>) {
  const { lineas, caben } = gemelaDe(calle);
  const id = `${calle.prefijo}gemela`;
  return (
    <div className="cache-gemela" {...pieza(id)}>
      <p className="cache-titulo">
        <b>Sin conjuntos</b>
      </p>
      <div className="cache-huecos">
        {lineas.map(({ linea, pedida }) => (
          <span
            key={linea}
            className="cache-hueco"
            data-pedida={puesto(pedida)}
            {...pieza(`${id}/linea-${linea}`)}
          >
            {linea}
          </span>
        ))}
        {Array.from({ length: caben - lineas.length }, (_, lugar) => (
          <span key={`libre ${lugar}`} className="cache-hueco" data-libre="" aria-hidden />
        ))}
      </div>
    </div>
  );
}

type FormaDeMemoria = 'tiras' | 'fichas' | 'mapa';

function Linea({
  linea: { id, linea, pedida, copias, casillas },
  forma,
  ...calle
}: DeCalle & { readonly linea: LineaDeMemoria; readonly forma: FormaDeMemoria }) {
  const { pieza, calle: suya } = calle;
  return (
    <div
      className="cache-linea"
      data-ahora={puesto(pedida)}
      data-copias={copias.length === 0 ? undefined : copias.map((nivel) => nivel + 1).join(' ')}
      {...pieza(id)}
    >
      <span className="cache-etiqueta">{linea}</span>
      {forma === 'mapa' ? (
        <EnPequeno calle={suya} casillas={casillas} />
      ) : (
        <Casillas pieza={calle.pieza} casillas={casillas} de={suya.seAbren ? id : null} />
      )}
    </div>
  );
}

function Memoria({ relevo, ...calle }: DeCalle & { readonly relevo: string | null }) {
  const { calle: suya, regla, pieza } = calle;
  const bloques = memoriaDe(suya);
  const forma = regla.forma === 'fichas' ? 'fichas' : suya.seAbren && !suya.estrecha ? 'tiras' : 'mapa';
  const conNombres = forma === 'mapa' && bloques.length > 1;
  const pedidas = bloques.flatMap(({ lineas }) => lineas.filter(({ pedida }) => pedida));
  const ventana = useALaVista(pedidas.map(({ linea }) => linea).join(' '));
  return (
    <div
      className="cache-memoria"
      data-forma={forma}
      data-con-nombres={puesto(conNombres)}
      {...pieza(`${suya.prefijo}memoria`)}
    >
      <p className="cache-titulo">
        <b>Memoria</b> <span>{relevo}</span>
      </p>
      {conNombres && (
        <p className="cache-nombres" data-bloques={bloques.length}>
          {bloques.map(({ nombre }) => (
            <i key={nombre}>{nombre}</i>
          ))}
        </p>
      )}
      <div
        className="cache-ventana banco__desliza"
        ref={ventana}
        data-bloques={forma === 'mapa' ? bloques.length : 1}
      >
        {bloques.map(({ nombre, lineas }) => (
          <div key={nombre} className="cache-bloque">
            {lineas.map((linea) => (
              <Linea key={linea.linea} linea={linea} forma={forma} {...calle} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Con dos vías o más, y si hay ancho, van de dos en dos: cada renglón es un conjunto, y cada mitad, una vía. */
const vanEnParejas = ({ estrecha, configurado: { cache } }: Calle, { forma }: Regla): boolean =>
  forma === 'tiras' && !estrecha && cache.niveles.every(({ vias }) => vias > 1);

// — La lámina —————————————————————————————————————————————————————————————————————————————————————

function CalleDibujada({
  calle,
  relevo,
  conCamino,
  conGemela,
  medio,
  pieza,
}: Repartir &
  Pick<Props, 'medio'> & {
    readonly calle: Calle;
    readonly relevo: string | null;
    readonly conCamino: boolean;
    readonly conGemela: boolean;
  }) {
  const regla = reglaDe(calle);
  const [primero, ...demas] = nivelesDe(calle);
  const comun = { calle, regla, pieza };
  const anchos: Medidas = {
    '--casillas': regla.columnas,
    '--pisos': regla.renglones,
    '--niveles': demas.length + 1,
  };
  return (
    <div
      className="cache-calle"
      data-forma={regla.forma}
      data-estrecha={puesto(calle.estrecha)}
      data-parejas={puesto(vanEnParejas(calle, regla))}
      data-sin-conjuntos={puesto(calle.configurado.cache.niveles.every((nivel) => conjuntosDe(nivel) === 1))}
      style={anchos}
    >
      <div className="cache-arriba">
        <Programa calle={calle} medio={medio} pieza={pieza} />
        <Nucleo calle={calle} pieza={pieza} />
      </div>
      <Direccion calle={calle} pieza={pieza} />
      {primero !== undefined && <Nivel nivel={primero} {...comun} />}
      {conCamino && <Camino {...comun} />}
      {demas.map((nivel) => (
        <Nivel key={nivel.nivel} nivel={nivel} {...comun} />
      ))}
      <div className="cache-abajo" data-con-gemela={puesto(conGemela)}>
        {conGemela && <Gemela calle={calle} pieza={pieza} />}
        <Memoria relevo={relevo} {...comun} />
      </div>
      {!calle.estrecha && (
        <ul className="cache-clave">
          {claveDe(calle).map(([signo, dice]) => (
            <li key={signo} data-signo={signo}>
              {dice}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Con varios programas, por dónde va cada uno. El reloj es el mismo para todos. */
function Carrera({ calles, pieza }: Repartir & { readonly calles: readonly Calle[] }) {
  return (
    <div className="cache-carrera">
      {calles.map((calle) => {
        const { configurado, carril, prefijo } = calle;
        const fallos = carril.marcas.filter((marca) => marca !== 'acierto').length;
        return (
          <div key={prefijo} className="cache-corredor" {...pieza(prefijo.slice(0, -1))}>
            <b>{configurado.nombre}</b>
            <Accesos calle={calle} />
            <span>{contar(fallos, 'fallo')}</span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Las cachés de todos los programas. Si caben, una al lado de otra. En una página pequeña se ve una y las demás se
 * pasan de lado, y al tocar a quien corre arriba se pasa a la suya.
 */
function Calles({ cuantas, pieza, children }: Repartir & PropsWithChildren<{ readonly cuantas: number }>) {
  const ventana = useRef<HTMLDivElement>(null);
  const elegida = Array.from({ length: cuantas }, (_, indice) => pieza(`carril-${indice + 1}`)).findIndex(
    (una) => una['data-elegida'] !== undefined,
  );
  useEfectoDeDibujo(() => {
    const caja = ventana.current;
    const suya = caja?.children.item(elegida) ?? null;
    if (caja === null || suya === null) return;
    caja.scrollLeft += suya.getBoundingClientRect().left - caja.getBoundingClientRect().left;
  }, [elegida]);
  return (
    <div className="cache-calles banco__desliza" ref={ventana}>
      {children}
    </div>
  );
}

/** Los renglones del programa que no caben en una calle estrecha se leen al tocar el programa. */
const guardadaEn = (id: IdPieza, estado: Props['estado']): IdPieza | null => {
  const [, programa, renglon] = /^(carril-\d+\/programa)\/linea-(\d+)$/u.exec(id) ?? [];
  const calle = callesDe(estado, null).find(({ prefijo }) => `${prefijo}programa` === programa);
  if (programa === undefined || calle === undefined) return null;
  return codigoALaVista(calle, false).some(({ linea }) => linea + 1 === Number(renglon)) ? null : programa;
};

/** La usa también `ins-simulador-de-cache`, que lleva el mismo motor con otras cachés. */
export function Vista({ estado, anterior, sucesos, pieza, medio }: Props) {
  const calles = callesDe(estado, anterior);
  const { ritmo, gemela } = estado.configuracion;
  const dibujadas = calles.map((calle, indice) => (
    <CalleDibujada
      key={calle.prefijo}
      calle={calle}
      relevo={relevoDe(calle, sucesos, indice)}
      conCamino={ritmo === 'movimiento'}
      conGemela={gemela}
      medio={medio}
      pieza={pieza}
    />
  ));
  if (calles.length === 1) {
    return (
      <div className="cache" data-medio={medio}>
        {dibujadas}
      </div>
    );
  }
  return (
    <div className="cache" data-varias="" data-medio={medio}>
      <Carrera calles={calles} pieza={pieza} />
      <Calles pieza={pieza} cuantas={calles.length}>
        {dibujadas}
      </Calles>
    </div>
  );
}

export default registrarVista(mesaDeCache, { Vista, viajes, ajustes, acciones, guardadaEn });
