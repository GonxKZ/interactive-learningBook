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
import { plano } from './geometria.ts';
import type { Franja, Memoria, Plano, Sitio } from './geometria.ts';
import { hojaDe } from './hoja.ts';
import type { Nombre } from './hoja.ts';
import { dondeMirar, escribirParticula, viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelGuion>;
type Trozos = Pick<Props, 'estado' | 'pieza'>;
type Medidas = CSSProperties & Readonly<Partial<Record<`--${string}`, number>>>;

type ConAlto = Pick<Sitio, 'alto'>;
/** Lo que ocupa algo de una memoria, en renglones, de las tres maneras. La hoja de estilos usa la que toque. */
const mide = ({
  alto,
  corto,
  estrecho,
}: ConAlto & Readonly<Record<'corto' | 'estrecho', ConAlto>>): Medidas => ({
  '--alto': alto,
  '--alto-corto': corto.alto,
  '--alto-estrecho': estrecho.alto,
});
const cabeceraDe = ({ cabecera, corto, estrecho }: Plano): Medidas =>
  mide({ alto: cabecera, corto: { alto: corto.cabecera }, estrecho: { alto: estrecho.cabecera } });
const sinComillas = (texto: string): string => texto.replaceAll('`', '');

/** «caja-con-paredes.o» no cabe en un tercio de renglón, y con «caja» basta. Entero está en la lista de arriba. */
const corto = (archivo: string): string => archivo.replace(/(?:-.*)?\.o$/u, '');

/** El nombre con su inicial aparte: en un teléfono, un trozo colocado solo lleva esa letra. */
function ConInicial({ nombre }: { readonly nombre: string }) {
  return (
    <>
      <i>{nombre.slice(0, 1)}</i>
      <span>{nombre.slice(1)}</span>
    </>
  );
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
          <b>
            <ConInicial nombre={archivo} />
          </b>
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
  // Se desliza en todos los pasos, y con el teclado tiene que poderse llegar a él.
  return (
    <div
      className="enlazado-guion banco__desliza"
      ref={caja}
      role={enPapel ? undefined : 'group'}
      aria-label={enPapel ? undefined : 'El guion, línea a línea'}
      tabIndex={enPapel ? undefined : 0}
    >
      <p className="enlazado-titulo" {...pieza('guion')}>
        Guion <span data-valor>{examinar(estado, 'guion')?.valor}</span>
      </p>
      <div className="enlazado-hoja">
        {lineas.map(({ texto, creaNombre, nombre, activa, falla }, i) =>
          enPapel && !activa && !falla && !creaNombre ? null : (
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

function Trozo({ trozo, pieza }: Pick<Props, 'pieza'> & { readonly trozo: Trozo }) {
  const { id, entrada } = trozo;
  return (
    <span
      className="enlazado-trozo"
      data-donde="memoria"
      data-de={entrada.nombre}
      data-sin-bytes={entrada.conBytes ? undefined : ''}
      {...pieza(id)}
    >
      <span>
        <ConInicial nombre={corto(entrada.archivo)} />
      </span>
    </span>
  );
}

/** La caja son dos filas de dos partículas: así se ve cuál es cuál y caben sus dos números. */
function Caja({ estado, pieza }: Trozos) {
  const caja =
    estado.final?.caja ?? (estado.enlace === null ? [] : variables(estado.enlace, estado.escrito).caja);
  return (
    <div className="enlazado-caja" {...pieza('caja')}>
      <b>caja</b>
      {caja.map((una, i) => (
        <span key={i} data-ruido={una.x === null || una.v === null ? '' : undefined} {...pieza(`caja/${i}`)}>
          <i data-valor>{escribirParticula(una)}</i>
        </span>
      ))}
    </div>
  );
}

function Variable({ estado, id, pieza }: Trozos & { readonly id: IdPieza }) {
  const valor = examinar(estado, id)?.valor ?? '';
  return (
    <span className="enlazado-variable" data-ruido={valor === 'ruido' ? '' : undefined} {...pieza(id)}>
      <span>
        {id} <b data-valor>{valor}</b>
      </span>
    </span>
  );
}

/** Lo que hay dentro de una sección, y si no hay nada, el sitio que tiene guardado. */
function Contenido({ estado, pieza, una }: Trozos & { readonly una: ConId }) {
  const partes = examinar(estado, una.id)?.partes ?? [];
  if (partes.length === 0) {
    return <span className="enlazado-reservado">sitio para {bytes(una.seccion.tamano)}</span>;
  }
  const trozos = trozosEn(trozosDe(estado), una.id);
  return (
    <>
      {trozos.length > 0 && (
        <div className="enlazado-trozos">
          {trozos.map((trozo) => (
            <Trozo key={trozo.id} trozo={trozo} pieza={pieza} />
          ))}
        </div>
      )}
      {partes
        .filter((id) => !id.startsWith('trozo/'))
        .map((id) =>
          id === 'caja' ? (
            <Caja key={id} estado={estado} pieza={pieza} />
          ) : (
            <Variable key={id} id={id} estado={estado} pieza={pieza} />
          ),
        )}
    </>
  );
}

/** Lo que se toca de una sección es su cabecera. Lo de dentro son otras piezas, y van a su lado. */
function Seccion({ estado, pieza, una, medidas }: Trozos & Conocida & { readonly una: ConId }) {
  const { nombre, vma, lma } = una.seccion;
  return (
    <div className="enlazado-seccion" style={medidas}>
      <span className="enlazado-cabecera" {...pieza(una.id)}>
        <b>{nombre}</b>
        <span>
          {vma !== lma && <em>{una.id.startsWith('flash/') ? 'LMA' : 'VMA'} </em>}
          <Direccion de={sitioDe(una)} />
        </span>
      </span>
      <div className="enlazado-dentro">
        <Contenido estado={estado} pieza={pieza} una={una} />
      </div>
    </div>
  );
}
interface Conocida {
  readonly medidas: Medidas;
}

function FranjaDibujada({ estado, pieza, franja }: Trozos & { readonly franja: Franja }) {
  const medidas = mide(franja);
  const vacia = <span aria-hidden="true" style={medidas} className="enlazado-hueco" />;
  switch (franja.clase) {
    case 'seccion':
      return examinar(estado, franja.una.id) === null ? (
        vacia
      ) : (
        <Seccion estado={estado} pieza={pieza} una={franja.una} medidas={medidas} />
      );
    case 'marca': {
      const creados = nombresConId(estado);
      const suyos = franja.nombres.flatMap((nombre) =>
        creados.filter(({ simbolo }) => simbolo.nombre === nombre).slice(0, 1),
      );
      if (suyos.length === 0) return vacia;
      return (
        <span className="enlazado-marca" style={medidas}>
          {suyos.map(({ id, simbolo }) => {
            const { 'data-elegida': elegida, 'data-senalada': senalada } = pieza(id);
            return (
              <span key={id} data-encendida={elegida ?? senalada}>
                {simbolo.nombre}
              </span>
            );
          })}
        </span>
      );
    }
    case 'libre':
      return (
        <span className="enlazado-libre" style={medidas}>
          {bytes(franja.cuantos)} libres
        </span>
      );
    case 'sobra':
      return estado.fase.tipo === 'escrito' || estado.fase.tipo === 'colocando' ? (
        vacia
      ) : (
        <span className="enlazado-sobra" style={medidas}>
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
  return (
    <div className="enlazado-memoria" data-cual={cual} {...pieza(cual)}>
      <span className="enlazado-cabeza" style={cabeceraDe(suyo)}>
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

/** De la copia que viaja en la flash al sitio de la SRAM en el que tiene que estar, para una de las tres maneras. */
function Copia({
  flash,
  sram,
  estado,
  relacion,
  de,
}: Pick<Props, 'estado' | 'relacion'> &
  Readonly<Record<'flash' | 'sram', Plano>> & { readonly de: 'alto' | 'corto' | 'estrecho' }) {
  const sitio = (franja: Franja): Sitio => (de === 'alto' ? franja : franja[de]);
  const mitad = (franja: Franja): number => sitio(franja).y + 0.5;
  const alto = Math.max(...[flash, sram].map((uno) => (de === 'alto' ? uno : uno[de]).alto));
  const flechas = flash.franjas.flatMap((desde) => {
    if (desde.clase !== 'seccion' || examinar(estado, desde.una.id) === null) return [];
    const hasta = sram.franjas.find(
      (otra) => otra.clase === 'seccion' && otra.una.seccion.nombre === desde.una.seccion.nombre,
    );
    return hasta?.clase === 'seccion'
      ? [{ desde: desde.una.id, hacia: hasta.una.id, y1: mitad(desde), y2: mitad(hasta) }]
      : [];
  });
  return (
    <svg
      className="enlazado-copia"
      data-de={de}
      viewBox={`0 0 10 ${alto}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      style={mide({ alto, corto: { alto }, estrecho: { alto } })}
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
          <span>
            pila <Direccion de={registros.pila} />
          </span>{' '}
          <span>
            salta a <Direccion de={registros.entra} />
          </span>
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
        <div className="enlazado-memorias">
          <MemoriaDibujada cual="flash" suyo={planos.flash} estado={estado} pieza={pieza} />
          <Copia {...planos} de="alto" estado={estado} relacion={relacion} />
          <Copia {...planos} de="corto" estado={estado} relacion={relacion} />
          <Copia {...planos} de="estrecho" estado={estado} relacion={relacion} />
          <MemoriaDibujada cual="sram" suyo={planos.sram} estado={estado} pieza={pieza} />
          <Procesador estado={estado} pieza={pieza} />
          {planos.fuera.franjas.length > 0 && (
            <div className="enlazado-fuera" style={mide(planos.fuera)}>
              {examinar(estado, 'fuera') !== null && (
                <MemoriaDibujada cual="fuera" suyo={planos.fuera} estado={estado} pieza={pieza} />
              )}
            </div>
          )}
        </div>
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

export default registrarVista(mesaDelGuion, {
  Vista,
  altoFijo: true,
  viajes,
  ajustes,
  ajustables: ['no-cabe'],
});
