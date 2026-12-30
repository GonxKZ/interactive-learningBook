/** Dos carriles en el mismo tiempo: el de dar las órdenes y el de los datos. Donde uno está vacío, trabaja el otro. */
import { ejeDe } from '#dominio/instrumentos/comun-tiempos/tiempos.ts';
import {
  FIJO,
  laPeor,
  llevando,
  MAS_COPIAS,
  unaCopia,
} from '#dominio/instrumentos/ins-tiempo-de-una-copia/copias.ts';
import { mesaDeLaCopia } from '#dominio/instrumentos/ins-tiempo-de-una-copia/instrumento.ts';
import {
  daDeMedia,
  enBytes,
  enTiempo,
  llegados,
  llenoEscrito,
  pasado,
} from '#dominio/instrumentos/ins-tiempo-de-una-copia/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-tiempo-de-una-copia/motor.ts';
import { escritor } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Carriles } from '../formas/Carriles.tsx';
import type { Marca } from '../formas/comun.ts';
import { Dibujo, Zona } from '../formas/Dibujo.tsx';
import { Valores } from '../formas/Valores.tsx';

type Props = PropsDeVista<typeof mesaDeLaCopia>;

const conDosCifras = escritor({ maximumSignificantDigits: 2 });

/** Un trozo por copia, desde donde empieza y con lo que dura. */
const trozosDe = (estado: Estado, desde: number, dura: number, marca: Marca) =>
  Array.from({ length: estado.hechas }, (_, cual) => {
    const empieza = cual * unaCopia(estado) + desde;
    return { desde: empieza, hasta: empieza + dura, marca };
  });

const Vista = ({ estado, pieza, paso }: Props) => {
  const nada = estado.hechas === 0;
  const hasta = laPeor(estado);
  const { unidad, escribir } = ejeDe(hasta / 1000);
  return (
    <Dibujo paso={paso}>
      <Zona titulo={`Quién trabaja en cada momento, en ${unidad}`}>
        <Carriles
          carriles={[
            { id: 'ordenes', nombre: 'dar la orden', tramos: trozosDe(estado, 0, FIJO, 'apagada') },
            {
              id: 'datos',
              nombre: 'llevar datos',
              tramos: trozosDe(estado, FIJO, llevando(estado), 'activa'),
            },
          ]}
          hasta={hasta}
          escribir={(us) => escribir(us / 1000)}
          pieza={pieza}
        />
      </Zona>
      <Valores
        valores={[
          {
            id: 'llegado',
            nombre: 'han llegado',
            valor: nada ? `0 de ${enBytes(estado.bytes)}` : enBytes(llegados(estado)),
          },
          { id: 'tarda', nombre: 'en', valor: nada ? '…' : enTiempo(pasado(estado)) },
          { id: 'lleno', nombre: 'el enlace lleva datos', valor: nada ? '…' : `el ${llenoEscrito(estado)}` },
          { id: 'media', nombre: 'de media', valor: nada ? '…' : `${conDosCifras(daDeMedia(estado))} GB/s` },
        ]}
        letras={30}
        pieza={pieza}
      />
    </Dibujo>
  );
};

export default registrarVista(mesaDeLaCopia, {
  Vista,
  ajustes: [
    {
      id: 'bytes',
      rotulo: 'Cuánto hay que llevar',
      clase: 'elegir',
      opciones: [4096, 65_536, 131_072, 2 ** 20, 2 ** 22, 2 ** 24, 2 ** 28].map((bytes) => ({
        valor: String(bytes),
        rotulo: enBytes(bytes),
      })),
      leer: ({ bytes }) => String(bytes),
      poner: (configuracion, valor) => ({ ...configuracion, bytes: Number(valor) }),
    },
    {
      id: 'copias',
      rotulo: 'En cuántas copias',
      clase: 'elegir',
      opciones: [1, 2, 4, 8, MAS_COPIAS].map((copias) => ({ valor: String(copias), rotulo: String(copias) })),
      leer: ({ copias }) => String(copias),
      poner: (configuracion, valor) => ({ ...configuracion, copias: Number(valor) }),
    },
  ],
});
