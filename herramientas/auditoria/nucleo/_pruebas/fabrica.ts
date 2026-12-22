/** Instantáneas sintéticas para probar los análisis sin navegador. */
import type { Caja } from '../caja.ts';
import type { Control, ElementoMedido, Instantanea, TrozoDeTexto } from '../instantanea.ts';

export const caja = (x: number, y: number, ancho: number, alto: number): Caja => ({ x, y, ancho, alto });

export function instantanea(parcial: Partial<Instantanea> = {}): Instantanea {
  return {
    ventana: { ancho: 1000, alto: 800 },
    desplazamiento: { x: 0, y: 0 },
    documento: { ancho: 1000, alto: 800 },
    elementos: [],
    declaraciones: [],
    textos: [],
    escondidos: [],
    controles: [],
    tapados: [],
    cruces: [],
    desbordan: [],
    capaSuperior: [],
    fijos: [],
    lineas: [],
    elipsis: [],
    vacios: [],
    imagenesRotas: [],
    atributosInvalidos: [],
    referenciasRotas: [],
    ...parcial,
  };
}

export function elemento(selector: string, parcial: Partial<ElementoMedido> = {}): ElementoMedido {
  return {
    selector,
    descripcion: selector,
    caja: caja(0, 0, 10, 10),
    declarantes: [],
    excepcionesDeArchivo: [],
    ...parcial,
  };
}

/** Un trozo cuya caja de línea es su tinta con 2 px de aire arriba y abajo. */
export function trozo(elemento: number, tinta: Caja, parcial: Partial<TrozoDeTexto> = {}): TrozoDeTexto {
  return {
    elemento,
    grupo: `g${elemento}`,
    caja: { ...tinta, y: tinta.y - 2, alto: tinta.alto + 4 },
    tinta,
    visible: tinta,
    texto: `texto ${elemento}`,
    tamano: 16,
    negrita: false,
    color: { r: 0, g: 0, b: 0, a: 1 },
    enSvg: false,
    control: null,
    contenedor: null,
    recortes: [],
    deshabilitado: false,
    fijo: false,
    enCapaSuperior: false,
    enDesplazable: false,
    desplazables: [],
    ...parcial,
  };
}

export function control(elemento: number, caja: Caja, parcial: Partial<Control> = {}): Control {
  return {
    elemento,
    caja,
    grupo: `c${elemento}`,
    dentroDe: null,
    alcance: caja,
    tapadoPor: null,
    enLinea: false,
    desplazables: [],
    pieza: false,
    enSvg: false,
    deshabilitado: false,
    fijo: false,
    enCapaSuperior: false,
    ...parcial,
  };
}
