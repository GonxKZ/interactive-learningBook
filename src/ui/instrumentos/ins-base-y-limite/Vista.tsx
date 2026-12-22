/**
 * Lo que ve un programa es una tira de papel que empieza en cero. Según el reparto va entera o cortada en tres o en
 * doce, y de cada trozo cuelga una etiqueta que dice en qué sitio de la RAM está pegado. Debajo, la RAM, que se lee
 * por renglones, como el texto.
 */
import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { Acceso, Accion, Estado, Suceso } from '#dominio/instrumentos/ins-base-y-limite/estado.ts';
import {
  idDelTrozo,
  idDeTabla,
  idDeZona,
  idEnLaTabla,
} from '#dominio/instrumentos/ins-base-y-limite/identificadores.ts';
import { mesaDeRepartos } from '#dominio/instrumentos/ins-base-y-limite/instrumento.ts';
import {
  ESPACIO,
  huecos,
  KIB,
  LINEAS,
  MEMORIA,
  PAGINA,
  SISTEMA,
  tramosDe,
  TRAMO,
  TRAMOS,
} from '#dominio/instrumentos/ins-base-y-limite/reparto.ts';
import type {
  Esquema,
  NombreDeTramo,
  Programa,
  Zona,
} from '#dominio/instrumentos/ins-base-y-limite/reparto.ts';
import { kib } from '#dominio/instrumentos/ins-base-y-limite/textos.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import {
  abreviar,
  direccionDelPaso,
  enLaTira,
  PAPELES,
  PARTE_SUYA,
  partir,
  PASOS_DE_LA_TIRA,
  pasoDeLaDireccion,
  RENGLON,
  renglonesDe,
  usadasDe,
  usadasDeLaPagina,
  usadoEn,
} from './geometria.ts';
import type { Intervalo, Papel, Pedazo } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDeRepartos>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const NOMBRE: Readonly<Record<NombreDeTramo, string>> = { codigo: 'código', monton: 'montón', pila: 'pila' };
const zonasDe = ({ zonas }: Estado, id: string): readonly Zona[] =>
  zonas.filter(({ programa }) => programa === id);

/** El programa que se mira: el que ha elegido el lector y, si no ha elegido, el que está haciendo algo. */
function aLaVista(estado: Estado, pieza: Props['pieza']): Programa | undefined {
  const { programas, tarea, acceso, zonas } = estado;
  const elegido = programas.find(({ id }) => {
    const suyas = zonasDe(estado, id);
    const deLaTabla =
      suyas.length === 0
        ? []
        : [
            idDeTabla(id),
            ...['base', 'limite', ...TRAMOS].map((parte) => idEnLaTabla(id, parte)),
            ...Array.from({ length: LINEAS }, (_, pagina) => idEnLaTabla(id, pagina)),
          ];
    return [id, ...TRAMOS.map((nombre) => `${id}/ve-${nombre}`), ...suyas.map(idDeZona), ...deLaTabla].some(
      (una) => pieza(una)['data-elegida'] === '',
    );
  });
  const activo = tarea?.tipo === 'cargar' ? tarea.programa : (acceso?.programa ?? zonas.at(-1)?.programa);
  return elegido ?? programas.find(({ id }) => id === activo) ?? programas[0];
}

/** El papel de cada programa lleva su trama, para reconocerlo aunque no quepa su nombre. */
const tramaDe = ({ programas }: Estado, id: string): number =>
  programas.findIndex((programa) => programa.id === id);

// — Los programas ————————————————————————————————————————————————————————————

function Programas({ estado, pieza, mirado }: Pick<Props, 'estado' | 'pieza'> & { readonly mirado: string }) {
  return (
    <div className="reparto__programas">
      {estado.programas.map(({ id }) => {
        const dentro = zonasDe(estado, id).length > 0;
        const comoEsta = dentro ? 'dentro' : estado.rechazados.includes(id) ? 'no-cabe' : 'fuera';
        return (
          <span
            key={id}
            className="reparto__programa"
            data-esta={comoEsta}
            data-mirado={id === mirado ? '' : undefined}
            {...pieza(id)}
          >
            <i className="reparto__trama" data-raya={tramaDe(estado, id)} />
            {id}
          </span>
        );
      })}
    </div>
  );
}

// — Lo que ve uno ————————————————————————————————————————————————————————————

/** Con una pila más pequeña, su nombre no cabe dentro y va delante. */
const SITIO_DEL_NOMBRE = 8 * KIB;

const puesto = (desde: number, mide: number): Medidas => ({
  '--desde': desde / ESPACIO,
  '--mide': mide / ESPACIO,
});

function Tira({
  estado,
  pieza,
  programa,
}: Pick<Props, 'estado' | 'pieza'> & { readonly programa: Programa }) {
  const { acceso } = estado;
  const { id } = programa;
  return (
    <div className="reparto__tira" data-esquema={estado.esquema}>
      <div className="reparto__suya">
        {tramosDe(programa).map(({ nombre, desde, tamano }) => (
          <span
            key={nombre}
            className="reparto__tramo"
            data-tramo={nombre}
            data-con-sitio={tamano >= SITIO_DEL_NOMBRE ? '' : undefined}
            style={puesto(desde, tamano)}
            {...pieza(`${id}/ve-${nombre}`)}
          >
            <i className="reparto__trama" data-raya={tramaDe(estado, id)} />
            <small>{NOMBRE[nombre]}</small>
          </span>
        ))}
      </div>
      <span className="reparto__ajena" aria-hidden="true" />
      {acceso?.programa === id && (
        <Alfiler
          mal={acceso.fase === 'excepcion'}
          sitio={{ '--sitio': enLaTira(acceso.direccion) }}
          donde="tira"
        />
      )}
    </div>
  );
}

/** Un alfiler clavado en el byte. Si no se puede llegar a él, lleva un aspa. */
function Alfiler({
  mal,
  sitio,
  donde,
}: {
  readonly mal: boolean;
  readonly sitio: Medidas;
  readonly donde: 'tira' | 'ram';
}) {
  return (
    <svg className="reparto__alfiler" data-en={donde} viewBox="0 0 16 32" style={sitio} aria-hidden="true">
      <path d="M8 9V31" />
      <circle cx="8" cy="6" r="4.6" />
      {mal && <path className="reparto__aspa" d="M4 2 12 10M12 2 4 10" />}
    </svg>
  );
}

/** Lo que se le puede pedir desde fuera: una dirección, que entre, que se vaya o que se mude. */
function Mandos({
  estado,
  actuar,
  programa,
}: Pick<Props, 'estado' | 'actuar'> & { readonly programa: Programa }) {
  const { id } = programa;
  const pedida = estado.acceso?.programa === id ? estado.acceso.direccion : TRAMO + 100;
  const [mano, ponerMano] = useState<{ readonly de: string; readonly paso: number } | null>(null);
  const clave = `${id} ${pedida}`;
  const paso = mano?.de === clave ? mano.paso : Math.round(pasoDeLaDireccion(pedida));
  const direccion = mano?.de === clave ? direccionDelPaso(paso) : pedida;
  const dentro = zonasDe(estado, id).length > 0;
  const parado = actuar === null || estado.tarea !== null;
  const boton = (texto: string, accion: Parameters<NonNullable<Props['actuar']>>[0]): ReactNode => (
    <button
      type="button"
      className="toque"
      disabled={parado}
      onClick={() => {
        actuar?.(accion);
      }}
    >
      {texto}
    </button>
  );
  return (
    <>
      <p className="reparto__mandos">
        <span>El {id}:</span>
        {dentro ? (
          <>
            {boton(`lee la ${numeroEscrito(direccion)}`, {
              tipo: 'acceder',
              programa: id,
              direccion,
              operacion: 'leer',
            })}
            {boton('escribe en ella', { tipo: 'acceder', programa: id, direccion, operacion: 'escribir' })}
            {estado.esquema === 'entero' && boton('múdalo', { tipo: 'mudar', programa: id })}
            {boton('que termine', { tipo: 'descargar', programa: id })}
          </>
        ) : (
          boton('cárgalo', { tipo: 'cargar', programa: id })
        )}
      </p>
      <input
        className="reparto__mando"
        type="range"
        min={0}
        max={PASOS_DE_LA_TIRA}
        value={paso}
        disabled={parado || !dentro}
        aria-label={`Dirección que pide el ${id}`}
        aria-valuetext={numeroEscrito(direccion)}
        onChange={({ currentTarget }) => {
          ponerMano({ de: clave, paso: Number(currentTarget.value) });
        }}
      />
    </>
  );
}

// — Las etiquetas: la base y el límite, los segmentos o la tabla de páginas ————————————————

function Gancho({
  de,
  zona,
  relacion,
}: Pick<Props, 'relacion'> & { readonly de: string; readonly zona: Zona }) {
  return (
    <svg className="reparto__gancho" viewBox="0 0 12 10" aria-hidden="true">
      <path d="M6 0.5V8M2.6 5.2C4 6 5.2 7.2 6 8.8 6.8 7.2 8 6 9.4 5.2" {...relacion(de, idDeZona(zona))} />
    </svg>
  );
}

function EtiquetaEntera({ estado, pieza, relacion, id }: DeTabla) {
  const [zona] = zonasDe(estado, id);
  if (zona === undefined) return <span className="reparto__etiqueta" data-vacia="" />;
  return (
    <span className="reparto__etiqueta">
      <span {...pieza(idEnLaTabla(id, 'base'))}>
        base <b data-valor>{numeroEscrito(zona.base)}</b>
      </span>
      <span data-tachado={estado.conLimite ? undefined : ''} {...pieza(idEnLaTabla(id, 'limite'))}>
        límite <b data-valor>{numeroEscrito(zona.tamano)}</b>
      </span>
      <Gancho de={idEnLaTabla(id, 'base')} zona={zona} relacion={relacion} />
    </span>
  );
}

type DeTabla = Pick<Props, 'estado' | 'pieza' | 'relacion'> & { readonly id: string };

function EtiquetasDeSegmento({ estado, pieza, relacion, id }: DeTabla) {
  const suyas = zonasDe(estado, id);
  return TRAMOS.map((nombre) => {
    const zona = suyas.find(({ tramo }) => tramo === nombre);
    const cual = idEnLaTabla(id, nombre);
    if (suyas.length === 0) return <span key={nombre} className="reparto__etiqueta" data-vacia="" />;
    return (
      <span
        key={nombre}
        className="reparto__etiqueta"
        data-vacia={zona === undefined ? '' : undefined}
        {...pieza(cual)}
      >
        {zona !== undefined && (
          <>
            <span>
              base <b data-valor>{numeroEscrito(zona.base)}</b>
            </span>{' '}
            <span>
              límite <b data-valor>{numeroEscrito(zona.tamano)}</b>
            </span>
            <Gancho de={cual} zona={zona} relacion={relacion} />
          </>
        )}
      </span>
    );
  });
}

function TablaDePaginas({ estado, pieza, relacion, id }: DeTabla) {
  const suyas = zonasDe(estado, id);
  return Array.from({ length: LINEAS }, (_, pagina) => {
    const zona = suyas.find((una) => una.pagina === pagina);
    const cual = idEnLaTabla(id, pagina);
    return (
      <span
        key={pagina}
        className="reparto__etiqueta"
        data-vacia={zona === undefined ? '' : undefined}
        {...(suyas.length === 0 ? {} : pieza(cual))}
      >
        <small>{pagina}</small>
        {zona === undefined ? (
          suyas.length > 0 && <span>–</span>
        ) : (
          <>
            <b data-valor>{zona.base / PAGINA}</b>
            <Gancho de={cual} zona={zona} relacion={relacion} />
          </>
        )}
      </span>
    );
  });
}

const ETIQUETAS: Readonly<Record<Esquema, (props: DeTabla) => ReactNode>> = {
  entero: EtiquetaEntera,
  segmentos: EtiquetasDeSegmento,
  paginas: TablaDePaginas,
};

function Etiquetas(props: DeTabla) {
  const { estado, pieza, id } = props;
  const Suyas = ETIQUETAS[estado.esquema];
  const dentro = zonasDe(estado, id).length > 0;
  return (
    <div
      className="reparto__etiquetas"
      data-esquema={estado.esquema}
      {...(dentro ? { ...pieza(idDeTabla(id)), role: 'group' } : {})}
    >
      <Suyas {...props} />
      {!dentro && <em className="reparto__sinSitio">sin sitio en la RAM</em>}
    </div>
  );
}

// — La cuenta que hace el procesador ————————————————————————————————————————————————

/** Un número de la cuenta con su nombre debajo. Lo que aún no se ha calculado deja su hueco. */
function Cifra({
  valor,
  nombre,
  visto = true,
}: {
  readonly valor: string;
  readonly nombre: string;
  readonly visto?: boolean;
}) {
  return (
    <span className="reparto__cifra" data-por-hacer={visto ? undefined : ''}>
      <b data-valor>{valor}</b>
      <small>{nombre}</small>
    </span>
  );
}

function Marca({ bien }: { readonly bien: boolean | null }) {
  return (
    <svg
      className="reparto__marca"
      viewBox="0 0 16 16"
      data-vista={bien === null ? undefined : ''}
      role={bien === null ? undefined : 'img'}
      aria-hidden={bien === null ? true : undefined}
      aria-label={bien === null ? undefined : bien ? 'sí' : 'no'}
    >
      <path
        d={
          bien === false
            ? 'M3 3.2C6.2 6 9.6 9.4 13 13.2M12.8 2.6C9.8 6.4 6.6 9.8 3 13'
            : 'M2.4 8.6C4 9.8 5.4 11.4 6.4 13.2 8 9 10.4 5.4 13.8 2.6'
        }
      />
    </svg>
  );
}

/** Lo que se compara y lo que se suma, según el reparto. */
function enCifras(acceso: Acceso, { esquema, conLimite }: Estado) {
  const { direccion, desplazamiento, base, limite, trozo } = acceso;
  const escrita = numeroEscrito(desplazamiento);
  const suBase = base === null ? '' : numeroEscrito(base);
  switch (esquema) {
    case 'entero':
      return {
        elige: null,
        compara: conLimite ? ([escrita, '<', numeroEscrito(limite ?? 0), 'límite'] as const) : null,
        suma: [suBase, '+', escrita, 'base'] as const,
      };
    case 'segmentos': {
      const nombre = typeof trozo === 'string' && trozo !== 'espacio' ? NOMBRE[trozo] : 'ninguno';
      const deLaPila = trozo === 'pila';
      return {
        elige: [nombre, 'segmento'] as const,
        compara: [
          escrita,
          deLaPila ? '≤' : '<',
          limite === null ? '–' : numeroEscrito(limite),
          'límite',
        ] as const,
        suma: deLaPila
          ? ([numeroEscrito((base ?? 0) + (limite ?? 0)), '−', escrita, 'su final'] as const)
          : ([suBase, '+', escrita, 'base'] as const),
      };
    }
    case 'paginas':
      return {
        elige: [numeroEscrito(Math.floor(direccion / PAGINA)), 'página'] as const,
        compara: null,
        suma: [
          base === null ? '–' : `${numeroEscrito(base / PAGINA)} × 4096`,
          '+',
          escrita,
          'marco',
        ] as const,
      };
  }
}

const ORDEN = ['elegir', 'comprobar', 'sumar', 'hecho'] as const;
const PIDE = { leer: 'lee la', escribir: 'escribe en la', ejecutar: 'ejecuta la' } as const;

function Cuenta({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { acceso, esquema } = estado;
  if (acceso === null) {
    return (
      <div className="reparto__cuenta" {...pieza('mmu')}>
        <p className="reparto__pide">La MMU espera una dirección.</p>
      </div>
    );
  }
  const { fase, fallo, fisica, programa, operacion, direccion } = acceso;
  const { elige, compara, suma } = enCifras(acceso, estado);
  const va = fase === 'excepcion' ? (fallo === 'fuera-de-la-ram' ? 3 : 1) : ORDEN.indexOf(fase);
  const pasa = fase === 'excepcion' ? fallo === 'fuera-de-la-ram' : va >= 2 ? true : null;
  const falla = fase === 'excepcion' && fallo !== 'fuera-de-la-ram';
  return (
    <div className="reparto__cuenta" {...pieza('mmu')} role="group">
      <p className="reparto__pide" {...pieza('acceso')}>
        El {programa} {PIDE[operacion]} <b data-valor>{numeroEscrito(direccion)}</b>
      </p>
      <p className="reparto__operacion">
        {elige !== null && (
          <span className="reparto__grupo">
            <Cifra valor={elige[0]} nombre={elige[1]} visto={va >= 1} />
            {compara === null && <Marca bien={falla ? false : pasa} />}
          </span>
        )}
        {compara !== null && (
          <span className="reparto__grupo">
            <Cifra
              valor={compara[0]}
              nombre={esquema === 'entero' ? 'dirección' : 'dentro'}
              visto={va >= 1 || esquema === 'entero'}
            />
            <span>{compara[1]}</span>
            <Cifra valor={compara[2]} nombre={compara[3]} visto={va >= 1} />
            <Marca bien={falla ? false : pasa} />
          </span>
        )}
        <span className="reparto__grupo" data-tachado={falla ? '' : undefined}>
          <Cifra valor={suma[0]} nombre={suma[3]} visto={va >= 2} />
          <span>{suma[1]}</span>
          <Cifra valor={suma[2]} nombre={esquema === 'entero' ? 'dirección' : 'dentro'} visto={va >= 2} />
          <span>=</span>
          <Cifra
            valor={fisica === null ? (falla ? 'nada' : 'fuera') : numeroEscrito(fisica)}
            nombre="física"
            visto={va >= 3 || falla}
          />
        </span>
      </p>
    </div>
  );
}

// — La RAM ————————————————————————————————————————————————————————————————————

const LETRA: Readonly<Record<Papel, string>> = { ancho: 'a', estrecho: 'e' };
const tanto = (parte: number): string => `${parte * 100}%`;

/** Dónde va una pieza de la RAM: el primero de sus pedazos, en los dos papeles. */
function sitioDe(suyo: Intervalo): Medidas {
  const medidas: Record<`--${string}`, number> = {};
  for (const papel of PAPELES) {
    const [primero] = partir(suyo, papel);
    if (primero === undefined) continue;
    medidas[`--x${LETRA[papel]}`] = primero.desde;
    medidas[`--w${LETRA[papel]}`] = primero.hasta - primero.desde;
    medidas[`--r${LETRA[papel]}`] = primero.renglon;
  }
  return medidas;
}

function EnUnPapel({
  papel,
  suyo,
  usadas,
  trama,
  children,
}: {
  readonly papel: Papel;
  readonly suyo: Intervalo;
  readonly usadas: readonly Intervalo[];
  readonly trama: number | undefined;
  readonly children: ReactNode;
}) {
  const pedazos = partir(suyo, papel);
  const [primero] = pedazos;
  if (primero === undefined) return null;
  const ancho = primero.hasta - primero.desde;
  // Los pedazos se colocan respecto al primero, que es el que hace de pieza.
  const colocado = ({ renglon, desde, hasta }: Pedazo): Medidas => ({
    insetInlineStart: tanto((desde - primero.desde) / ancho),
    inlineSize: tanto((hasta - desde) / ancho),
    '--baja': renglon - primero.renglon,
  });
  return pedazos.map((pedazo, lugar) => (
    <span
      key={pedazo.renglon}
      className="reparto__pedazo"
      data-papel={papel}
      data-viene={pedazo.viene ? '' : undefined}
      data-sigue={pedazo.sigue ? '' : undefined}
      style={colocado(pedazo)}
    >
      {usadoEn(pedazo, usadas, papel).map(({ desde, hasta }) => (
        <i
          key={desde}
          className="reparto__trama"
          data-raya={trama}
          style={{ insetInlineStart: tanto(desde), inlineSize: tanto(hasta - desde) }}
        />
      ))}
      {lugar === 0 && children}
    </span>
  ));
}

function EnLaRam({
  suyo,
  usadas = [],
  trama,
  clase,
  atributos,
  children,
}: {
  readonly suyo: Intervalo;
  readonly usadas?: readonly Intervalo[];
  readonly trama?: number;
  readonly clase: 'zona' | 'hueco' | 'sistema';
  readonly atributos: ReturnType<Props['pieza']>;
  readonly children: ReactNode;
}) {
  return (
    <span className="reparto__enLaRam" data-clase={clase} style={sitioDe(suyo)} {...atributos}>
      {PAPELES.map((papel) => (
        <EnUnPapel key={papel} papel={papel} suyo={suyo} usadas={usadas} trama={trama}>
          {children}
        </EnUnPapel>
      ))}
    </span>
  );
}

function Rotulo({ zona, nombres }: { readonly zona: Zona; readonly nombres: readonly string[] }) {
  const { programa, tramo, pagina } = zona;
  const corto = abreviar(nombres, programa);
  if (pagina !== null) {
    return (
      <small className="reparto__pagina">
        {corto}
        <br />
        {pagina}
      </small>
    );
  }
  return (
    <>
      <small className="reparto__largo">
        {tramo === 'espacio' ? programa : `${programa}, ${NOMBRE[tramo]}`}
      </small>
      <small className="reparto__corto">{corto}</small>
    </>
  );
}

const enElRenglon = (renglon: number): Medidas => ({ '--baja': renglon });

function Ram({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { zonas, programas, acceso } = estado;
  const nombres = programas.map(({ id }) => id);
  return (
    <div className="reparto__ram" {...pieza('ram')} role="group">
      {PAPELES.map((papel) =>
        Array.from({ length: renglonesDe(papel) }, (_, renglon) => (
          <small
            key={`${papel} ${renglon}`}
            className="reparto__cota"
            data-papel={papel}
            style={enElRenglon(renglon)}
          >
            {numeroEscrito((renglon * RENGLON[papel]) / KIB)}
          </small>
        )),
      )}
      <div className="reparto__renglones">
        <EnLaRam suyo={{ desde: 0, hasta: SISTEMA }} clase="sistema" atributos={pieza('sistema')}>
          <small className="reparto__largo">el sistema operativo</small>
        </EnLaRam>
        {huecos(zonas).map(({ base, tamano }) => (
          <EnLaRam
            key={`hueco ${base}`}
            suyo={{ desde: base, hasta: base + tamano }}
            clase="hueco"
            atributos={pieza(`hueco-${base / KIB}`)}
          >
            <small className="reparto__largo">{kib(tamano)} libres</small>
            <small className="reparto__corto">{numeroEscrito(tamano / KIB)}</small>
          </EnLaRam>
        ))}
        {zonas.map((zona) => {
          const { base, tamano, pagina } = zona;
          const suyo = programas.find(({ id }) => id === zona.programa);
          if (suyo === undefined) return null;
          return (
            <EnLaRam
              key={idDeZona(zona)}
              suyo={{ desde: base, hasta: base + tamano }}
              usadas={pagina === null ? usadasDe(zona, suyo) : [usadasDeLaPagina(zona, suyo, pagina, PAGINA)]}
              trama={tramaDe(estado, zona.programa)}
              clase="zona"
              atributos={pieza(idDeZona(zona))}
            >
              <Rotulo zona={zona} nombres={nombres} />
            </EnLaRam>
          );
        })}
        {acceso?.fase === 'hecho' && acceso.fisica !== null && (
          <Alfiler
            mal={acceso.cae !== acceso.programa}
            sitio={sitioDe({ desde: acceso.fisica, hasta: Math.min(MEMORIA, acceso.fisica + 1) })}
            donde="ram"
          />
        )}
      </div>
    </div>
  );
}

// — Todo junto ————————————————————————————————————————————————————————————————

/** Los programas que caben en un par de renglones. */
const POCOS = 5;
const ESCALA: Medidas = { '--parte-suya': PARTE_SUYA };

const COMPARADAS: ReadonlySet<string> = new Set(
  mesaDeRepartos.escenarios.filter((escena) => 'comparar' in escena).map(({ id }) => id),
);

function Vista(props: Props) {
  const { estado, configuracion, escena, pieza, relacion, actuar, medio } = props;
  const programa = aLaVista(estado, pieza);
  if (programa === undefined) return null;
  // Con dos historias a la vez, lo que se hiciera en una dejaría de poderse comparar con la otra.
  const conMandos = medio === 'pantalla' && !COMPARADAS.has(escena);
  const conCuenta = conMandos || configuracion.guion.some(({ tipo }) => tipo === 'acceder');
  return (
    <div
      className="reparto"
      data-con={conMandos ? 'mandos' : conCuenta ? 'cuenta' : undefined}
      data-muchos={estado.programas.length > POCOS ? '' : undefined}
      style={ESCALA}
    >
      <Programas estado={estado} pieza={pieza} mirado={programa.id} />
      {conMandos && <Mandos estado={estado} actuar={actuar} programa={programa} />}
      <Tira estado={estado} pieza={pieza} programa={programa} />
      <Etiquetas estado={estado} pieza={pieza} relacion={relacion} id={programa.id} />
      {conCuenta && <Cuenta estado={estado} pieza={pieza} />}
      <Ram estado={estado} pieza={pieza} />
    </div>
  );
}

const ESQUEMAS = {
  entero: 'Una base y un límite por programa',
  segmentos: 'Un segmento por cada trozo',
  paginas: 'Páginas de 4 KiB',
} as const satisfies Readonly<Record<Esquema, string>>;
const esEsquema = (valor: string): valor is Esquema => valor in ESQUEMAS;

const JUNTAR: Accion = { tipo: 'compactar' };

/** Qué número va de dónde a dónde: la petición, el límite que se compara, la base que se suma y la dirección que sale. */
function viajesDe(suceso: Suceso): readonly Viaje[] {
  switch (suceso.tipo) {
    case 'coloca': {
      const { programa, tramo, paginas, tamano } = suceso;
      const suyas = paginas.length === 0 ? [null] : paginas;
      return suyas.map((pagina) => ({
        desde: programa,
        hacia: idDeZona({ programa, tramo, pagina }),
        que: pagina === null ? kib(tamano) : `página ${pagina}`,
      }));
    }
    case 'pide':
      return [{ desde: suceso.programa, hacia: 'acceso', que: numeroEscrito(suceso.direccion) }];
    case 'pasa': {
      const { programa, trozo, limite } = suceso;
      if (trozo === null || typeof trozo === 'number') return [];
      return [
        {
          desde: idEnLaTabla(programa, trozo === 'espacio' ? 'limite' : trozo),
          hacia: 'mmu',
          que: numeroEscrito(limite),
        },
      ];
    }
    case 'llega': {
      const { programa, trozo, base, fisica, cae } = suceso;
      if (trozo === null) return [];
      const destino = cae === null ? 'ram' : cae === 'sistema' ? cae : idDelTrozo(cae, trozo);
      return [
        {
          desde: idEnLaTabla(programa, trozo === 'espacio' ? 'base' : trozo),
          hacia: 'mmu',
          que: typeof trozo === 'number' ? `marco ${numeroEscrito(base / PAGINA)}` : numeroEscrito(base),
          tramo: [0, 0.45],
        },
        { desde: 'mmu', hacia: destino, que: numeroEscrito(fisica), tramo: [0.45, 1] },
      ];
    }
    // Aquí no viaja ningún número: se mira, se mueve el papel o no pasa nada.
    case 'elige':
    case 'excepcion':
    case 'empieza':
    case 'cargado':
    case 'no-cabe':
    case 'faltan-marcos':
    case 'descarga':
    case 'muda':
    case 'baja':
    case 'compactado':
    case 'no-procede':
      return [];
  }
}

export default registrarVista(mesaDeRepartos, {
  Vista,
  viajes: ({ sucesos }) => sucesos.flatMap(viajesDe),
  ajustables: ['libre'],
  ajustes: [
    {
      clase: 'elegir',
      id: 'esquema',
      rotulo: 'La memoria se reparte así',
      opciones: Object.entries(ESQUEMAS).map(([valor, rotulo]) => ({ valor, rotulo })),
      leer: ({ esquema }) => esquema,
      poner: (configuracion, valor) =>
        esEsquema(valor) ? { ...configuracion, esquema: valor } : configuracion,
    },
    {
      clase: 'activar',
      id: 'con-limite',
      rotulo: 'El procesador compara con el límite',
      disponible: ({ esquema }) => esquema === 'entero',
      leer: ({ conLimite }) => conLimite,
      poner: (configuracion, conLimite) => ({ ...configuracion, conLimite }),
    },
  ],
  acciones: ({ esquema, tarea }) => (esquema === 'paginas' || tarea !== null ? [] : [JUNTAR]),
});
