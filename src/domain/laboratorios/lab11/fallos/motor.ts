/** El motor de la mesa: entrega cada estado, acción y suceso a la mitad que lo entiende. */
import type { Invariante, Motor } from '../../nucleo/motor.ts';
import { avanzarCarga, destinosEnUso, iniciarCarga, siguienteDeCarga } from './carga/motor.ts';
import { describirCarga, enCifras, narrarCarga } from './carga/narrar.ts';
import { examinarCarga, piezasDeCarga } from './carga/piezas.ts';
import type { AccionDeCarga, EstadoDeCarga, SucesoDeCarga } from './carga/tipos.ts';
import { CLASES } from './carga/tipos.ts';
import {
  alternativasDeCompra,
  avanzarCompra,
  iniciarCompra,
  quieta,
  saldo,
  siguienteDeCompra,
} from './compra/motor.ts';
import { describirCompra, narrarCompra } from './compra/narrar.ts';
import { examinarCompra, piezasDeCompra } from './compra/piezas.ts';
import type { EstadoDeCompra, SucesoDeCompra } from './compra/tipos.ts';
import { SERVICIOS } from './compra/tipos.ts';
import type { AccionDeFallos, ConfiguracionDeFallos, EstadoDeFallos, SucesoDeFallos } from './tipos.ts';

function esDeCarga(accion: AccionDeFallos): accion is AccionDeCarga {
  return accion.tipo === 'sigue' || accion.tipo === 'adelanta' || accion.tipo === 'cambia';
}

const deCompra =
  (seCumple: (estado: EstadoDeCompra) => boolean) =>
  (estado: EstadoDeFallos): boolean =>
    estado.modo !== 'compra' || seCumple(estado);
const deCarga =
  (seCumple: (estado: EstadoDeCarga) => boolean) =>
  (estado: EstadoDeFallos): boolean =>
    estado.modo !== 'carga' || seCumple(estado);

/** Con claves y todo apuntado, o sin ningún percance, la compra no tiene por dónde estropearse. */
const nadaPuedeFallar = ({
  percances: { perdidos, duplicados, prisas },
}: EstadoDeCompra['configuracion']): boolean => perdidos + duplicados + prisas === 0;

function estaEnteraOVacia(estado: EstadoDeCompra): boolean {
  const saldos = SERVICIOS.map((servicio) => saldo(estado, servicio));
  return saldos.every((uno) => uno === 1) || saldos.every((uno) => uno === 0);
}

const INVARIANTES: readonly Invariante<EstadoDeFallos>[] = [
  {
    nombre: 'al final está hecha la compra entera o no queda nada de ella',
    seCumple: deCompra((estado) => !quieta(estado) || estaEnteraOVacia(estado)),
    exigible: deCompra(
      ({ configuracion }) =>
        (configuracion.claves && configuracion.recuerdaAnuladas) || nadaPuedeFallar(configuracion),
    ),
  },
  {
    nombre: 'nunca se cobra dos veces la misma compra',
    seCumple: deCompra(({ servicios }) => servicios.pagos.hechas <= 1),
    exigible: deCompra(({ configuracion }) => configuracion.claves || nadaPuedeFallar(configuracion)),
  },
  {
    nombre: 'cada cliente tiene respuesta, se ha quedado sin ella o sigue dentro',
    seCumple: deCarga(({ cuentas, peticiones }) =>
      CLASES.every((clase) => {
        const { llegadas, servidas, fallidas } = cuentas[clase];
        return llegadas === servidas + fallidas + peticiones.filter((una) => una.clase === clase).length;
      }),
    ),
  },
  {
    nombre: 'ninguna cola pasa de su límite ni deja un puesto libre con alguien esperando',
    seCumple: deCarga(({ configuracion, destinos }) =>
      destinosEnUso(configuracion).every((destino) => {
        const { cola, puestos } = configuracion.destinos[destino];
        const { encargos } = destinos[destino];
        const esperando = encargos.filter(({ puesto }) => puesto === null).length;
        const ocupados = encargos.length - esperando;
        return (cola === null || esperando <= cola) && (esperando === 0 || ocupados === puestos);
      }),
    ),
  },
  {
    nombre:
      'la suma de lo que ha esperado cada cliente es el área que hay debajo de la curva de los que esperan',
    seCumple: deCarga(({ area, estancias, peticiones, ahora }) => {
      const deLosDeDentro = peticiones.reduce((suma, { llego }) => suma + ahora - llego, 0);
      return area === estancias + deLosDeDentro;
    }),
  },
];

function esSucesoDeCarga(suceso: SucesoDeFallos): suceso is SucesoDeCarga {
  const deLaCompra: readonly SucesoDeCompra['tipo'][] = [
    'compra',
    'hace',
    'compensa',
    'rechaza',
    'ya-lo-sabia',
    'nada-que-compensar',
    'sale',
    'responde',
    'se-entera',
    'llega-tarde',
    'se-pierde',
    'se-duplica',
    'vence-el-plazo',
    'da-la-vuelta',
    'termina',
    'se-enciende',
    'se-apaga',
  ];
  return !deLaCompra.some((tipo) => tipo === suceso.tipo);
}

export const motorDeFallos: Motor<ConfiguracionDeFallos, EstadoDeFallos, AccionDeFallos, SucesoDeFallos> = {
  id: 'lab11/fallos',
  iniciar: (configuracion) =>
    configuracion.modo === 'compra' ? iniciarCompra(configuracion) : iniciarCarga(configuracion),
  reducir: (estado, accion) => {
    if (estado.modo === 'carga' && esDeCarga(accion)) return avanzarCarga(estado, accion);
    if (estado.modo === 'compra' && !esDeCarga(accion)) return avanzarCompra(estado, accion);
    const porque =
      estado.modo === 'compra'
        ? 'Aquí solo hay una compra, y no tiene cola ni horario.'
        : 'Aquí hay muchas compras a la vez, y sus mensajes no se siguen de uno en uno.';
    return { estado, sucesos: [{ tipo: 'no-procede', porque }] };
  },
  siguiente: (estado) => (estado.modo === 'compra' ? siguienteDeCompra(estado) : siguienteDeCarga(estado)),
  alternativas: (estado) => {
    if (estado.modo === 'compra') return alternativasDeCompra(estado);
    const accion = siguienteDeCarga(estado);
    return accion === null ? [] : [accion];
  },
  describir: (accion, estado) => {
    if (!esDeCarga(accion)) return describirCompra(accion);
    return estado.modo === 'carga' ? describirCarga(accion, estado) : 'Pasa el tiempo';
  },
  reloj: {
    momento: (estado) => (estado.modo === 'compra' ? estado.ms : estado.ahora / 1000),
    describir: (momento) => `${enCifras(momento)} ms`,
  },
  narrar: (suceso) => (esSucesoDeCarga(suceso) ? narrarCarga(suceso) : narrarCompra(suceso)),
  piezas: (estado) => (estado.modo === 'compra' ? piezasDeCompra(estado) : piezasDeCarga(estado)),
  examinar: (estado, id) =>
    estado.modo === 'compra' ? examinarCompra(estado, id) : examinarCarga(estado, id),
  invariantes: INVARIANTES,
};
