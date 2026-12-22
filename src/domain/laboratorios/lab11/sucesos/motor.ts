/** El motor de la mesa: junta el servidor, lo que se cuenta de él, sus piezas y lo que siempre es cierto. */
import type { Invariante, Motor } from '../../nucleo/motor.ts';
import { describir, enCifras, narrar } from './narrar.ts';
import { buzonDe, copiadosSinRecoger } from './nucleo.ts';
import { examinar, olvidadas, piezas } from './piezas.ts';
import { iniciar, nucleosLibres, reducir, siguiente } from './reducir.ts';
import type { AccionDeSucesos, ConfiguracionDeSucesos, EstadoDeSucesos, SucesoDeSucesos } from './tipos.ts';

/** Si el hilo de los avisos va a tener que pararse con una petición, tal como está montado el servidor. */
function seParara({ configuracion, conexiones }: EstadoDeSucesos): boolean {
  const { modo, grupo } = configuracion;
  if (modo === 'hilo-por-cliente' || grupo > 0) return false;
  return conexiones.some(({ calculo, disco }) => calculo > 0 || (modo === 'reactor' && disco > 0));
}

/** El hilo de los avisos está dormido en el disco o calculando. */
const estaParado = ({ hilos }: EstadoDeSucesos): boolean =>
  hilos.some(({ papel, fase, tareas }) => {
    if (papel !== 'avisos') return false;
    return (
      (fase.tipo === 'dormido' && fase.espera === 'disco') ||
      (fase.tipo === 'ocupado' && tareas[0]?.tipo === 'calcular')
    );
  });

/** Alguien ha hablado, nadie lo atiende y todos los hilos duermen con clientes que callan. */
const todosEsperanACallados = ({ hilos, puerta, nucleo }: EstadoDeSucesos): boolean =>
  puerta.some((conexion) => buzonDe(nucleo, conexion).bytes > 0) &&
  hilos.every(({ fase }) => fase.tipo === 'dormido' && fase.espera === 'cliente');

const INVARIANTES: readonly Invariante<EstadoDeSucesos>[] = [
  {
    nombre: 'cada byte que ha llegado está en el sistema, en el programa o en una conexión ya cerrada',
    seCumple: ({ conexiones, nucleo }) =>
      conexiones.every(({ cerrada, enviados, recibidos }, indice) => {
        const enElSistema = buzonDe(nucleo, indice).bytes + copiadosSinRecoger(nucleo, indice);
        return cerrada || enviados === enElSistema + recibidos;
      }),
  },
  {
    nombre: 'nunca trabajan más hilos que núcleos hay, ni queda un núcleo libre con un hilo esperándolo',
    seCumple: (estado) => {
      const libres = nucleosLibres(estado);
      return libres >= 0 && (libres === 0 || estado.turno.length === 0);
    },
  },
  {
    nombre: 'si una conexión tiene algo sin leer, alguien se va a enterar',
    seCumple: (estado) => olvidadas(estado).length === 0,
    exigible: ({ configuracion }) =>
      configuracion.modo !== 'reactor' || configuracion.aviso === 'nivel' || configuracion.apurar,
  },
  {
    nombre: 'el hilo que recoge los avisos nunca se para con una sola petición',
    seCumple: (estado) => !estaParado(estado),
    exigible: (estado) => !seParara(estado),
  },
  {
    nombre: 'nadie que ya ha hablado espera a que hable otro',
    seCumple: (estado) => !todosEsperanACallados(estado),
    exigible: ({ configuracion }) =>
      configuracion.modo !== 'hilo-por-cliente' || configuracion.hilos >= configuracion.conexiones,
  },
];

export const motorDeSucesos: Motor<
  ConfiguracionDeSucesos,
  EstadoDeSucesos,
  AccionDeSucesos,
  SucesoDeSucesos
> = {
  id: 'lab11/sucesos',
  iniciar,
  reducir,
  siguiente,
  describir,
  reloj: { momento: ({ ahora }) => ahora, describir: (momento) => `${enCifras(momento)} µs` },
  narrar,
  piezas,
  examinar,
  invariantes: INVARIANTES,
};
