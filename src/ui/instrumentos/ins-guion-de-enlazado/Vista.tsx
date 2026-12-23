import { useId, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { FLASH, SRAM, variables } from '#dominio/instrumentos/ins-guion-de-enlazado/arranque.ts';
import { sitioDe } from '#dominio/instrumentos/ins-guion-de-enlazado/colocadas.ts';
import type { ConId } from '#dominio/instrumentos/ins-guion-de-enlazado/colocadas.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-guion-de-enlazado/estado.ts';
import { mesaDelGuion } from '#dominio/instrumentos/ins-guion-de-enlazado/instrumento.ts';
import { examinar, nombresConId } from '#dominio/instrumentos/ins-guion-de-enlazado/piezas.ts';
import { bytes, enHexadecimal } from '#dominio/instrumentos/ins-guion-de-enlazado/rotulos.ts';
import {
  estaEncendido,
  objetosDe,
  trozosDe,
  trozosEn,
} from '#dominio/instrumentos/ins-guion-de-enlazado/trozos.ts';
import type { Trozo } from '#dominio/instrumentos/ins-guion-de-enlazado/trozos.ts';
import { useEfectoDeDibujo } from '#ui/laboratorio/Lienzos.tsx';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import { tareasDe } from './arranque.ts';
import { plano, renglonesDe } from './geometria.ts';
import type { Franja, Memoria, Plano } from './geometria.ts';
import { hojaDe } from './hoja.ts';
import type { Nombre } from './hoja.ts';
import { dondeMirar, escribirParticula, viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelGuion>;
type Trozos = Pick<Props, 'estado' | 'pieza'>;
type Medidas = CSSProperties & Readonly<Partial<Record<`--${string}`, number>>>;

/** Dónde va algo dentro de una memoria, en renglones. */
const en = (y: number, alto: number): Medidas => ({ '--y': y, '--alto': alto });
const sinComillas = (texto: string): string => texto.replaceAll('`', '');

/** «caja-con-paredes.o» no cabe en un tercio de renglón. Entero está en su archivo, arriba. */
function corto(archivo: string): string {
  const nombre = archivo.replace(/\.o$/u, '');
  return nombre.length <= 8 ? nombre : `${nombre.split('-')[0] ?? nombre}…`;
}

/** La dirección, con lo que tienen en común todas las de su memoria aparte: en estrecho no se escribe. */
function Direccion({ de }: { readonly de: number }) {
  const escrita = enHexadecimal(de);
  return (
    <span className="enlazado-direccion">
      <i>{escrita.slice(0, 6)}</i>
      {escrita.slice(6)}
    </span>
  );
}

/* — Arriba: los archivos y, al encender, lo que hace el arranque ———————————————————————— */

function Archivos({ estado, pieza }: Trozos) {
  const trozos = trozosDe(estado);
  return (
    <div className="enlazado-archivos">
      {objetosDe(estado, trozos).map(({ id, archivo, quedan }) => (
        <div key={id} className="enlazado-archivo" {...pieza(id)}>
          <b>{archivo}</b>
          {quedan.map((trozo) => (
            <span
              key={trozo.id}
              className="enlazado-trozo"
              data-donde={trozo.donde.en}
              data-de={trozo.entrada.nombre}
              data-sin-bytes={trozo.entrada.conBytes ? undefined : ''}
              {...pieza(trozo.id)}
            >
              {trozo.entrada.nombre}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

const MARCA_DE = { pendiente: '', 'acaba de hacerlo': '▸', hecho: '✓', 'se para aquí': '✕' } as const;

function Arranque({ estado }: Pick<Props, 'estado'>) {
  return (
    <ol className="enlazado-arranque">
      {tareasDe(estado).map(({ verbo, que, va }) => (
        <li key={verbo} data-va={va}>
          <i>{MARCA_DE[va]}</i>
          <span>
            <b>{verbo}</b> {que}
          </span>
        </li>
      ))}
    </ol>
  );
}

/* — El guion ————————————————————————————————————————————————————————————————— */

/**
 * Deja a la vista lo que acaba de cambiar moviendo el trozo que se desliza, y no la página. Lo que lleva pegado arriba
 * y abajo tapa, y lo que tapa lo dice su `scroll-padding`. Si no cabe todo, se ve el principio.
 */
function useALaVista(cuales: string, deQue: unknown) {
  const caja = useRef<HTMLDivElement>(null);
  useEfectoDeDibujo(() => {
    const suya = caja.current;
    const cosas = [...(suya?.querySelectorAll(cuales) ?? [])].map((una) => una.getBoundingClientRect());
    if (suya === null || cosas.length === 0) return;
    const { scrollPaddingBlockStart, scrollPaddingBlockEnd } = getComputedStyle(suya);
    const ventana = suya.getBoundingClientRect();
    const techo = ventana.top + (Number.parseFloat(scrollPaddingBlockStart) || 0);
    const suelo = ventana.bottom - (Number.parseFloat(scrollPaddingBlockEnd) || 0);
    const arriba = Math.min(...cosas.map(({ top }) => top));
    const baja = Math.max(0, Math.max(...cosas.map(({ bottom }) => bottom)) - suelo);
    suya.scrollTop += arriba - baja < techo ? arriba - techo : baja;
  }, [cuales, deQue]);
  return caja;
}

function ValorDeNombre({ nombre }: { readonly nombre: Nombre }) {
  return <b data-valor>{enHexadecimal(nombre.valor)}</b>;
}

function Guion({ estado, pieza, medio }: Trozos & Pick<Props, 'medio'>) {
  const { lineas, deLosArchivos } = hojaDe(estado);
  const caja = useALaVista('[data-activa], [data-falla]', estado);
  const enPapel = medio === 'papel';
  return (
    <div className="enlazado-guion" {...pieza('guion')}>
      <p className="enlazado-titulo">
        Guion <span data-valor>{examinar(estado, 'guion')?.valor}</span>
      </p>
      <div className="enlazado-lineas banco__desliza" ref={caja}>
        {lineas.map(({ texto, creaNombre, nombre, activa, falla }, i) =>
          enPapel && !activa && !falla && nombre === null ? null : (
            <div
              key={i}
              className="enlazado-linea"
              data-activa={activa ? '' : undefined}
              data-falla={falla ? '' : undefined}
              data-nombre={creaNombre ? '' : undefined}
              {...(nombre === null ? {} : pieza(nombre.id))}
            >
              <code>{texto === '' ? ' ' : texto}</code>
              {nombre !== null && <ValorDeNombre nombre={nombre} />}
            </div>
          ),
        )}
        {deLosArchivos.length > 0 && (
          <div className="enlazado-ajenos">
            <span>De los archivos</span>
            {deLosArchivos.map((nombre) => (
              <span key={nombre.id} className="enlazado-ajeno" {...pieza(nombre.id)}>
                {nombre.nombre} <ValorDeNombre nombre={nombre} />
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Con dos historias, los ajustes del banco cambiarían las dos: aquí se cambia el guion de una. */
function Editor({
  guion,
  alCambiar,
  alCerrar,
}: {
  readonly guion: string;
  readonly alCambiar: (guion: string) => void;
  readonly alCerrar: () => void;
}) {
  const id = useId();
  const [texto, escribir] = useState(guion);
  return (
    <form
      className="enlazado-editor"
      onSubmit={(evento) => {
        evento.preventDefault();
        alCambiar(texto);
      }}
    >
      <label htmlFor={id}>Guion de enlazado</label>
      <textarea
        id={id}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        value={texto}
        onChange={({ target }) => {
          escribir(target.value);
        }}
      />
      <div>
        <button type="submit">Enlazar con este</button>
        <button type="button" onClick={alCerrar}>
          Dejar el de antes
        </button>
      </div>
    </form>
  );
}

/* — Las memorias ———————————————————————————————————————————————————————————— */

function Trozo({ trozo, pieza, y, alto }: Pick<Props, 'pieza'> & Sitio & { readonly trozo: Trozo }) {
  const { id, entrada } = trozo;
  return (
    <span
      className="enlazado-trozo"
      data-donde="memoria"
      data-de={entrada.nombre}
      data-sin-bytes={entrada.conBytes ? undefined : ''}
      style={en(y, alto)}
      {...pieza(id)}
    >
      {corto(entrada.archivo)}
    </span>
  );
}
interface Sitio {
  readonly y: number;
  readonly alto: number;
}

/** La caja son dos filas de dos partículas: así se ve cuál es cuál y caben sus dos números. */
function Caja({ estado, pieza, y }: Trozos & Pick<Sitio, 'y'>) {
  const caja =
    estado.final?.caja ?? (estado.enlace === null ? [] : variables(estado.enlace, estado.escrito).caja);
  return (
    <div className="enlazado-caja" style={en(y, 2)} {...pieza('caja')}>
      <b>caja</b>
      {caja.map((una, i) => (
        <span key={i} data-ruido={una.x === null || una.v === null ? '' : undefined} {...pieza(`caja/${i}`)}>
          <i data-valor>{escribirParticula(una)}</i>
        </span>
      ))}
    </div>
  );
}

function Variable({ estado, id, pieza, y }: Trozos & Pick<Sitio, 'y'> & { readonly id: IdPieza }) {
  const valor = examinar(estado, id)?.valor ?? '';
  return (
    <span
      className="enlazado-variable"
      data-ruido={valor === 'ruido' ? '' : undefined}
      style={en(y, 1)}
      {...pieza(id)}
    >
      {id} <b data-valor>{valor}</b>
    </span>
  );
}

/** Lo que hay dentro de una sección, y si no hay nada, el sitio que tiene guardado. */
function Contenido({ estado, pieza, una, y, alto }: Trozos & Sitio & { readonly una: ConId }) {
  const partes = examinar(estado, una.id)?.partes ?? [];
  const trozos = trozosEn(trozosDe(estado), una.id);
  const deTrozos = renglonesDe(trozos.map(({ id }) => id));
  const deVariables = partes.filter((id) => !id.startsWith('trozo/'));
  if (partes.length === 0) return null;
  return (
    <>
      {trozos.length > 0 && (
        <div className="enlazado-trozos" style={en(y, deVariables.length > 0 ? deTrozos : alto)}>
          {trozos.map((trozo) => (
            <Trozo key={trozo.id} trozo={trozo} pieza={pieza} y={0} alto={1} />
          ))}
        </div>
      )}
      {deVariables.map((id, i) => {
        const suyo = y + deTrozos + renglonesDe(deVariables.slice(0, i));
        return id === 'caja' ? (
          <Caja key={id} estado={estado} pieza={pieza} y={suyo} />
        ) : (
          <Variable key={id} id={id} estado={estado} pieza={pieza} y={suyo} />
        );
      })}
    </>
  );
}

function Seccion({ estado, pieza, una, y, alto }: Trozos & Sitio & { readonly una: ConId }) {
  const { nombre, tamano, vma, lma } = una.seccion;
  const vacia = (examinar(estado, una.id)?.partes ?? []).length === 0;
  return (
    <>
      <div
        className="enlazado-seccion"
        data-vacia={vacia ? '' : undefined}
        style={en(y, alto)}
        {...pieza(una.id)}
      >
        <span className="enlazado-cabecera">
          <b>{nombre}</b>
          <span>
            {vma !== lma && <em>{una.id.startsWith('flash/') ? 'LMA' : 'VMA'}</em>}{' '}
            <Direccion de={sitioDe(una)} />
          </span>
        </span>
        {vacia && <span className="enlazado-reservado">sitio para {bytes(tamano)}</span>}
      </div>
      <Contenido estado={estado} pieza={pieza} una={una} y={y + 1} alto={alto - 1} />
    </>
  );
}

function FranjaDibujada({ estado, pieza, franja }: Trozos & { readonly franja: Franja }) {
  const { y, alto } = franja;
  switch (franja.clase) {
    case 'seccion':
      return examinar(estado, franja.una.id) === null ? null : (
        <Seccion estado={estado} pieza={pieza} una={franja.una} y={y} alto={alto} />
      );
    case 'marca': {
      const nombre = nombresConId(estado).find(({ simbolo }) => simbolo.nombre === franja.nombre);
      if (nombre === undefined) return null;
      const { 'data-elegida': elegida, 'data-senalada': senalada } = pieza(nombre.id);
      return (
        <span className="enlazado-marca" data-encendida={elegida ?? senalada} style={en(y, alto)}>
          {franja.nombre}
        </span>
      );
    }
    case 'libre':
      return (
        <span className="enlazado-libre" style={en(y, alto)}>
          {bytes(franja.cuantos)} libres
        </span>
      );
    case 'sobra':
      return estado.fase.tipo === 'escrito' || estado.fase.tipo === 'colocando' ? null : (
        <span className="enlazado-sobra" style={en(y, alto)}>
          sobran {bytes(franja.cuantos)}
        </span>
      );
  }
}

const TITULO: Readonly<Record<Memoria, readonly [nombre: string, empieza: string]>> = {
  flash: ['Flash', enHexadecimal(FLASH.desde)],
  sram: ['SRAM', enHexadecimal(SRAM.desde)],
  fuera: ['Sin memoria', ''],
};

function MemoriaDibujada({
  estado,
  pieza,
  cual,
  suyo,
}: Trozos & { readonly cual: Memoria; readonly suyo: Plano }) {
  const [nombre, empieza] = TITULO[cual];
  const primera = suyo.franjas[0]?.y ?? 1;
  return (
    <div className="enlazado-memoria" data-cual={cual} style={en(0, suyo.alto)} {...pieza(cual)}>
      <span className="enlazado-cabeza" style={en(0, primera)}>
        <b>{nombre}</b> <span>{empieza}</span>
      </span>
      {suyo.franjas.map((franja) => (
        <FranjaDibujada
          key={franja.clase === 'seccion' ? franja.una.id : `${franja.clase}-${franja.y}`}
          estado={estado}
          pieza={pieza}
          franja={franja}
        />
      ))}
    </div>
  );
}

/** De la copia que viaja en la flash al sitio de la SRAM en el que tiene que estar. */
function Copia({
  flash,
  sram,
  estado,
  relacion,
}: Pick<Props, 'estado' | 'relacion'> & Readonly<Record<'flash' | 'sram', Plano>>) {
  const alto = Math.max(flash.alto, sram.alto);
  const flechas = flash.franjas.flatMap((desde) => {
    if (desde.clase !== 'seccion' || examinar(estado, desde.una.id) === null) return [];
    const hasta = sram.franjas.find(
      (otra) => otra.clase === 'seccion' && otra.una.seccion.nombre === desde.una.seccion.nombre,
    );
    return hasta?.clase === 'seccion'
      ? [{ desde: desde.una.id, hacia: hasta.una.id, y1: desde.y + 0.5, y2: hasta.y + 0.5 }]
      : [];
  });
  return (
    <svg
      className="enlazado-copia"
      viewBox={`0 0 10 ${alto}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      style={en(0, alto)}
    >
      {flechas.map(({ desde, hacia, y1, y2 }) => (
        <path
          key={desde}
          d={`M 0 ${y1} C 8 ${y1}, 2 ${y2}, 10 ${y2}`}
          vectorEffect="non-scaling-stroke"
          {...relacion(desde, hacia)}
        />
      ))}
    </svg>
  );
}

/* — Abajo: el procesador ———————————————————————————————————————————————————————— */

function Procesador({ estado, pieza }: Trozos) {
  const { registros } = estado;
  return (
    <div
      className="enlazado-procesador"
      data-encendido={estaEncendido(estado) ? '' : undefined}
      {...pieza('procesador')}
    >
      <b>Procesador</b>
      <span data-valor>{sinComillas(examinar(estado, 'procesador')?.valor ?? '')}</span>
      {registros !== null && (
        <span className="enlazado-registros">
          <span>pila {enHexadecimal(registros.pila)}</span>{' '}
          <span>salta a {enHexadecimal(registros.entra)}</span>
        </span>
      )}
    </div>
  );
}

function Vista({ estado, configuracion, pieza, relacion, medio, actuar }: Props) {
  const [abierto, abrir] = useState(false);
  const planos = {
    flash: plano(estado, 'flash'),
    sram: plano(estado, 'sram'),
    fuera: plano(estado, 'fuera'),
  };
  const alto = Math.max(planos.flash.alto, planos.sram.alto);
  const encendido = estaEncendido(estado);
  const medidas: Medidas = { '--renglones': alto };
  const lamina = useALaVista(
    dondeMirar(estado)
      .map((id) => `.enlazado-memorias [data-pieza="${id}"]`)
      .join(', ') || ':not(*)',
    estado,
  );
  return (
    <div
      className="enlazado"
      data-en-papel={medio === 'papel' ? '' : undefined}
      data-encendido={encendido ? '' : undefined}
      style={medidas}
    >
      <div className="enlazado-lamina banco__desliza" ref={lamina}>
        <div className="enlazado-ordenador">
          {encendido ? <Arranque estado={estado} /> : <Archivos estado={estado} pieza={pieza} />}
          <Guion estado={estado} pieza={pieza} medio={medio} />
          {medio === 'pantalla' && actuar !== null && (
            <button
              type="button"
              className="enlazado-cambiar"
              onClick={() => {
                abrir(true);
              }}
            >
              Cambiar
            </button>
          )}
        </div>
        <div className="enlazado-memorias">
          <MemoriaDibujada cual="flash" suyo={planos.flash} estado={estado} pieza={pieza} />
          <Copia {...planos} estado={estado} relacion={relacion} />
          <MemoriaDibujada cual="sram" suyo={planos.sram} estado={estado} pieza={pieza} />
          {planos.fuera.franjas.length > 0 && (
            <div className="enlazado-fuera" style={en(0, planos.fuera.alto)}>
              {examinar(estado, 'fuera') !== null && (
                <MemoriaDibujada cual="fuera" suyo={planos.fuera} estado={estado} pieza={pieza} />
              )}
            </div>
          )}
        </div>
        <Procesador estado={estado} pieza={pieza} />
      </div>
      {abierto && actuar !== null && (
        <Editor
          guion={configuracion.guion}
          alCambiar={(guion) => {
            abrir(false);
            actuar({ tipo: 'cambiar-guion', guion });
          }}
          alCerrar={() => {
            abrir(false);
          }}
        />
      )}
    </div>
  );
}

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'programa',
    rotulo: 'Qué programa se enlaza',
    opciones: [
      { valor: 'caja', rotulo: 'La caja' },
      { valor: 'con-paredes', rotulo: 'Con la tabla de paredes' },
      { valor: 'recorrido', rotulo: 'Con el recorrido entero' },
    ],
    leer: ({ programa }) => programa,
    poner: (configuracion, valor) => ({
      ...configuracion,
      programa: valor === 'caja' || valor === 'con-paredes' ? valor : 'recorrido',
    }),
  },
  {
    clase: 'texto',
    id: 'guion',
    rotulo: 'El guion de enlazado',
    renglones: 8,
    leer: ({ guion }) => guion,
    poner: (configuracion, guion) =>
      guion.length > 4000 ? { error: 'Es demasiado largo para un guion.' } : { ...configuracion, guion },
  },
];

export default registrarVista(mesaDelGuion, { Vista, viajes, ajustes, ajustables: ['no-cabe'] });
