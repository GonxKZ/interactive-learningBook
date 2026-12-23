/** Qué se mueve en cada línea, y de dónde a dónde. */
import { leerCabecera, listasConBloques } from '#dominio/instrumentos/ins-errores-paso-a-paso/glibc.ts';
import type { Estado } from '#dominio/instrumentos/ins-errores-paso-a-paso/maquina.ts';
import type { Programa } from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';
import { montonDe } from './geometria.ts';
import type { Palabra } from './geometria.ts';
import { historiaDe, usadoEn } from './historia.ts';

const palabrasDe = (programa: Programa, hechas: number): readonly (Palabra & { readonly en: number })[] =>
  (montonDe(programa, hechas, true)?.bloques ?? []).flatMap(({ cabecera, palabras }) =>
    [cabecera, ...palabras].map((una) => ({ ...una, en: una.bytes[0]?.lugar ?? 0 })),
  );

const letrasDe = ({ bytes }: Pick<Palabra, 'bytes'>): string =>
  bytes.map(({ letra, cifras }) => letra ?? (cifras === '20' ? ' ' : '·')).join('');

/** Reparte el paso entre varios viajes, uno detrás de otro. */
const deUnoEnUno = (viajes: readonly Omit<Viaje, 'tramo'>[]): readonly Viaje[] =>
  viajes.map((viaje, i) => ({ ...viaje, tramo: [i / viajes.length, (i + 1) / viajes.length] }));

/** Las palabras, de la primera a la última, y solo los bytes que toca la línea. */
function deLasLetras(
  programa: Programa,
  hechas: number,
  tocados: (lugar: number) => boolean,
): readonly { readonly id: string; readonly que: string }[] {
  return palabrasDe(programa, hechas)
    .toSorted((una, otra) => una.en - otra.en)
    .flatMap(({ id, bytes }) => {
      const suyos = bytes.filter(({ lugar }) => tocados(lugar));
      return suyos.length === 0 ? [] : [{ id, que: letrasDe({ bytes: suyos }) }];
    });
}

export function viajesDe(programa: Programa, antes: Estado, ahora: Estado): readonly Viaje[] {
  const instruccion = programa[ahora.paso - 1];
  const linea = `programa/linea-${String(ahora.paso)}`;
  if (instruccion === undefined) return [];
  const existia = new Set(palabrasDe(programa, antes.paso).map(({ id }) => id));
  switch (instruccion.clase) {
    case 'copiar': {
      const letras = deLasLetras(programa, ahora.paso, (lugar) => {
        const puesto = ahora.monton.bytes.get(lugar);
        return puesto?.autor === ahora.paso;
      });
      return deUnoEnUno(letras.map(({ id, que }) => ({ desde: linea, hacia: id, que })));
    }
    case 'imprimir': {
      const objeto = usadoEn(programa, ahora.paso);
      const largo = ahora.salida?.length ?? 0;
      if (objeto === null || largo === 0) return [];
      const letras = deLasLetras(
        programa,
        ahora.paso,
        (lugar) => lugar >= objeto.en && lugar < objeto.en + largo,
      ).filter(({ id }) => existia.has(id));
      return deUnoEnUno(letras.map(({ id, que }) => ({ desde: id, hacia: linea, que })));
    }
    case 'pedir': {
      const nuevo = ahora.objetos[antes.objetos.length];
      if (nuevo === undefined) return [];
      const deLaLista = ahora.hechos.find(({ clase }) => clase === 'saca-de-la-lista');
      const bloque = `bloque-${nuevo.en.toString(16)}`;
      if (deLaLista !== undefined && 'tamano' in deLaLista)
        return [{ desde: `lista-${String(deLaLista.tamano)}`, hacia: bloque, que: nuevo.en.toString(16) }];
      return antes.monton.cima === null ? [] : [{ desde: 'cima', hacia: bloque, que: nuevo.en.toString(16) }];
    }
    case 'liberar': {
      const objeto = usadoEn(programa, ahora.paso);
      if (objeto === null) return [];
      const tamano = String(leerCabecera(antes.monton, objeto.en).tamano);
      const cabecera = `bloque-${objeto.en.toString(16)}/cabecera`;
      if (ahora.fin !== null) return [{ desde: cabecera, hacia: linea, que: tamano }];
      const lista = listasConBloques(ahora.monton).find(
        (una) => String(una.tamano) === tamano && una.bloques.includes(objeto.en),
      );
      return lista === undefined
        ? []
        : [{ desde: cabecera, hacia: `lista-${String(lista.tamano)}`, que: tamano }];
    }
    case 'apuntar':
      return [];
  }
}

/** El estado al que se ha llegado con tantas líneas hechas, si se llega. */
export const estadoEn = (programa: Programa, hechas: number): Estado | null =>
  historiaDe(programa)[hechas] ?? null;
