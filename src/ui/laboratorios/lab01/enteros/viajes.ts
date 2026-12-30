/** Qué bits se mueven en cada paso, y de dónde a dónde. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { bitDe, hexadecimal } from '#dominio/laboratorios/lab01/comun/bits.ts';
import type { EstadoDeEnteros, SucesoDeEnteros } from '#dominio/laboratorios/lab01/enteros/estado.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

interface PasoDado {
  readonly sucesos: readonly SucesoDeEnteros[];
  readonly anterior: EstadoDeEnteros;
  readonly estado: EstadoDeEnteros;
}

const BAJAN = [0, 0.55] as const;
const SIGUE = [0.55, 1] as const;

const bit = (registro: string, posicion: number): IdPieza => `${registro}/bit-${String(posicion)}`;

/** Con más bits a la vez no se distinguiría de dónde sale cada uno. */
const BITS_A_LA_VEZ = 8;

/** De una cuenta que se hace de golpe, qué bits de A van a parar a cada sitio. */
function deGolpe({ anterior, estado }: PasoDado): readonly Viaje[] {
  const { a, anchura, anchuraResultado, operacion } = estado;
  const deA = (posicion: number, hacia: number, tramo: readonly [number, number]): Viaje => ({
    desde: bit('operando-a', posicion),
    hacia: bit('resultado', hacia),
    que: String(bitDe(anterior.a, posicion)),
    tramo,
  });
  const bajan =
    anchura <= BITS_A_LA_VEZ
      ? Array.from({ length: Math.min(anchura, anchuraResultado) }, (_, posicion) =>
          deA(posicion, posicion, BAJAN),
        )
      : [];
  if (operacion !== 'movsx' && operacion !== 'movzx') return bajan;
  // Un viaje por cada byte nuevo: a los otros siete bits les llega lo mismo.
  const nuevos = Array.from(
    { length: (anchuraResultado - anchura) / 8 },
    (_, cual) => anchura + 8 * cual + 7,
  );
  const signo = String(bitDe(a, anchura - 1));
  return [
    ...bajan,
    ...nuevos.map((hacia): Viaje =>
      operacion === 'movsx'
        ? { ...deA(anchura - 1, hacia, SIGUE), que: signo }
        : { desde: 'cuenta', hacia: bit('resultado', hacia), que: '0', tramo: SIGUE },
    ),
  ];
}

export function viajes(paso: PasoDado): readonly Viaje[] {
  const { sucesos, anterior, estado } = paso;
  const { anchura, operacion, cuenta, final } = estado;
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'movimiento') return [];
    const { movimiento } = suceso;
    switch (movimiento.tipo) {
      case 'invertir':
        return [
          {
            desde: operacion === 'neg' ? 'operando-a' : 'operando-b',
            hacia: 'cuenta/segundo-sumando',
            que: '~',
          },
        ];
      case 'columna': {
        const { columna, x, y, sale } = movimiento;
        const abajo = bit('resultado', columna);
        const primero: readonly Viaje[] =
          operacion === 'neg'
            ? []
            : [{ desde: bit('operando-a', columna), hacia: abajo, que: String(x), tramo: BAJAN }];
        // El segundo sumando son los bits de B, salvo al restar, que van del revés y tienen su propia fila.
        const resta = cuenta.clase === 'sumar' && cuenta.resta;
        const segundo: Viaje = {
          desde: resta ? 'cuenta/segundo-sumando' : bit('operando-b', columna),
          hacia: abajo,
          que: String(y),
          tramo: BAJAN,
        };
        if (sale === 0) return [...primero, segundo];
        const alAcarreo: Viaje = { desde: abajo, hacia: 'cuenta/acarreo', que: '1', tramo: SIGUE };
        const aLaBandera: Viaje = { desde: abajo, hacia: 'banderas/cf', que: '1', tramo: SIGUE };
        return [...primero, segundo, columna === anchura - 1 && !resta ? aLaBandera : alAcarreo];
      }
      case 'copia':
        return movimiento.bit === 0
          ? []
          : [
              {
                desde: 'cuenta/copia',
                hacia: 'cuenta/producto',
                que: hexadecimal(movimiento.copia, 2 * anchura),
              },
            ];
      case 'bajar-bit':
        return [
          {
            desde: bit('operando-a', movimiento.posicion),
            hacia: 'cuenta/resto',
            que: String(movimiento.bit),
            tramo: BAJAN,
          },
          {
            desde: 'cuenta/divisor',
            hacia: 'cuenta/cociente',
            que: movimiento.cabe ? '1' : '0',
            tramo: SIGUE,
          },
        ];
      case 'desplazar': {
        const alaBandera: Viaje = {
          desde: 'cuenta/bit-que-sale',
          hacia: 'banderas/cf',
          que: String(movimiento.sale),
          tramo: SIGUE,
        };
        const sale: Viaje = {
          desde: 'cuenta/patron',
          hacia: 'cuenta/bit-que-sale',
          que: String(movimiento.sale),
          tramo: BAJAN,
        };
        return final !== null && estado.banderas.cf === movimiento.sale ? [sale, alaBandera] : [sale];
      }
      case 'directa':
        return deGolpe({ sucesos, anterior, estado });
      case 'quitar-signos':
      case 'poner-signos':
      case 'entre-cero':
      case 'cociente-no-cabe':
      case 'no-mover':
        return [];
    }
  });
}
