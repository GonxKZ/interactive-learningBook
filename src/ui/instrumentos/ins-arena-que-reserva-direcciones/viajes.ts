/** Qué datos se mueven en cada paso de la arena. */
import type {
  Estado,
  Suceso,
} from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/instrumento.ts';
import { PAGINA, cifra } from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/medidas.ts';
import type { Viaje } from '../../laboratorio/vista.ts';

const enKib = (cuantos: number): string => `${cifra(cuantos / 1024)} KiB`;
const conSigno = (signo: '+' | '−', paginas: number): string => `${signo}${enKib(paginas * PAGINA)}`;

function alPasar(suceso: Suceso): readonly Viaje[] {
  switch (suceso.tipo) {
    case 'pide': {
      const { objeto, antes, despues } = suceso;
      return [
        { desde: 'avance', hacia: `objeto-${objeto.letra}`, que: cifra(objeto.inicio) },
        ...(despues === antes
          ? []
          : [{ desde: 'avance', hacia: 'comprometido', que: `+${enKib(despues - antes)}` }]),
      ];
    }
    case 'escribe': {
      const { objeto, nuevas } = suceso;
      const [primera] = nuevas;
      if (primera === undefined) return [];
      return [
        { desde: `objeto-${objeto.letra}`, hacia: `pagina-${primera}`, que: objeto.letra, tramo: [0, 0.5] },
        {
          desde: `pagina-${primera}`,
          hacia: 'residente',
          que: conSigno('+', nuevas.length),
          tramo: [0.45, 0.95],
        },
      ];
    }
    case 'marca':
      return [{ desde: 'avance', hacia: 'marca', que: cifra(suceso.avance) }];
    case 'vuelve':
      return [{ desde: 'marca', hacia: 'avance', que: cifra(suceso.avance) }];
    case 'entrega':
      return [
        {
          desde: `pagina-${suceso.paginas[0] ?? 0}`,
          hacia: 'residente',
          que: conSigno('−', suceso.paginas.length),
        },
      ];
    case 'vacia':
    case 'no-cabe':
    case 'no-existe':
    case 'ya-escrito':
    case 'nada-que-entregar':
    case 'medida-imposible':
    case 'en-la-marca':
    case 'sin-marca':
    case 'marca-repetida':
    case 'ya-vacia':
      return [];
  }
}

export const viajesDe = ({
  sucesos,
}: {
  readonly sucesos: readonly Suceso[];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] => sucesos.flatMap(alPasar);
