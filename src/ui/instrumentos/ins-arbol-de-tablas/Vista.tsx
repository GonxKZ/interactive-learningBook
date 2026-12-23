import { useEffect, useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { PISOS, cubreUnaLinea, lineaDe } from '#dominio/instrumentos/ins-arbol-de-tablas/arbol.ts';
import type { Estado, Tarea } from '#dominio/instrumentos/ins-arbol-de-tablas/estado.ts';
import {
  LA_QUE_ENTRA,
  idDeNumero,
  idDePagina,
} from '#dominio/instrumentos/ins-arbol-de-tablas/identificadores.ts';
import { mesaDelArbol } from '#dominio/instrumentos/ins-arbol-de-tablas/instrumento.ts';
import { SIGLAS, tamano } from '#dominio/instrumentos/ins-arbol-de-tablas/textos.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { alAcabar, dibujar, dondeMirar } from './geometria.ts';
import type { Franja, Hueco, Renglon, TablaDibujada } from './geometria.ts';
import { accionesDelLector, viajes } from './movimiento.ts';

type Props = PropsDeVista<typeof mesaDelArbol>;
type Pieza = Props['pieza'];
type ConVariables = CSSProperties & Readonly<Record<`--${string}`, number | string>>;

const conVariables = (variables: Readonly<Record<`--${string}`, number | string>>): ConVariables => variables;
const si = (cierto: boolean): '' | undefined => (cierto ? '' : undefined);
const enFranja = ({ y, alto }: Franja) => ({ '--y': y, '--alto': alto });

/** De izquierda a derecha, como se recorren. */
const COLUMNAS = PISOS.toReversed();

/** Al construir el sitio no hay nada que medir. */
const useAlDibujar = typeof document === 'undefined' ? useEffect : useLayoutEffect;

/** La dirección de una página. En estrecho se ven las últimas cifras: lo de delante ya lo dicen las tablas. */
const FINAL = 8;
function Direccion({ pagina }: { readonly pagina: number }) {
  const cifras = (pagina * 4096).toString(16);
  const corte = Math.max(0, cifras.length - FINAL);
  return (
    <>
      <span className="arb-principio">{`0x${cifras.slice(0, corte)}`}</span>
      {corte > 0 && <span className="arb-sigue">…</span>}
      {cifras.slice(corte)}
    </>
  );
}

// ── La cabecera: el nombre de cada piso y, debajo, el número que le toca de la dirección que entra ──

function LaQueEntra({ tarea, pieza }: { readonly tarea: Tarea; readonly pieza: Pieza }) {
  return (
    <div className="arb-entra" {...pieza(LA_QUE_ENTRA)}>
      {COLUMNAS.map((piso) => (
        <span
          key={piso}
          className="arb-numero"
          data-vez={piso === tarea.piso ? 'toca' : piso > tarea.piso ? 'usado' : 'espera'}
          {...pieza(idDeNumero(piso))}
        >
          {lineaDe(tarea.pagina, piso)}
        </span>
      ))}
      <span className="arb-hoja" data-entra="">
        <Direccion pagina={tarea.pagina} />
      </span>
    </div>
  );
}

function Cabecera({ tarea, pieza }: { readonly tarea: Tarea | null; readonly pieza: Pieza }) {
  return (
    <div className="arb-cabeza">
      <div className="arb-nombres">
        {COLUMNAS.map((piso) => (
          <b key={piso}>{SIGLAS[piso]}</b>
        ))}
        <b>páginas</b>
      </div>
      {tarea === null ? (
        <div className="arb-cubre">
          {COLUMNAS.map((piso) => (
            <span key={piso}>{tamano(cubreUnaLinea(piso))}</span>
          ))}
          <span>por línea</span>
        </div>
      ) : (
        <LaQueEntra tarea={tarea} pieza={pieza} />
      )}
    </div>
  );
}

// ── El árbol ──

function LaTabla({ dibujada, pieza }: { readonly dibujada: TablaDibujada; readonly pieza: Pieza }) {
  const { id, columna, lineas, rachas, nueva, toca, y } = dibujada;
  return (
    <div
      className="arb-tabla"
      data-nueva={si(nueva)}
      data-toca={si(toca !== null)}
      style={conVariables({ '--columna': columna, ...enFranja(dibujada) })}
      {...pieza(id)}
    >
      <span className="arb-canto" aria-hidden="true">
        {rachas.map(({ desde, cuantas }) => (
          <i key={desde} style={conVariables({ '--desde': desde, '--cuantas': cuantas })} />
        ))}
      </span>
      {lineas.map((linea) => (
        <span
          key={linea.id}
          className="arb-linea"
          data-pasada={si(linea.pasada)}
          data-toca={si(toca?.linea === linea.linea)}
          style={conVariables({ '--y': linea.y - y, '--alto': linea.alto })}
          {...pieza(linea.id)}
        >
          <b data-valor>{linea.linea}</b>
        </span>
      ))}
      {toca?.vacia === true && (
        <span className="arb-vacia" style={conVariables({ '--y': toca.y - y, '--alto': 1 })}>
          {toca.linea}
        </span>
      )}
    </div>
  );
}

function LaPagina({ renglon, pieza }: { readonly renglon: Renglon; readonly pieza: Pieza }) {
  const { pagina, entra } = renglon;
  return (
    <span
      className="arb-hoja arb-pagina"
      data-entra={si(entra)}
      data-pagina={pagina}
      style={conVariables(enFranja(renglon))}
      {...(entra ? { 'aria-hidden': true } : pieza(idDePagina(pagina)))}
    >
      <Direccion pagina={pagina} />
    </span>
  );
}

/** Lo que hay entre dos páginas y no se usa, que tampoco cuesta nada. */
function ElHueco({ hueco }: { readonly hueco: Hueco }) {
  return (
    <span className="arb-hueco" style={conVariables(enFranja(hueco))}>
      {tamano(hueco.paginas).replace('unos ', '≈ ')}
      <span className="arb-libres"> sin usar</span>
    </span>
  );
}

// ── La cuenta ──

/** Una hoja por cada 4 KiB, a la misma escala: lo que ocupan los datos y lo que ocupan las tablas. */
function Cuentas({
  estado,
  tope,
  pieza,
}: {
  readonly estado: Estado;
  readonly tope: number;
  readonly pieza: Pieza;
}) {
  const { paginas, tablas } = estado;
  const monton = (cuantas: number, clase: string) => (
    <span className="arb-monton" aria-hidden="true">
      {cuantas > 0 && (
        <i
          className={clase}
          data-juntas={si(tope > 40)}
          style={conVariables({ '--cuantas': cuantas, '--tope': tope })}
        />
      )}
    </span>
  );
  return (
    <div className="arb-cuentas" {...pieza('cuentas')}>
      <span>datos</span>
      {monton(paginas.length, 'arb-de-datos')}
      <span>{tamano(paginas.length)}</span>
      <b>tablas</b>
      {monton(tablas.length, 'arb-de-tablas')}
      <b>{tamano(tablas.length)}</b>
    </div>
  );
}

// ── La lámina ──

/** Si no cabe entera, se corre sola hasta donde está pasando algo. */
function useSeguir(pagina: number | null) {
  const rollo = useRef<HTMLDivElement>(null);
  useAlDibujar(() => {
    const elemento = rollo.current;
    if (elemento === null || pagina === null) return;
    const suya = elemento.querySelector(`[data-pagina="${pagina}"]`);
    if (suya === null) return;
    const marco = elemento.getBoundingClientRect();
    const { top, height } = suya.getBoundingClientRect();
    elemento.scrollTop += top + height / 2 - (marco.top + marco.height / 2);
  }, [pagina]);
  return rollo;
}

const POCAS = 4;
const BASTANTES = 8;

function Vista({ estado, sucesos, escena, medio, pieza }: Props) {
  const { renglones, huecos, tablas, alto } = dibujar(estado);
  const final = alAcabar(estado);
  const rollo = useSeguir(dondeMirar(estado, sucesos));
  const cuantas = Math.max(final.paginas, POCAS);
  return (
    <div
      className="arb banco__desliza"
      ref={rollo}
      data-libre={si(escena === 'libre' && medio === 'pantalla')}
      data-anchas={cuantas <= POCAS ? 'mucho' : cuantas <= BASTANTES ? 'algo' : undefined}
      style={conVariables({ '--renglones': Math.max(alto, final.alto) })}
    >
      <Cabecera tarea={estado.tarea} pieza={pieza} />
      <div className="arb-arbol">
        {tablas.map((dibujada) => (
          <LaTabla key={dibujada.id} dibujada={dibujada} pieza={pieza} />
        ))}
        {huecos.map((hueco) => (
          <ElHueco key={hueco.y} hueco={hueco} />
        ))}
        {renglones.map((renglon) => (
          <LaPagina key={renglon.pagina} renglon={renglon} pieza={pieza} />
        ))}
        {renglones.length === 0 && <span className="arb-ninguna">aún no hay ninguna</span>}
      </div>
      <Cuentas estado={estado} tope={Math.max(final.paginas, final.tablas, 8)} pieza={pieza} />
    </div>
  );
}

export default registrarVista(mesaDelArbol, {
  Vista,
  viajes,
  acciones: accionesDelLector,
  ajustes,
});
