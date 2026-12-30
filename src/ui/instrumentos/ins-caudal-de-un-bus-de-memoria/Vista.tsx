/**
 * El rectángulo de lo que ha llegado: los cables a lo ancho y los bits de cada uno a lo alto. Cada nanosegundo pone una capa
 * encima, y cada vez que se ponen cables, crece a lo ancho.
 */
import { mesaDelBus } from '#dominio/instrumentos/ins-caudal-de-un-bus-de-memoria/instrumento.ts';
import { MEMORIAS, porCable } from '#dominio/instrumentos/ins-caudal-de-un-bus-de-memoria/memorias.ts';
import {
  caudal,
  conTresCifras,
  entero,
  llegados,
  META,
  NANOSEGUNDOS,
  pasados,
} from '#dominio/instrumentos/ins-caudal-de-un-bus-de-memoria/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-caudal-de-un-bus-de-memoria/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { Valores } from '../formas/Valores.tsx';

type Props = PropsDeVista<typeof mesaDelBus>;

/** Hasta dónde llega el dibujo, a lo ancho y a lo alto. Caben todas las de la tabla. */
const TOPE = { cables: MEMORIAS.mi300x.cables, bits: 240 } as const;
const MARCAS = { cables: [2048, 4096, 6144, 8192], bits: [0, 100, 200] } as const;

/** Las capas que se ven: una por nanosegundo, o el trozo de cables que se puso en cada paso. */
function capasDe({ modo, cables, bits, ns }: Estado): readonly Medidas[] {
  if (modo === 'corre')
    return Array.from({ length: ns }, (_, i) => ({
      '--x': 0,
      '--ancho': cables / TOPE.cables,
      '--y': (i * bits) / TOPE.bits,
      '--alto': bits / TOPE.bits,
    }));
  const pasos = Math.round(Math.log2(cables / MEMORIAS.portatil.cables));
  return Array.from({ length: pasos + 1 }, (_, i) => {
    const hasta = MEMORIAS.portatil.cables * 2 ** i;
    const desde = i === 0 ? 0 : hasta / 2;
    return {
      '--x': desde / TOPE.cables,
      '--ancho': (hasta - desde) / TOPE.cables,
      '--y': 0,
      '--alto': (bits * NANOSEGUNDOS) / TOPE.bits,
    };
  });
}

function Rectangulo({ estado, anterior, pieza }: Pick<Props, 'estado' | 'anterior' | 'pieza'>) {
  const capas = capasDe(estado);
  const nueva = anterior !== null && capasDe(anterior).length < capas.length ? capas.length - 1 : -1;
  return (
    <div className="caudal">
      <p>bits por cada cable</p>
      <div className="caudal__marco" {...pieza('bus')}>
        {MARCAS.bits.map((bits) => {
          const donde: Medidas = { '--y': bits / TOPE.bits };
          return (
            <i key={bits} className="caudal__raya" style={donde} aria-hidden="true">
              {bits}
            </i>
          );
        })}
        <span className="caudal__hueco">
          {capas.map((medidas, i) => (
            <u key={i} style={medidas} data-nueva={i === nueva ? '' : undefined} />
          ))}
        </span>
        <b data-valor>
          {numeroEscrito(estado.cables)} × {conTresCifras(pasados(estado))} bits
        </b>
      </div>
      <p className="caudal__cables" aria-hidden="true">
        {MARCAS.cables.map((cables) => (
          <i key={cables}>{cables}</i>
        ))}
      </p>
      <p>cables</p>
    </div>
  );
}

const Vista = ({ estado, anterior, pieza, paso }: Props) => {
  const { modo, bits } = estado;
  return (
    <Dibujo paso={paso}>
      <Rectangulo estado={estado} anterior={anterior} pieza={pieza} />
      <Valores
        valores={[
          { id: 'velocidad', nombre: 'en 1 ns, por cable', valor: `${conTresCifras(bits)} bits` },
          { id: 'caudal', nombre: 'por todos', valor: `${entero(caudal(estado))} GB/s` },
          modo === 'corre'
            ? { id: 'llegado', nombre: 'ha llegado', valor: `${entero(llegados(estado))} bytes` }
            : {
                id: 'meta',
                nombre: `una ${META.nombre}`,
                valor:
                  caudal(estado) > META.gigabytes
                    ? 'pasada'
                    : `faltan ${entero(META.gigabytes - caudal(estado))} GB/s`,
              },
        ]}
        letras={28}
        pieza={pieza}
      />
    </Dibujo>
  );
};

const VELOCIDADES = Object.values(MEMORIAS)
  .map((memoria) => porCable(memoria))
  .toSorted((a, b) => a - b);

export default registrarVista(mesaDelBus, {
  Vista,
  ajustes: [
    {
      id: 'cables',
      rotulo: 'Cables',
      clase: 'elegir',
      opciones: [64, 128, 192, 256, 384, 512, 1024, 2048, 4096, 5120, 8192].map((cables) => ({
        valor: String(cables),
        rotulo: numeroEscrito(cables),
      })),
      leer: ({ cables }) => String(cables),
      poner: (configuracion, valor) => ({ ...configuracion, cables: Number(valor) }),
    },
    {
      id: 'bits',
      rotulo: 'Miles de millones de bits por segundo en cada uno',
      clase: 'elegir',
      opciones: VELOCIDADES.map((bits) => ({ valor: String(bits), rotulo: conTresCifras(bits) })),
      leer: ({ bits }) => String(bits),
      poner: (configuracion, valor) => ({ ...configuracion, bits: Number(valor) }),
    },
  ],
});
