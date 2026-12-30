/** Cómo se cuenta lo que ocurre en un fotograma. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { conArticulo, piezasQueSon, productos } from './palabras.ts';
import { idDePieza, MANERAS } from './piezas.ts';
import type { Accion, Estado, Orden, Suceso } from './simulacion.ts';

/** Las cuentas cambian en todos los pasos. */
const conLasCuentas = (cambian: readonly string[]): readonly string[] => [
  'cuentas',
  ...MANERAS.map(({ id }) => id),
  ...new Set(cambian.map(idDePieza)),
];

function alMover({ pieza, marcadas, rehechas, productos: cuesta }: Suceso & { tipo: 'mueve' }): string {
  const yaTenian = rehechas.length - marcadas.length;
  const bandera = (): string => {
    if (marcadas.length === 0)
      return `Ya tenía la bandera puesta${rehechas.length > 1 ? ', y todas las que lleva también' : ''}.`;
    const pone = `Se pone la bandera en ${piezasQueSon(marcadas.length)} y no se calcula nada.`;
    return yaTenian === 0 ? pone : `${pone} Las otras ${yaTenian} ya la tenían.`;
  };
  return `Se mueve ${conArticulo(pieza)}. ${bandera()} Sin bandera hay que rehacerlo en el acto, que son ${productos(cuesta)}.`;
}

function alPedir({ pieza, calculadas, productos: cuesta, sinGuardar }: Suceso & { tipo: 'pide' }): string {
  const pregunta = `Alguien pregunta dónde está ${conArticulo(pieza)}.`;
  return calculadas.length === 0
    ? `${pregunta} No tiene bandera, y se contesta con lo guardado. Sin guardar nada serían ${productos(sinGuardar)}.`
    : `${pregunta} Tiene la bandera puesta, y se calcula desde la más alta que la tenga. Cuesta ${productos(cuesta)}.`;
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'mueve':
      return { texto: alMover(suceso), piezas: conLasCuentas(suceso.cambian) };
    case 'pide':
      return { texto: alPedir(suceso), piezas: conLasCuentas(suceso.cambian) };
    case 'pinta': {
      const { alPintar, alMover: moviendo, conBandera } = suceso.cuentas;
      const quedan =
        suceso.siguenSucias === 0
          ? ''
          : ` Quedan ${piezasQueSon(suceso.siguenSucias)} con la bandera, porque no se ven.`;
      return {
        texto: `Se pinta el fotograma ${suceso.fotograma}. Calculándolo todo al pintar han sido ${productos(alPintar)}, rehaciendo al mover, ${moviendo}, y con la bandera, ${conBandera}.${quedan}`,
        piezas: conLasCuentas(suceso.cambian),
      };
    }
    case 'no-existe':
      return { texto: `En este puerto no hay ninguna pieza que se llame «${suceso.pieza}».` };
    case 'nada-que-hacer':
      return { texto: 'No se mueve nada. El puerto se queda como está hasta que alguien toque una pieza.' };
  }
}

function deLaOrden(orden: Orden, { nodos }: Estado): string {
  if (orden.tipo === 'pintar') return 'Se pinta el fotograma';
  const pieza = nodos.find(({ id }) => id === orden.pieza);
  const cual = pieza === undefined ? `«${orden.pieza}»` : conArticulo(pieza);
  return orden.tipo === 'mover' ? `Se mueve ${cual}` : `Se pregunta dónde está ${cual}`;
}

export function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo !== 'seguir') return deLaOrden(accion, estado);
  const [orden] = estado.pendientes;
  return orden === undefined ? 'No queda nada por ocurrir' : deLaOrden(orden, estado);
}
