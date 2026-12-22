/**
 * Traza al construir las líneas de los vínculos entre piezas, una vez por cada vista de la lámina.
 *
 * Desde cada vista (el dibujo entero, o una pieza abierta) se leen sus partes. Un vínculo de una de
 * ellas se dibuja hasta la otra pieza si se ve, hasta la parte cerrada que la contiene si está dentro de
 * otra, o hasta el borde de la vista si está fuera. Las líneas esquivan las demás piezas y los rótulos, y
 * el verbo se escribe junto a la línea cuando cabe sin pisar nada. Así el navegador no calcula ningún
 * camino: solo enseña el que toca.
 */
import { indexarAnatomia } from '#dominio/anatomia/anatomia.ts';
import type { Anatomia } from '#dominio/anatomia/anatomia.ts';
import { extremoVisible } from '#dominio/anatomia/exploracion.ts';
import type { Extremo } from '#dominio/anatomia/exploracion.ts';
import { ampliar, contiene, seSolapan } from '#dominio/anatomia/geometria.ts';
import type { Caja, Punto } from '#dominio/anatomia/geometria.ts';
import { LECTURAS } from '#dominio/anatomia/relacion.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';
import { colocarVerbo, puntasDe, trazarCamino } from '#dominio/anatomia/trazado.ts';
import type { Segmento } from '#dominio/anatomia/trazado.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { cuerpoPorNivel } from '../dibujo/componer.ts';
import { piezasDe } from '../dibujo/escena.ts';
import type { ElementoDeEscena, Escena, PiezaEnEscena, RotuloEnEscena } from '../dibujo/escena.ts';
import { alturasDe, medirTexto } from '../dibujo/letra/tipografias.ts';
import type { VinculoPintado } from '../dibujo/pintar.tsx';

export interface VinculosTrazados {
  readonly vinculos: readonly VinculoPintado[];
  readonly problemas: readonly string[];
}

/** Distancia mínima entre una línea y lo que esquiva, a la escala de las piezas que se ven. */
const HOLGURA = 4;
/** Lo que se aparta un verbo de las líneas que se encienden con la suya. */
const AIRE_DE_LA_LINEA = 2;
const PESO_DEL_VERBO = 400;

/** Formas y rótulos de la escena con su caja, estén donde estén. */
function cajasSueltas(elementos: readonly ElementoDeEscena[]): readonly Caja[] {
  return elementos.flatMap((elemento): readonly Caja[] => {
    if (elemento.tipo === 'forma' || elemento.tipo === 'rotulo') return [elemento.caja];
    if (elemento.tipo === 'pieza' || elemento.tipo === 'capa') return cajasSueltas(elemento.hijos);
    return [];
  });
}

function verboDe(relacion: Relacion, anatomia: Anatomia): string {
  const matiz = anatomia.matices?.find(({ id }) => id === relacion.matiz);
  return matiz?.directa ?? LECTURAS[relacion.tipo].directa;
}

/** Aire a cada lado del verbo, dentro de su fondo, en fracciones del cuerpo. */
const AIRE_DEL_VERBO = 0.4;

function rotuloDelVerbo(texto: string, cuerpo: number, caja: Caja): RotuloEnEscena {
  const estilo = { letra: 'interfaz', peso: PESO_DEL_VERBO } as const;
  return {
    tipo: 'rotulo',
    para: null,
    letra: 'interfaz',
    peso: PESO_DEL_VERBO,
    cuerpo,
    renglones: [
      {
        texto,
        x: caja.x + AIRE_DEL_VERBO * cuerpo,
        base: caja.y + alturasDe(estilo).ascendente * cuerpo,
        ancho: medirTexto(texto, estilo, cuerpo),
      },
    ],
    ancla: 'start',
    caja,
    numero: null,
    llamada: null,
    clase: 'verbo',
  };
}

/**
 * Lado del marco que mira hacia una pieza que está fuera de él: la línea sale por donde está la otra
 * pieza, no por el lado más cercano. Sin la otra pieza a la vista, cualquier lado vale.
 */
function bordeHacia(marco: Caja, otra: Caja | null): Caja {
  if (otra === null) return marco;
  const dx = (otra.x + otra.ancho / 2 - (marco.x + marco.ancho / 2)) / marco.ancho;
  const dy = (otra.y + otra.alto / 2 - (marco.y + marco.alto / 2)) / marco.alto;
  if (Math.abs(dy) >= Math.abs(dx)) {
    return { x: marco.x, y: dy < 0 ? marco.y : marco.y + marco.alto, ancho: marco.ancho, alto: 0 };
  }
  return { x: dx < 0 ? marco.x : marco.x + marco.ancho, y: marco.y, ancho: 0, alto: marco.alto };
}

interface Vista {
  readonly id: IdPieza | null;
  readonly marco: Caja;
  readonly partes: readonly PiezaEnEscena[];
  /** Escala a la que están dibujadas sus partes: la holgura y el verbo se miden con ella. */
  readonly escala: number;
  readonly nivel: number;
}

function vistasDe(escena: Escena, dibujadas: ReadonlyMap<IdPieza, PiezaEnEscena>): readonly Vista[] {
  const lienzo = { x: 0, y: 0, ancho: escena.ancho, alto: escena.alto };
  const partesDe = (id: IdPieza | null): readonly PiezaEnEscena[] =>
    [...dibujadas.values()].filter((pieza) => pieza.dentroDe === id);
  const vistas: Vista[] = [];
  for (const id of [null, ...dibujadas.keys()]) {
    const partes = partesDe(id);
    if (partes.length === 0) continue;
    const marco = id === null ? lienzo : (dibujadas.get(id)?.caja ?? lienzo);
    const escala = Math.min(...partes.map((parte) => parte.escala));
    vistas.push({ id, marco, partes, escala, nivel: partes[0]?.nivel ?? 1 });
  }
  return vistas;
}

interface Trazado {
  readonly relacion: Relacion;
  /** Su posición en `anatomia.relaciones`. */
  readonly numero: number;
  readonly camino: readonly Punto[];
}

/** Se encienden juntos los vínculos de la pieza que se mira. */
const seVenALaVez = (una: Relacion, otra: Relacion): boolean =>
  [una.desde, una.hacia].some((id) => id === otra.desde || id === otra.hacia);

/** Cada tramo de una línea, con el aire que se le deja a cada lado: una caja sin grueso no la pisa nadie. */
const tramosDe = (camino: readonly Punto[], aire: number): readonly Caja[] =>
  camino.slice(1).map((b, i) => {
    const a = camino[i] ?? b;
    const linea = {
      x: Math.min(a.x, b.x),
      y: Math.min(a.y, b.y),
      ancho: Math.abs(b.x - a.x),
      alto: Math.abs(b.y - a.y),
    };
    return ampliar(linea, aire);
  });

export function trazarVinculos(escena: Escena, anatomia: Anatomia): VinculosTrazados {
  const indice = indexarAnatomia(anatomia);
  const dibujadas = new Map(piezasDe(escena.elementos).map((pieza) => [pieza.id, pieza]));
  const vinculos: VinculoPintado[] = [];
  const problemas: string[] = [];

  for (const vista of vistasDe(escena, dibujadas)) {
    const legibles = new Set(vista.partes.map(({ id }) => id));
    const cajaDe = (extremo: Extremo, id: IdPieza): Caja | null => {
      if (extremo.tipo === 'pieza' || extremo.tipo === 'dentro') {
        return dibujadas.get(extremo.id)?.caja ?? null;
      }
      return bordeHacia(vista.marco, dibujadas.get(id)?.caja ?? null);
    };
    // Lo que una línea de esta vista no puede tapar: sus partes, y lo que está en la vista fuera de ellas.
    const dentroDeUnaParte = (caja: Caja): boolean =>
      vista.partes.some((parte) => contiene(parte.caja, caja));
    const obstaculos = [
      ...vista.partes.map(({ caja }) => caja),
      ...cajasSueltas(escena.elementos).filter(
        // La pieza abierta y las que la contienen son el fondo de la vista, no algo que esquivar.
        (caja) => seSolapan(caja, vista.marco) && !contiene(caja, vista.marco) && !dentroDeUnaParte(caja),
      ),
    ];
    const ocupados: Segmento[] = [];
    const trazados: Trazado[] = [];
    const cuerpo = Math.max(11, Math.round(cuerpoPorNivel(vista.nivel) * 0.8)) * vista.escala;
    const { ascendente, descendente } = alturasDe({ letra: 'interfaz', peso: PESO_DEL_VERBO });

    anatomia.relaciones.forEach((relacion, numero) => {
      if (relacion.enLamina !== undefined) return;
      const [a, b] = [
        extremoVisible(relacion.desde, vista.id, indice),
        extremoVisible(relacion.hacia, vista.id, indice),
      ];
      // Con la pieza abierta, un vínculo con ella misma no va a ninguna parte: se lee en su ficha.
      if (a.tipo === 'marco' || b.tipo === 'marco') return;
      if (!legibles.has(relacion.desde) && !legibles.has(relacion.hacia)) return;
      const [desde, hacia] = [cajaDe(a, relacion.desde), cajaDe(b, relacion.hacia)];
      // Dos extremos en la misma caja: el vínculo queda dentro de una pieza cerrada y se ve al abrirla.
      if (desde === null || hacia === null || desde === hacia) return;
      const camino = trazarCamino({
        desde,
        hacia,
        obstaculos,
        lienzo: vista.marco,
        holgura: HOLGURA * vista.escala,
        ocupados,
      });
      const lectura = `«${relacion.desde} ${LECTURAS[relacion.tipo].directa} ${relacion.hacia}»`;
      if (camino === null) {
        const donde = vista.id === null ? 'en el dibujo entero' : `dentro de «${vista.id}»`;
        problemas.push(`No hay por dónde dibujar ${lectura} ${donde}: deja un pasillo entre las piezas`);
        return;
      }
      for (let i = 1; i < camino.length; i += 1) {
        const [p, q] = [camino[i - 1], camino[i]];
        if (p !== undefined && q !== undefined) ocupados.push({ a: p, b: q });
      }
      trazados.push({ relacion, numero, camino });
    });

    // Los verbos, cuando ya están todas las líneas: así ninguno se escribe encima de otra que se ve a la vez.
    const verbosPuestos: Caja[] = [];
    for (const { relacion, numero, camino } of trazados) {
      const texto = verboDe(relacion, anatomia);
      const medida = {
        ancho:
          medirTexto(texto, { letra: 'interfaz', peso: PESO_DEL_VERBO }, cuerpo) +
          2 * AIRE_DEL_VERBO * cuerpo,
        alto: (ascendente + descendente) * cuerpo,
      };
      const lineas = trazados
        .filter((otro) => otro.relacion !== relacion && seVenALaVez(otro.relacion, relacion))
        .flatMap((otro) => tramosDe(otro.camino, AIRE_DE_LA_LINEA * vista.escala));
      const caja = colocarVerbo(camino, medida, [...obstaculos, ...verbosPuestos, ...lineas], vista.marco);
      if (caja !== null) verbosPuestos.push(caja);
      const { inicio, fin } = puntasDe(relacion.tipo);
      vinculos.push({
        vista: vista.id,
        relacion: numero,
        tipo: relacion.tipo,
        desde: relacion.desde,
        hacia: relacion.hacia,
        puntos: camino,
        inicio,
        fin,
        verbo: caja === null ? null : rotuloDelVerbo(texto, cuerpo, caja),
      });
    }
  }
  return { vinculos, problemas };
}

/** Todos los rótulos de los vínculos, para comprobar que se leen. */
export const rotulosDeVinculos = (vinculos: readonly VinculoPintado[]): readonly RotuloEnEscena[] =>
  vinculos.flatMap(({ verbo }) => (verbo === null ? [] : [verbo]));
