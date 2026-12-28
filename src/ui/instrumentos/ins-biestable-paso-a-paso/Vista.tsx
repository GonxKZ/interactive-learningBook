/**
 * Arriba, el circuito como está ahora, con la salida que vuelve a la entrada. Abajo, lo que ha ido valiendo: en el
 * dibujo se ve por qué cambia una puerta, y en el cronograma, qué queda cuando los mandos ya se han soltado.
 */
import { mesaDelBiestable } from '#dominio/instrumentos/ins-biestable-paso-a-paso/instrumento.ts';
import { ventanasDelFlanco } from '#dominio/instrumentos/ins-biestable-paso-a-paso/lecturas.ts';
import { redDe } from '#dominio/instrumentos/ins-biestable-paso-a-paso/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-biestable-paso-a-paso/motor.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import { Cronograma } from '../cronograma/Cronograma.tsx';
import type { Senal } from '../cronograma/Cronograma.tsx';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo, Frase } from '../formas/Dibujo.tsx';
import { Circuito } from './Circuito.tsx';
import { columnasDe, comoSigue, senalesDe } from './textos.ts';

type Props = PropsDeVista<typeof mesaDelBiestable>;

const enLista = (nombres: readonly string[]): string =>
  `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1) ?? ''}`;

/** Cada señal con lo que ha valido, y en la de D, los pasos de alrededor de cada flanco. */
function loQueHanValido(estado: Estado): readonly Senal[] {
  const pasos = [...estado.historia, estado.bits];
  return senalesDe(estado).map(({ punto, nombre }) => ({
    nombre,
    llena: pasos.map((bits) => bits[punto] === 1),
    ...(punto === 'd' && {
      ventanas: ventanasDelFlanco(estado).map(({ desde, hasta, cumplida }) => ({
        desde,
        hasta,
        mal: !cumplida,
      })),
    }),
  }));
}

function Vista(props: Props) {
  const { estado, configuracion, paso, pasos } = props;
  const ventana = ventanasDelFlanco(estado).at(-1);
  const renglones = estado.circuito === 'flanco' ? 2 : 1;
  const senales = loQueHanValido(estado);
  const medidas: Medidas = { '--filas': senales.length, '--renglones': renglones };
  return (
    <div className="biestable" style={medidas}>
      <Dibujo paso={paso}>
        <Circuito {...props} />
        <Frase renglones={renglones}>
          {!estado.quieto && <i className="biestable__muestra" />}
          {comoSigue(estado)}
          {ventana !== undefined && (
            <>
              <br />
              <i className="biestable__muestra cronograma__muestra" />
              {ventana.cumplida ? 'D no ha cambiado en lo rayado.' : 'D ha cambiado en lo rayado.'}
            </>
          )}
        </Frase>
        <Cronograma
          senales={senales}
          columnas={columnasDe(pasos, configuracion)}
          dice={`Lo que han valido ${enLista(senales.map(({ nombre }) => nombre))} hasta el paso ${estado.paso}`}
        />
      </Dibujo>
    </div>
  );
}

/** Los puntos que valen otra cosa que en el paso anterior: son los que obligan a cambiar a alguna puerta. */
const recienCambiados = ({ historia, bits }: Estado): ReadonlySet<string> => {
  const antes = historia.at(-1);
  return new Set(Object.keys(bits).filter((punto) => antes !== undefined && antes[punto] !== bits[punto]));
};

export default registrarVista(mesaDelBiestable, {
  Vista,
  viajes: ({ sucesos, anterior }) => {
    const nuevos = recienCambiados(anterior);
    const red = redDe(anterior);
    return sucesos.flatMap((suceso): readonly Viaje[] => {
      if (suceso.tipo !== 'paso') return [];
      return suceso.cambian.flatMap(({ punto }) => {
        const entradas = [...new Set(red.find(({ salida }) => salida === punto)?.entradas)];
        const culpables = entradas.filter((entrada) => nuevos.has(entrada));
        return (culpables.length > 0 ? culpables : entradas).map((desde) => ({
          desde,
          hacia: punto,
          que: String(anterior.bits[desde] ?? 1),
          tramo: [0, 0.5] as const,
        }));
      });
    });
  },
});
