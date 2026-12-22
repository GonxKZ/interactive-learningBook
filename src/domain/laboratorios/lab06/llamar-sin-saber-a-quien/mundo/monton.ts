/** Listas y objetos en el montón de la glibc, que comparten C, C++ y Rust. */
import type { Figura, TipoDeFigura } from '../../comun/figuras.ts';
import { FIGURAS, tiposDe } from '../../comun/figuras.ts';
import { trozoDeMalloc } from '../../comun/monton.ts';
import type { Visita } from '../tipos.ts';
import { numerar } from './obra.ts';
import type { NuevaPalabra, Obra, Plano } from './obra.ts';

const ANTERIOR_EN_USO = 1;
const CABECERA = 8;

/** Una lista de la que cuelgan los objetos: una sola para todos o una para cada tipo. */
export interface Reparto {
  readonly porTipo: boolean;
  /** Los objetos van dentro de la lista, sin punteros. */
  readonly dentro: boolean;
  readonly bytesPorElemento: number;
  readonly elemento?: (
    objeto: string,
    tipo: TipoDeFigura,
    vista: number,
  ) => readonly Omit<NuevaPalabra, 'corto' | 'nombre'>[];
}

export interface Monton {
  /** Lo que devuelve `malloc`, con su palabra de tamaño delante. */
  readonly pedir: (corto: string, bytes: number, colocar: (direccion: number) => void) => void;
  readonly fin: () => number;
}

export function crearMonton(obra: Obra, desde: number): Monton {
  let direccion = desde;
  return {
    pedir: (corto, bytes, colocar) => {
      const trozo = trozoDeMalloc(bytes);
      colocar(direccion);
      obra.palabra(corto, {
        corto: 'trozo',
        nombre: 'Tamaño del trozo',
        papel: 'trozo',
        desplazamiento: 0 - CABECERA,
        octetos: 8,
        valor: { entero: trozo + ANTERIOR_EN_USO },
      });
      for (let sobra = bytes; sobra < trozo - CABECERA; sobra += 8) {
        obra.palabra(corto, {
          corto: `sobra-${sobra}`,
          nombre: 'Sitio de más',
          papel: 'sobrante',
          desplazamiento: sobra,
          octetos: 8,
          valor: { entero: 0 },
        });
      }
      direccion += trozo;
    },
    fin: () => direccion,
  };
}

/** Pide primero las listas y después los objetos, uno a uno, como hacen los tres programas. */
export function colocarFiguras(
  obra: Obra,
  monton: Monton,
  figuras: readonly Figura[],
  planos: Readonly<Record<TipoDeFigura, Plano>>,
  { porTipo, dentro, bytesPorElemento, elemento }: Reparto,
): readonly Visita[] {
  const numeradas = numerar(figuras);
  const listas = porTipo
    ? tiposDe(figuras).map((tipo) => ({
        corto: `lista-${tipo}`,
        nombre: `Lista de \`${FIGURAS[tipo].clase}\``,
        bucle: `sumar-${tipo}`,
        suyas: numeradas.filter((figura) => figura.tipo === tipo),
      }))
    : [{ corto: 'lista', nombre: 'La lista', bucle: 'sumar', suyas: numeradas }];
  const sitios = listas.flatMap((lista) => {
    let base = 0;
    const [primera] = lista.suyas;
    const bytes = dentro && primera !== undefined ? planos[primera.tipo].tamano : bytesPorElemento;
    const tamano = bytes * lista.suyas.length;
    monton.pedir(lista.corto, tamano, (direccion) => {
      base = direccion;
      obra.bloque(lista.corto, {
        nombre: lista.nombre,
        papel: 'lista',
        direccion,
        tamano,
        figura: porTipo ? (primera?.tipo ?? null) : null,
      });
    });
    return lista.suyas.map((figura, posicion) => ({
      figura,
      lista,
      elemento: base + bytes * posicion,
      posicion,
    }));
  });
  for (const { numero, ...figura } of numeradas) {
    const corto = `objeto-${numero}`;
    const plano = planos[figura.tipo];
    const sitio = sitios.find((uno) => uno.figura.numero === numero);
    if (dentro) {
      if (sitio !== undefined) {
        obra.objeto(corto, numero, figura, { plano, direccion: sitio.elemento, dentroDe: sitio.lista.corto });
      }
      continue;
    }
    monton.pedir(corto, plano.tamano, (direccion) => {
      obra.objeto(corto, numero, figura, { plano, direccion });
    });
  }
  for (const { figura, lista, posicion } of sitios) {
    const corto = `objeto-${figura.numero}`;
    for (const palabra of elemento?.(corto, figura.tipo, planos[figura.tipo].vista) ?? []) {
      const esTabla = palabra.papel === 'tabla-del-elemento';
      obra.palabra(lista.corto, {
        ...palabra,
        corto: `${posicion + 1}${esTabla ? '-tabla' : ''}`,
        nombre: `Elemento ${posicion + 1}${esTabla ? ', su tabla' : ''}`,
        desplazamiento: bytesPorElemento * posicion + palabra.desplazamiento,
      });
    }
  }
  return sitios.map(({ figura: { numero, ...figura }, lista, elemento: direccion }) => ({
    objeto: obra.id(`objeto-${numero}`),
    figura,
    elemento: direccion,
    bucle: obra.id(lista.bucle),
    principio: obra.direccionDe(`objeto-${numero}`),
  }));
}
