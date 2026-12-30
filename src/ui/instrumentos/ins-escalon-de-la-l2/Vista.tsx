/** Arriba, los ocho huecos de la L2 con lo que hay en cada uno. Debajo, el trozo que se lee, parte a parte. */
import { mesaDelEscalon } from '#dominio/instrumentos/ins-escalon-de-la-l2/instrumento.ts';
import { MIB_POR_PARTE, partesDe, trozosDe } from '#dominio/instrumentos/ins-escalon-de-la-l2/lecturas.ts';
import { entero, idDeHueco, idDeParte, tarda } from '#dominio/instrumentos/ins-escalon-de-la-l2/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Celdas } from '../formas/Celdas.tsx';
import type { Marca, Medidas } from '../formas/comun.ts';
import { Dibujo, Zona } from '../formas/Dibujo.tsx';
import { Valores } from '../formas/Valores.tsx';

type Props = PropsDeVista<typeof mesaDelEscalon>;
type Con = Pick<Props, 'estado' | 'pieza'>;

function LaL2({ estado: { cache, ultima }, pieza }: Con) {
  const marcaDe = (hueco: number, parte: number | null): Marca | undefined => {
    if (parte === null) return 'vacia';
    if (hueco === ultima?.hueco) return ultima.dentro ? 'usada' : 'activa';
    return undefined;
  };
  return (
    <Zona titulo="En la L2">
      <Celdas
        celdas={cache.huecos.map((parte, hueco) => ({
          id: idDeHueco(hueco),
          texto: parte === null ? '' : String(parte + 1),
          marca: marcaDe(hueco, parte),
        }))}
        cifras={2}
        porFila={8}
        pieza={pieza}
      />
    </Zona>
  );
}

/** Las partes del trozo. La que está en la L2 va llena, y la que solo está en la DRAM, en hueco. */
function Leido({ estado, pieza }: Con) {
  const { cache, ultima } = estado;
  const partes = partesDe(estado);
  const medidas: Medidas = { '--partes': partes > 8 ? 8 : partes };
  return (
    <Zona titulo={`Los ${String(estado.mib)} MiB que se leen`}>
      <div className="escalon" style={medidas}>
        {trozosDe(estado).map((trozo) => (
          <span key={trozo[0]} className="escalon__trozo">
            {trozo.map((parte) => (
              <span
                key={parte}
                className="escalon__parte"
                data-dentro={cache.huecos.includes(parte) ? '' : undefined}
                data-ahora={parte === ultima?.parte ? (ultima.dentro ? 'dentro' : 'fuera') : undefined}
                {...pieza(idDeParte(parte))}
              >
                <b data-valor>{cache.huecos.includes(parte) ? 'L2' : '·'}</b>
                <small>{parte + 1}</small>
              </span>
            ))}
          </span>
        ))}
      </div>
    </Zona>
  );
}

const Vista = ({ estado, pieza, paso }: Props) => (
  <Dibujo paso={paso}>
    <LaL2 estado={estado} pieza={pieza} />
    <Leido estado={estado} pieza={pieza} />
    <Valores
      valores={[
        { id: 'de-la-dram', nombre: 'de la DRAM', valor: `${String(estado.deLaDram * MIB_POR_PARTE)} MiB` },
        { id: 'de-la-l2', nombre: 'de la L2', valor: `${String(estado.deLaL2 * MIB_POR_PARTE)} MiB` },
        { id: 'tarda', nombre: 'ha tardado', valor: `${entero(tarda(estado))} µs` },
      ]}
      letras={18}
      pieza={pieza}
    />
  </Dibujo>
);

export default registrarVista(mesaDelEscalon, {
  Vista,
  viajes: ({ sucesos }) =>
    sucesos.flatMap((suceso) =>
      suceso.tipo === 'lee' && !suceso.dentro
        ? [{ desde: idDeParte(suceso.parte), hacia: idDeHueco(suceso.hueco), que: String(suceso.parte + 1) }]
        : [],
    ),
  ajustes: [
    {
      id: 'mib',
      rotulo: 'Lo que se lee, en MiB',
      clase: 'numero',
      minimo: 8,
      maximo: 64,
      salto: MIB_POR_PARTE,
      leer: ({ mib }) => mib,
      poner: (configuracion, mib) => ({ ...configuracion, mib }),
    },
    {
      id: 'pasadas',
      rotulo: 'Cuántas veces',
      clase: 'numero',
      minimo: 1,
      maximo: 5,
      leer: ({ pasadas }) => pasadas,
      poner: (configuracion, pasadas) => ({ ...configuracion, pasadas }),
    },
    {
      id: 'partido',
      rotulo: 'Partido en trozos que quepan',
      ayuda: 'Se dan todas las pasadas a un trozo antes de ir al siguiente.',
      clase: 'activar',
      leer: ({ partido }) => partido,
      poner: (configuracion, partido) => ({ ...configuracion, partido }),
    },
  ],
});
