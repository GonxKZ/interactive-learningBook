/**
 * Zonas táctiles: que cada control se pueda tocar con el dedo sin acertar en otro.
 *
 * El tamaño se mide en la zona que de verdad responde al puntero (el medidor la busca preguntando al
 * navegador qué hay en cada punto), no en la caja del dibujo: un icono de 20 px con un relleno
 * invisible de 44 está bien. Hacen falta 44 × 44, salvo las piezas de un dibujo, que se tocan sobre
 * la figura y se conforman con 24 × 24.
 *
 * La separación sigue el criterio 2.5.8 de WCAG: un círculo de 24 px centrado en cada blanco pequeño
 * no puede tocar otro blanco ni el círculo de otro blanco pequeño. A diferencia de WCAG, los enlaces
 * dentro de una frase también se comprueban en su misma línea: dos llamadas pegadas, como «¹²», son
 * imposibles de acertar en un teléfono. De una línea a otra manda el interlineado, como en WCAG.
 */
import type { Caja } from '../caja.ts';
import type { Defecto } from '../defectos.ts';
import { cifra } from '../formato.ts';
import type { Control, Instantanea } from '../instantanea.ts';
import { implicado, nombre } from './comun.ts';
import { loQueAsoma } from './desplazados.ts';

export const BLANCO_MINIMO = 44;
export const PIEZA_MINIMA = 24;
const CIRCULO = 24;
/** Los tamaños salen de sumar fracciones de píxel: medio píxel por debajo no es más pequeño. */
const HOLGURA = 0.5;

const zona = (control: Control): Caja => control.alcance ?? control.caja;

const esPequeno = (control: Control): boolean => {
  const { ancho, alto } = zona(control);
  return ancho < CIRCULO - HOLGURA || alto < CIRCULO - HOLGURA;
};

function centro(caja: Caja): { readonly x: number; readonly y: number } {
  return { x: caja.x + caja.ancho / 2, y: caja.y + caja.alto / 2 };
}

/** Distancia de un punto al rectángulo (0 si está dentro). */
function distanciaACaja(punto: { readonly x: number; readonly y: number }, caja: Caja): number {
  const dx = Math.max(caja.x - punto.x, 0, punto.x - (caja.x + caja.ancho));
  const dy = Math.max(caja.y - punto.y, 0, punto.y - (caja.y + caja.alto));
  return Math.hypot(dx, dy);
}

function tamano(instantanea: Instantanea, control: Control): readonly Defecto[] {
  if (control.enLinea) return [];
  const minimo = control.pieza ? PIEZA_MINIMA : BLANCO_MINIMO;
  const { ancho, alto } = zona(control);
  if (ancho >= minimo - HOLGURA && alto >= minimo - HOLGURA) return [];
  return [
    {
      clase: 'blanco-pequeno',
      mensaje: `${nombre(instantanea, control.elemento)} responde en ${cifra(ancho)} × ${cifra(alto)} px (mínimo ${minimo} × ${minimo})`,
      implicados: [implicado(instantanea, control.elemento, zona(control))],
    },
  ];
}

/** Uno de los dos contiene al otro: un botón dentro de un enlace no compite con él. */
function anidados(controles: ReadonlyMap<number, Control>, a: Control, b: Control): boolean {
  const contiene = (exterior: Control, interior: Control): boolean => {
    const vistos = new Set<number>();
    for (let actual = interior.dentroDe; actual !== null && !vistos.has(actual);) {
      if (actual === exterior.elemento) return true;
      vistos.add(actual);
      actual = controles.get(actual)?.dentroDe ?? null;
    }
    return false;
  };
  return contiene(a, b) || contiene(b, a);
}

function separacion(instantanea: Instantanea, a: Control, b: Control): Defecto | null {
  const [nombreA, nombreB] = [nombre(instantanea, a.elemento), nombre(instantanea, b.elemento)];
  const implicados = [
    implicado(instantanea, a.elemento, zona(a)),
    implicado(instantanea, b.elemento, zona(b)),
  ];
  const [zonaA, zonaB] = [loQueAsoma(zona(a), a, b), loQueAsoma(zona(b), b, a)];
  if (zonaA === null || zonaB === null) return null;
  if (esPequeno(a) && esPequeno(b)) {
    const [ca, cb] = [centro(zonaA), centro(zonaB)];
    const distancia = Math.hypot(ca.x - cb.x, ca.y - cb.y);
    if (distancia >= CIRCULO) return null;
    return {
      clase: 'blancos-juntos',
      mensaje: `${nombreA} y ${nombreB} están demasiado juntos: ${cifra(distancia)} px entre sus centros (mínimo ${CIRCULO})`,
      implicados,
    };
  }
  if (!esPequeno(a) && !esPequeno(b)) return null;
  const [pequeno, grande, nombrePequeno, nombreGrande] = esPequeno(a)
    ? [zonaA, zonaB, nombreA, nombreB]
    : [zonaB, zonaA, nombreB, nombreA];
  const distancia = distanciaACaja(centro(pequeno), grande);
  if (distancia >= CIRCULO / 2) return null;
  return {
    clase: 'blancos-juntos',
    mensaje: `${nombreA} y ${nombreB} están demasiado juntos: ${cifra(distancia)} px del centro de ${nombrePequeno} al borde de ${nombreGrande} (mínimo ${CIRCULO / 2})`,
    implicados,
  };
}

/** Dos enlaces de una frase en líneas distintas: sus centros están a más de media altura en vertical. */
function enLineasDistintas(a: Control, b: Control): boolean {
  if (!a.enLinea || !b.enLinea) return false;
  const [za, zb] = [zona(a), zona(b)];
  return Math.abs(centro(za).y - centro(zb).y) >= Math.min(za.alto, zb.alto) / 2;
}

export function blancos(instantanea: Instantanea): readonly Defecto[] {
  // Lo que no responde al puntero no es un blanco: de eso avisa `tapados.ts`.
  const activos = instantanea.controles.filter(
    ({ deshabilitado, alcance }) => !deshabilitado && alcance !== null,
  );
  const porElemento = new Map(activos.map((control) => [control.elemento, control]));
  const defectos: Defecto[] = activos.flatMap((control) => tamano(instantanea, control));
  for (const [i, a] of activos.entries()) {
    for (const b of activos.slice(i + 1)) {
      if (a.fijo !== b.fijo || a.enCapaSuperior !== b.enCapaSuperior || anidados(porElemento, a, b)) continue;
      if ((!esPequeno(a) && !esPequeno(b)) || enLineasDistintas(a, b)) continue;
      const defecto = separacion(instantanea, a, b);
      if (defecto !== null) defectos.push(defecto);
    }
  }
  return defectos;
}
