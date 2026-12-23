import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';

export type Suceso =
  | {
      readonly tipo: 'lee-del-hipervisor';
      readonly fila: number;
      /** Qué tabla del hipervisor, desde 0. */
      readonly nivel: number;
      readonly fisica: number;
      /** El marco en el que está, si esta era la última tabla. */
      readonly marco: number | null;
    }
  | {
      readonly tipo: 'lee-del-invitado';
      readonly fila: number;
      readonly linea: number;
      /** La página «física» que da. */
      readonly da: number;
      /** Si es la de otra tabla. Si no, es la del dato. */
      readonly esTabla: boolean;
    }
  | {
      readonly tipo: 'ya-se-sabe';
      readonly fila: number;
      readonly fisica: number;
      readonly marco: number;
      readonly cuantas: number;
      /** Se acaba de saber al leer. Al empezar otra página, la fila ya decía lo mismo. */
      readonly esNuevo: boolean;
    }
  | { readonly tipo: 'apunta-la-fisica'; readonly fisica: number; readonly marco: number }
  | { readonly tipo: 'apunta-la-tabla'; readonly fila: number; readonly fisica: number }
  | { readonly tipo: 'conoce-la-tabla'; readonly fila: number; readonly cuantas: number }
  | { readonly tipo: 'llega'; readonly marco: number; readonly lecturas: number; readonly peor: number }
  | { readonly tipo: 'empieza'; readonly cual: number }
  | { readonly tipo: 'olvida'; readonly cuantas: number }
  | { readonly tipo: 'nada-que-olvidar' }
  | { readonly tipo: 'sin-acabar' }
  | { readonly tipo: 'traducida' }
  | { readonly tipo: 'terminado' };

const ORDINALES = ['primera', 'segunda', 'tercera', 'cuarta', 'quinta'];
const enOrden = (lugar: number): string => ORDINALES[lugar] ?? `número ${lugar + 1}`;

/** Lo que se busca en una fila: «la segunda tabla del invitado» o «el dato». */
export const deQueEsLaFila = (invitado: number, fila: number): string =>
  fila === invitado ? 'el dato' : `la ${enOrden(fila)} tabla del invitado`;

export const idDeFila = (fila: number): string => `fila-${fila + 1}`;
export const idDelHipervisor = (fila: number, nivel: number): string =>
  `${idDeFila(fila)}/hipervisor-${nivel + 1}`;
export const idDelInvitado = (fila: number): string => `${idDeFila(fila)}/invitado`;

const lecturas = (cuantas: number): string => (cuantas === 1 ? '1 lectura' : `${cuantas} lecturas`);

const CUENTA = ['cuenta', 'cuenta/esta', 'cuenta/todas'];

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'lee-del-hipervisor': {
      const { fila, nivel, fisica, marco } = suceso;
      const cual = `Se lee la ${enOrden(nivel)} tabla del hipervisor`;
      return {
        texto:
          marco === null
            ? `${cual}. Falta para saber dónde está la página «física» ${fisica}.`
            : `${cual} y sale el marco. La página «física» ${fisica} está en el ${marco}.`,
        piezas: [...(marco === null ? [] : [idDeFila(fila)]), idDelHipervisor(fila, nivel), ...CUENTA],
      };
    }
    case 'lee-del-invitado': {
      const { fila, linea, da, esTabla } = suceso;
      return {
        texto: `Ahora sí se puede leer la ${enOrden(fila)} tabla del invitado. En la línea ${linea} dice que ${
          esTabla ? 'la tabla siguiente' : 'el dato'
        } está en la página «física» ${da}, y esa dirección también hay que traducirla.`,
        piezas: [idDelInvitado(fila), idDeFila(fila + 1), ...CUENTA],
      };
    }
    case 'ya-se-sabe':
      return {
        texto: `La página «física» ${suceso.fisica} ya se tradujo antes y está en el marco ${suceso.marco}. Se ahorran ${lecturas(suceso.cuantas)}.`,
        piezas: [...(suceso.esNuevo ? [idDeFila(suceso.fila)] : []), 'cuenta/esta'],
      };
    case 'apunta-la-fisica':
      return {
        texto: `El procesador se apunta que la página «física» ${suceso.fisica} está en el marco ${suceso.marco}.`,
        piezas: ['guardado', 'guardado/fisicas'],
      };
    case 'apunta-la-tabla':
      return {
        texto: `El procesador se apunta que la ${enOrden(suceso.fila)} tabla del invitado está en la página «física» ${suceso.fisica}.`,
        piezas: ['guardado', 'guardado/tablas'],
      };
    case 'conoce-la-tabla':
      return {
        texto: `El procesador recuerda en qué página «física» está la ${enOrden(suceso.fila)} tabla del invitado y empieza por ella. Se ahorran ${lecturas(suceso.cuantas)}.`,
        piezas: ['cuenta/esta'],
      };
    case 'llega': {
      const { marco, peor } = suceso;
      const ahorro =
        suceso.lecturas === peor ? 'No se ha ahorrado ninguna.' : `Sin nada guardado serían ${peor}.`;
      return {
        texto: `El dato está en el marco ${marco}. Ha hecho falta leer ${suceso.lecturas === 1 ? '1 entrada' : `${suceso.lecturas} entradas`} para saberlo. ${ahorro}`,
      };
    }
    case 'empieza':
      return { texto: `Empieza la página ${suceso.cual + 1}.`, piezas: ['direccion', ...CUENTA] };
    case 'olvida':
      return {
        texto: `Se borra lo que estaba guardado, ${suceso.cuantas === 1 ? '1 cosa' : `${suceso.cuantas} cosas`}. Las tablas siguen donde estaban.`,
        piezas: ['guardado', 'guardado/fisicas', 'guardado/tablas'],
      };
    case 'nada-que-olvidar':
      return { texto: 'El procesador no tenía nada guardado.' };
    case 'sin-acabar':
      return { texto: 'Primero hay que acabar de traducir esta página.' };
    case 'traducida':
      return { texto: 'Esta página ya está traducida. Queda otra.' };
    case 'terminado':
      return { texto: 'Ya están traducidas todas las páginas.' };
  }
}
