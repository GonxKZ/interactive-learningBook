/**
 * El disco entero, con sus 64 bloques cerrados. Quien lee es el núcleo: abre uno, mira lo que lleva dentro y con eso
 * decide el siguiente. Lo que va averiguando se apunta en el camino, que sube y baja de los nombres a los bloques.
 */
import { Fragment } from 'react';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import {
  bloqueOcupado,
  entradasDelBloque,
  estaEnUso,
  inodoDelDisco,
  leerSuperbloque,
  papelDelBloque,
} from '#dominio/instrumentos/comun-discos/ext2.ts';
import type { Inodo, Papel } from '#dominio/instrumentos/comun-discos/ext2.ts';
import { BLOQUES_DEL_DISCO, BYTES_DE_UN_BLOQUE } from '#dominio/instrumentos/comun-discos/disco.ts';
import type { NombreDeDisco } from '#dominio/instrumentos/comun-discos/disco.ts';
import { cuenta } from '#dominio/instrumentos/comun-discos/numeros.ts';
import { escalonesDe } from '#dominio/instrumentos/ins-del-nombre-al-byte/camino.ts';
import type { Accion, Contenido, Estado } from '#dominio/instrumentos/ins-del-nombre-al-byte/camino.ts';
import { instrumento } from '#dominio/instrumentos/ins-del-nombre-al-byte/instrumento.ts';
import { examinar, letra } from '#dominio/instrumentos/ins-del-nombre-al-byte/piezas.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { Marcado } from '../../texto/Marcado.tsx';
import { bloqueDelInodo, bloqueQueSeSabe, inodoALaVista, leerRuta, principioDe } from './geometria.ts';

type Props = PropsDeVista<typeof instrumento>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

const BLOQUES = Array.from({ length: BLOQUES_DEL_DISCO }, (_, numero) => numero);

const valorDe = (estado: Estado, id: string): string => examinar(estado, id)?.valor ?? '';

/** Una flecha del tamaño de la letra: lleva dentro la relación que dibuja. */
const Flecha = ({
  desde,
  hacia,
  relacion,
}: Pick<Props, 'relacion'> & Readonly<Record<'desde' | 'hacia', string>>) => (
  <svg className="nombre__flecha" viewBox="0 0 12 8" aria-hidden="true">
    <path d="M0 4H11M7.5 1L11 4 7.5 7" {...relacion(desde, hacia)} />
  </svg>
);

// — El núcleo y el camino ————————————————————————————————————————————————————————————————————————

function Nucleo({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { lecturas, enMemoria } = estado;
  return (
    <div
      className="nombre__nucleo"
      data-ha-acabado={estado.necesita === null ? '' : undefined}
      {...pieza('nucleo')}
    >
      <span className="nombre__busca" data-valor>
        <Marcado texto={valorDe(estado, 'nucleo')} />
      </span>
      <span className="nombre__cuentas">
        {cuenta(lecturas, 'viaje', 'viajes')} al disco, {enMemoria.length} en la memoria
      </span>
    </div>
  );
}

function loQueLleva(contenido: Contenido): string {
  switch (contenido.clase) {
    case 'por-mirar':
      return '?';
    case 'bloque':
      return `bloque ${contenido.bloque}`;
    case 'ruta':
      return 'una ruta';
    case 'no-es-directorio':
      return 'no es un directorio';
  }
}

function Camino({ estado, pieza, relacion }: Pick<Props, 'estado' | 'pieza' | 'relacion'>) {
  const escalones = escalonesDe(estado);
  const ultimo = escalones.findLastIndex(({ inodo }) => inodo !== null);
  return (
    <div className="nombre__camino banco__desliza" {...pieza('camino')}>
      {escalones.map(({ nombre, inodo, falta, contenido }, lugar) => {
        const id = `camino/${lugar}`;
        const sigue = escalones[lugar + 1];
        return (
          <Fragment key={lugar}>
            <div
              className="nombre__escalon"
              data-aqui={lugar === ultimo ? '' : undefined}
              data-por-buscar={inodo === null ? '' : undefined}
              {...pieza(id)}
            >
              <b>{nombre}</b>
              <span data-valor>{inodo === null ? (falta ? 'no está' : '?') : `inodo ${inodo}`}</span>
              <svg
                className="nombre__baja"
                data-sin-saber={contenido.clase === 'por-mirar' ? '' : undefined}
                viewBox="0 0 8 10"
                aria-hidden="true"
              >
                <path d="M4 0V9" {...relacion(id, `${id}/contenido`)} />
                <path d="M1 6L4 9 7 6" />
              </svg>
              <span className="nombre__contenido" data-clase={contenido.clase} {...pieza(`${id}/contenido`)}>
                <span data-valor>{loQueLleva(contenido)}</span>
              </span>
            </div>
            {sigue !== undefined && (
              <svg
                className="nombre__sube"
                data-sin-saber={sigue.inodo === null ? '' : undefined}
                viewBox="0 0 10 36"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M0 31C7 31 3 9 9.5 9" {...relacion(`${id}/contenido`, `camino/${lugar + 1}`)} />
                <path d="M6.5 5.5L9.5 9 6.5 12.5" />
              </svg>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}

// — El disco —————————————————————————————————————————————————————————————————————————————————————

/** Lo que se dibuja en la tapa de un bloque cuando ya se ha leído. */
const SIGNOS: Readonly<Record<Papel['clase'] | 'directorio', string>> = {
  superbloque: 'M1.5 2H10.5V10H1.5ZM1.5 4.7H10.5M4.7 4.7V10',
  descriptor: 'M5 1V11M2 2.5H9L11 4.5 9 6.5H2Z',
  'mapa-de-bloques': 'M1.5 1.5H6V6H1.5ZM6 6H10.5V10.5H6Z',
  'mapa-de-inodos': 'M6 1.5H10.5V6H6ZM1.5 6H6V10.5H1.5Z',
  tabla: 'M1.5 2H10.5V10H1.5ZM1.5 4.7H10.5M1.5 7.3H10.5',
  directorio: 'M1.5 3H2.5M4.5 3H10.5M1.5 6H2.5M4.5 6H10.5M1.5 9H2.5M4.5 9H10.5',
  datos: 'M1.5 2.5H10.5M1.5 5H9M1.5 7.5H10.5M1.5 10H6',
  punteros: 'M1.5 3.5H10M7.5 1L10 3.5 7.5 6M1.5 8.5H10M7.5 6L10 8.5 7.5 11',
  libre: 'M4 6H8',
};

function signoDe(disco: NombreDeDisco, bloque: number): string {
  const papel = papelDelBloque(disco, bloque);
  const deDirectorio = papel.clase === 'datos' && inodoDelDisco(disco, papel.inodo).tipo === 'directorio';
  return SIGNOS[deDirectorio ? 'directorio' : papel.clase];
}

function Disco({ estado, actuar, medio, pieza, relacion }: Omit<Props, 'sucesos'>) {
  const { disco, enMemoria, abierto, necesita } = estado;
  const seSabe = bloqueQueSeSabe(estado);
  // Quien se rinde toca el núcleo, y su flecha dice cuál es.
  const pista = pieza('nucleo')['data-elegida'] === '';
  return (
    <div className="nombre__disco">
      {BLOQUES.map((numero) => {
        const id = `bloque-${numero}`;
        const leido = enMemoria.includes(numero);
        const seAbre = actuar !== null && numero !== abierto && (leido || necesita !== null);
        const alTocar = (evento: MouseEvent): void => {
          evento.preventDefault();
          actuar?.({ tipo: 'leer', bloque: numero });
        };
        return (
          <span
            key={numero}
            className="nombre__bloque"
            data-leido={leido ? '' : undefined}
            data-abierto={numero === abierto ? '' : undefined}
            data-se-abre={seAbre ? '' : undefined}
            onClick={seAbre ? alTocar : undefined}
            {...pieza(id)}
          >
            {numero}
            {leido && (
              <svg viewBox="0 0 12 12" aria-hidden="true">
                <path d={signoDe(disco, numero)} />
              </svg>
            )}
            {numero === (pista ? Number(relacionDelNucleo(estado)) : seSabe) && medio === 'pantalla' && (
              <svg className="nombre__aqui" viewBox="0 0 12 12" aria-hidden="true">
                <path d="M1 1L8 8M8 3V8H3" {...relacion('nucleo', id)} />
              </svg>
            )}
          </span>
        );
      })}
    </div>
  );
}

/** El bloque al que apunta el núcleo, sepa ya su número o no. */
const relacionDelNucleo = (estado: Estado): string =>
  examinar(estado, 'nucleo')?.relaciones[0]?.hacia.replace('bloque-', '') ?? '';

// — Lo que hay dentro del bloque abierto —————————————————————————————————————————————————————————

interface PropsDeCampo extends Pick<Props, 'pieza'> {
  readonly id: string;
  readonly children: ReactNode;
}

const Campo = ({ id, pieza, children }: PropsDeCampo) => (
  <span className="nombre__campo" {...pieza(id)}>
    {children}
  </span>
);

const ROTULOS: Readonly<Record<string, string>> = {
  'bloque-0/firma': 'firma',
  'bloque-0/bytes-por-bloque': 'bytes por bloque',
  'bloque-0/bytes-por-inodo': 'bytes por inodo',
  'bloque-0/bloques-libres': 'bloques libres',
  'bloque-0/inodos-libres': 'inodos libres',
  'bloque-1/mapa-de-bloques': 'mapa de bloques',
  'bloque-1/mapa-de-inodos': 'mapa de inodos',
  'bloque-1/tabla-de-inodos': 'tabla de inodos',
};

/** Los datos sueltos del superbloque y del descriptor. */
function Datos({ estado, bloque, pieza, relacion }: PropsDelInterior) {
  return (
    <div className="nombre__datos">
      {(examinar(estado, `bloque-${bloque}`)?.partes ?? []).map((id) => {
        const [lleva] = examinar(estado, id)?.relaciones ?? [];
        return (
          <Campo key={id} id={id} pieza={pieza}>
            <span>{ROTULOS[id]}</span>
            <b>
              {lleva !== undefined && <Flecha desde={id} hacia={lleva.hacia} relacion={relacion} />}
              {valorDe(estado, id).toLowerCase().replace('0xef', '0xEF')}
            </b>
          </Campo>
        );
      })}
    </div>
  );
}

function Mapa({ estado, bloque }: PropsDelInterior) {
  const { disco } = estado;
  const deBloques = papelDelBloque(disco, bloque).clase === 'mapa-de-bloques';
  const total = deBloques ? BLOQUES_DEL_DISCO : leerSuperbloque(disco).inodos;
  const bits = Array.from({ length: total }, (_, lugar) =>
    deBloques ? bloqueOcupado(disco, lugar) : estaEnUso(disco, lugar + 1),
  );
  const puestos = bits.filter(Boolean).length;
  return (
    <div className="nombre__mapa">
      <svg viewBox={`-0.5 -0.5 ${16 * 6 + 1} ${(total / 16) * 6 + 1}`} aria-hidden="true">
        {bits.map((puesto, lugar) => (
          <rect
            key={lugar}
            data-puesto={puesto ? '' : undefined}
            x={6 * (lugar % 16)}
            y={6 * Math.floor(lugar / 16)}
            width="6"
            height="6"
          />
        ))}
      </svg>
      <span>
        {puestos} a uno, {deBloques ? 'ocupados' : 'en uso'}
        <br />
        {total - puestos} a cero, libres
      </span>
    </div>
  );
}

const TIPOS = {
  archivo: 'archivo',
  directorio: 'directorio',
  'enlace-simbolico': 'enlace',
  libre: 'libre',
} as const;

const DIA = new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeZone: 'UTC' });

/** La ficha de un inodo, con todos sus campos. */
function FichaDeInodo({
  estado,
  inodo,
  pieza,
  relacion,
}: Omit<PropsDelInterior, 'bloque'> & { readonly inodo: Inodo }) {
  const { numero, tipo, permisos, bytes, nombres, modificado, ruta } = inodo;
  const id = `inodo-${numero}`;
  const punteros = (examinar(estado, id)?.partes ?? []).filter((parte) => /puntero|indirecto/u.test(parte));
  return (
    <>
      <Campo id={`${id}/tipo`} pieza={pieza}>
        {TIPOS[tipo]} {permisos.toString(8).padStart(4, '0')}
      </Campo>
      <Campo id={`${id}/tamano`} pieza={pieza}>
        {cuenta(bytes, 'byte', 'bytes')}
      </Campo>
      <Campo id={`${id}/nombres`} pieza={pieza}>
        {cuenta(nombres, 'nombre', 'nombres')}
      </Campo>
      <Campo id={`${id}/fecha`} pieza={pieza}>
        {DIA.format(modificado * 1000)}
      </Campo>
      {ruta !== null && (
        <Campo id={`${id}/ruta`} pieza={pieza}>
          <b>{ruta}</b>
        </Campo>
      )}
      {punteros.map((puntero) => {
        const hacia = examinar(estado, puntero)?.relaciones[0]?.hacia ?? '';
        return (
          <Campo key={puntero} id={puntero} pieza={pieza}>
            {puntero.endsWith('/indirecto') && 'más, en '}
            <Flecha desde={puntero} hacia={hacia} relacion={relacion} />
            <b>{hacia.replace('bloque-', '')}</b>
          </Campo>
        );
      })}
    </>
  );
}

function Tabla({ estado, bloque, pieza, relacion }: PropsDelInterior) {
  const { disco } = estado;
  const mirado = inodoALaVista(estado, bloque);
  return (
    <div className="nombre__tabla">
      {(examinar(estado, `bloque-${bloque}`)?.partes ?? []).map((id) => {
        const inodo = inodoDelDisco(disco, Number(id.replace('inodo-', '')));
        const { numero, tipo } = inodo;
        const suelto = tipo === 'libre';
        return (
          <div
            key={id}
            className="nombre__inodo"
            data-suelto={suelto ? '' : undefined}
            data-reservado={suelto && estaEnUso(disco, numero) ? '' : undefined}
            data-mirado={numero === mirado ? '' : undefined}
            {...pieza(id)}
          >
            <b>{numero}</b>
            {!suelto && <FichaDeInodo estado={estado} inodo={inodo} pieza={pieza} relacion={relacion} />}
          </div>
        );
      })}
    </div>
  );
}

function Directorio({ estado, bloque, pieza, relacion }: PropsDelInterior) {
  const { disco } = estado;
  const entradas = entradasDelBloque(disco, bloque).filter(({ inodo }) => inodo !== 0);
  const escalones = escalonesDe(estado);
  const enElCamino = new Set(
    escalones.flatMap(({ contenido }, lugar) =>
      contenido.clase === 'bloque' && contenido.bloque === bloque ? (escalones[lugar + 1]?.nombre ?? []) : [],
    ),
  );
  if (entradas.length === 0) return <p>Ningún nombre. Está reservado para cuando haga falta.</p>;
  return (
    <div className="nombre__entradas">
      {entradas.map(({ posicion, nombre, inodo }) => {
        const id = `bloque-${bloque}/entrada-${posicion - bloque * BYTES_DE_UN_BLOQUE}`;
        return (
          <span
            key={id}
            className="nombre__entrada"
            data-en-el-camino={enElCamino.has(nombre) ? '' : undefined}
            {...pieza(id)}
          >
            <span>{nombre}</span>
            <Flecha desde={id} hacia={`bloque-${bloqueDelInodo(disco, inodo)}`} relacion={relacion} />
            <span>inodo {inodo}</span>
          </span>
        );
      })}
    </div>
  );
}

function Punteros({ estado, bloque, pieza, relacion }: PropsDelInterior) {
  return (
    <div className="nombre__tabla nombre__tabla--punteros">
      {(examinar(estado, `bloque-${bloque}`)?.partes ?? []).map((id) => {
        const hacia = examinar(estado, id)?.relaciones[0]?.hacia ?? '';
        return (
          <Campo key={id} id={id} pieza={pieza}>
            trozo {id.split('-').at(-1)}
            <Flecha desde={id} hacia={hacia} relacion={relacion} />
            <b>{hacia.replace('bloque-', '')}</b>
          </Campo>
        );
      })}
    </div>
  );
}

const A_LA_VISTA = 72;

function Letras({ estado, bloque }: PropsDelInterior) {
  const { disco, desenlace } = estado;
  const letras = principioDe(disco, bloque, A_LA_VISTA);
  if (letras === '') return <p>Todo ceros.</p>;
  const llega = desenlace?.clase === 'encontrado' && desenlace.bloque === bloque;
  return (
    <p className="nombre__letras">
      <span data-es-esta={llega ? '' : undefined}>{letras.slice(0, 1)}</span>
      {letras.slice(1)}
      {letras.length === A_LA_VISTA && '…'}
    </p>
  );
}

interface PropsDelInterior extends Pick<Props, 'estado' | 'pieza' | 'relacion'> {
  readonly bloque: number;
}

function Interior(props: PropsDelInterior) {
  const { disco } = props.estado;
  const papel = papelDelBloque(disco, props.bloque);
  switch (papel.clase) {
    case 'superbloque':
    case 'descriptor':
      return <Datos {...props} />;
    case 'mapa-de-bloques':
    case 'mapa-de-inodos':
      return <Mapa {...props} />;
    case 'tabla':
      return <Tabla {...props} />;
    case 'punteros':
      return <Punteros {...props} />;
    case 'libre':
      return <Letras {...props} />;
    case 'datos':
      return inodoDelDisco(disco, papel.inodo).tipo === 'directorio' ? (
        <Directorio {...props} />
      ) : (
        <Letras {...props} />
      );
  }
}

function Abierto({ estado, medio, pieza, relacion }: Pick<Props, 'estado' | 'medio' | 'pieza' | 'relacion'>) {
  const { abierto } = estado;
  const nombre = abierto === null ? null : (examinar(estado, `bloque-${abierto}`)?.nombre ?? null);
  return (
    <div className="nombre__abierto" data-nada={abierto === null ? '' : undefined}>
      {abierto === null || nombre === null ? (
        <p>Aquí se abre el bloque que leas.</p>
      ) : (
        <>
          <p className="nombre__titulo">
            <b>{abierto}</b> {nombre}
          </p>
          <div
            className="nombre__dentro banco__desliza"
            role={medio === 'pantalla' ? 'group' : undefined}
            aria-label={medio === 'pantalla' ? 'Lo que hay dentro del bloque abierto' : undefined}
            tabIndex={medio === 'pantalla' ? 0 : undefined}
          >
            <Interior estado={estado} bloque={abierto} pieza={pieza} relacion={relacion} />
          </div>
        </>
      )}
    </div>
  );
}

function Vista(props: Props) {
  const { paso } = props;
  const medidas: Medidas = { '--este': paso };
  return (
    <div className="nombre banco__desliza" style={medidas}>
      <div className="nombre__lamina">
        <Nucleo {...props} />
        <Camino {...props} />
        <Disco {...props} />
        <Abierto {...props} />
      </div>
    </div>
  );
}

// — Lo que viaja —————————————————————————————————————————————————————————————————————————————————

/** Del bloque sale lo que se ha averiguado en él. */
function viajes({ sucesos }: Pick<Props, 'sucesos'>): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (!('delDisco' in suceso)) return [];
    const desde = `bloque-${suceso.bloque}`;
    switch (suceso.tipo) {
      case 'monta':
        return [{ desde, hacia: 'nucleo', que: `bloques de ${suceso.bytesPorBloque}` }];
      case 'situa-tabla':
        return [{ desde, hacia: 'nucleo', que: `tabla en el ${suceso.tabla}` }];
      case 'abre-inodo':
        return [{ desde, hacia: `camino/${suceso.escalon}/contenido`, que: `bloque ${suceso.primero}` }];
      case 'sigue-enlace':
        return [{ desde, hacia: `camino/${suceso.escalon}/contenido`, que: suceso.ruta }];
      case 'encuentra':
        return [{ desde, hacia: `camino/${suceso.escalon}`, que: `inodo ${suceso.inodo}` }];
      case 'llega':
        return [{ desde, hacia: 'nucleo', que: letra(suceso.byte) ?? String(suceso.byte) }];
      case 'no-esta-aqui':
      case 'no-se-puede-entrar':
        return [];
    }
  });
}

export default registrarVista(instrumento, {
  Vista,
  viajes,
  // Con el camino hecho se puede repetir, y se ve lo que ahorra la memoria.
  acciones: ({ necesita, ruta, enMemoria }): readonly Accion[] =>
    necesita === null && enMemoria.length > 0 ? [{ tipo: 'pedir', ruta }, { tipo: 'olvidar' }] : [],
  ajustables: ['un-enlace-simbolico', 'no-esta'],
  ajustes: [
    {
      clase: 'texto',
      id: 'ruta',
      rotulo: 'Qué ruta se pide',
      renglones: 1,
      leer: ({ ruta }) => ruta,
      poner: (configuracion, escrita) => {
        const ruta = leerRuta(escrita);
        return typeof ruta === 'string' ? { ...configuracion, ruta } : ruta;
      },
    },
  ],
});
