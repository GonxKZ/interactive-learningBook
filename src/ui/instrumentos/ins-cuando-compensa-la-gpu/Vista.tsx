/** Dos carriles en el mismo tiempo, el de la CPU y el de la GPU. En uno de los dos, la primera y la última parte son el viaje. */
import { ejeDe, enTiempo } from '#dominio/instrumentos/comun-tiempos/tiempos.ts';
import {
  LADOS,
  mudanza,
  PUNTOS,
  tarda,
  una,
} from '#dominio/instrumentos/ins-cuando-compensa-la-gpu/cuentas.ts';
import type { Lado } from '#dominio/instrumentos/ins-cuando-compensa-la-gpu/cuentas.ts';
import { mesaDeCompensa } from '#dominio/instrumentos/ins-cuando-compensa-la-gpu/instrumento.ts';
import {
  idDeCarril,
  LA,
  lleva,
  primero,
  quienMueve,
} from '#dominio/instrumentos/ins-cuando-compensa-la-gpu/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-cuando-compensa-la-gpu/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Carriles } from '../formas/Carriles.tsx';
import type { Tramo } from '../formas/Carriles.tsx';
import { Dibujo, Zona } from '../formas/Dibujo.tsx';
import { Valores } from '../formas/Valores.tsx';

type Props = PropsDeVista<typeof mesaDeCompensa>;

/** La ida, las transformadas una detrás de otra y la vuelta. */
function tramosDe(estado: Estado, lado: Lado): readonly Tramo[] {
  const [viaje, cada] = [mudanza(lado, estado) / 2, una(lado, estado)];
  if (estado.hechas === 0) return [];
  const acaba = viaje + estado.hechas * cada;
  return [
    ...(viaje > 0 ? [{ desde: 0, hasta: viaje, marca: 'usada', texto: 'llevar' } as const] : []),
    ...Array.from({ length: estado.hechas }, (_, cual): Tramo => ({
      desde: viaje + cual * cada,
      hasta: viaje + (cual + 1) * cada,
      marca: 'activa',
      texto: String(cual + 1),
    })),
    ...(viaje > 0 ? [{ desde: acaba, hasta: acaba + viaje, marca: 'usada', texto: 'traer' } as const] : []),
  ];
}

const Vista = ({ estado, pieza, paso }: Props) => {
  const nada = estado.hechas === 0;
  const delante = primero(estado);
  const deMas = Math.abs(lleva(estado, 'cpu') - lleva(estado, 'gpu'));
  const hasta = Math.max(...LADOS.map((lado) => tarda(lado, estado, estado.veces)));
  const { unidad, escribir } = ejeDe(hasta);
  return (
    <Dibujo paso={paso}>
      <Zona titulo={`Una detrás de otra, en ${unidad}`}>
        <Carriles
          carriles={LADOS.map((lado) => ({
            id: idDeCarril(lado),
            nombre: lado === 'cpu' ? 'CPU' : 'GPU',
            tramos: tramosDe(estado, lado),
          }))}
          hasta={hasta}
          escribir={escribir}
          pieza={pieza}
        />
      </Zona>
      <div className="compensa">
        <Valores
          valores={[
            {
              id: 'van',
              nombre: 'transformadas',
              valor: `${String(estado.hechas)} de ${String(estado.veces)}`,
            },
            {
              id: 'mudanza',
              nombre: 'llevar y traer los datos',
              valor: nada ? '…' : enTiempo(mudanza(quienMueve(estado), estado)),
            },
            {
              id: 'primero',
              nombre: 'acaba antes',
              valor: delante === null ? '…' : `${LA[delante]}, por ${enTiempo(deMas)}`,
            },
          ]}
          letras={34}
          pieza={pieza}
        />
      </div>
    </Dibujo>
  );
};

export default registrarVista(mesaDeCompensa, {
  Vista,
  ajustes: [
    {
      id: 'puntos',
      rotulo: 'Puntos que tiene cada una',
      clase: 'elegir',
      opciones: PUNTOS.map((puntos) => ({ valor: String(puntos), rotulo: numeroEscrito(puntos) })),
      leer: ({ puntos }) => String(puntos),
      poner: (configuracion, valor) => ({ ...configuracion, puntos: Number(valor) }),
    },
    {
      id: 'veces',
      rotulo: 'Cuántas seguidas',
      clase: 'elegir',
      opciones: [1, 2, 4, 8, 16].map((veces) => ({ valor: String(veces), rotulo: String(veces) })),
      leer: ({ veces }) => String(veces),
      poner: (configuracion, valor) => ({ ...configuracion, veces: Number(valor) }),
    },
    {
      id: 'datos',
      rotulo: 'Dónde están los datos',
      clase: 'elegir',
      opciones: LADOS.map((lado) => ({ valor: lado, rotulo: `En ${LA[lado]}` })),
      leer: ({ datos }) => datos,
      poner: (configuracion, valor) => ({
        ...configuracion,
        datos: LADOS.find((lado) => lado === valor) ?? configuracion.datos,
      }),
    },
    {
      id: 'deprisa',
      rotulo: 'Operaciones por segundo de la CPU',
      clase: 'elegir',
      opciones: [
        { valor: '10', rotulo: '10\u202f000 millones' },
        { valor: '30', rotulo: '30\u202f000 millones' },
        { valor: '100', rotulo: '100\u202f000 millones' },
        { valor: '300', rotulo: '300\u202f000 millones' },
      ],
      leer: ({ deprisa }) => String(deprisa),
      poner: (configuracion, valor) => ({ ...configuracion, deprisa: Number(valor) }),
    },
  ],
});
