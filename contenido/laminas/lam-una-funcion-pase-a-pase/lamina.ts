import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita, IdTermino } from '#dominio/compartido/identificadores.ts';

const WEGMAN: Cita = {
  recurso: '06-1991-wegman-zadeck-constant-propagation-conditional-branches-sccp',
  lugar: '§1, págs. 181 y 182',
};
const CLICK: Cita = {
  recurso: '06-1995-click-global-code-motion-global-value-numbering',
  lugar: '§1, págs. 246 y 247',
};

const COMO = 'según `ejemplos/optimizacion/pases`, con mil golpes de fuerza 7';

/** La función después de un pase, y lo que cuesta ejecutarla. */
const etapa = (
  id: string,
  nombre: string,
  queEs: string,
  porQue: string,
  termino: IdTermino | null,
  cita: Cita | null,
  [lineas, ejecutadas]: readonly [string, string],
): Pieza => ({
  id,
  padre: null,
  nombre,
  categoria: 'implementacion',
  queEs,
  porQue,
  sinElla: 'Los pases siguientes se encontrarían la función como estaba.',
  ...(termino === null ? {} : { termino }),
  ...(cita === null ? {} : { cita }),
  cifras: [
    { nombre: 'Líneas', valor: lineas, categoria: 'observacion', matiz: COMO },
    { nombre: 'Instrucciones ejecutadas', valor: ejecutadas, categoria: 'observacion', matiz: COMO },
  ],
});

const cambio = (id: string, padre: string, nombre: string, queEs: string, porQue: string): Pieza => ({
  id: `${padre}/${id}`,
  padre,
  nombre,
  categoria: 'implementacion',
  queEs,
  porQue,
});

const ORDEN = ['antes', 'constantes', 'valores', 'bucles', 'muertas', 'caminos'] as const;

const lamina: Lamina = {
  id: 'lam-una-funcion-pase-a-pase',
  titulo: 'Una función, pase a pase',
  pregunta: '¿Qué hace cada pase, y qué le deja preparado al siguiente?',
  omite: [
    'Las φ, que no se cuentan entre las instrucciones ejecutadas.',
    'La copia de funciones, porque `golpes` no llama a ninguna.',
    'Que en un compilador de verdad varios de estos pases se repiten.',
  ],
  fuentes: [WEGMAN, CLICK],
  piezas: [
    etapa(
      'antes',
      'Como sale de L',
      'La función `golpes` en forma SSA, sin optimizar.',
      'Quien la traduce va línea a línea y no mira si algo sobra.',
      'forma-ssa',
      null,
      ['28', '14011'],
    ),
    cambio(
      'si',
      'antes',
      'El `si` del nivel',
      '`%4 = mayor_e nivel.1, 5` y los dos caminos que salen de él.',
      '`nivel` es 1, y nadie lo cambia.',
    ),
    cambio(
      'mitades',
      'antes',
      'Las dos mitades',
      '`mitad.1` y `%15`, que son la misma división.',
      'En L se ha escrito `fuerza / 2` dos veces.',
    ),
    cambio(
      'critico',
      'antes',
      'El golpe crítico',
      '`%12` y `critico.1`, que se calculan en cada vuelta.',
      'Alguien declaró la variable y no llegó a usarla.',
    ),
    etapa(
      'constantes',
      'Con las constantes en su sitio',
      'Ya no están `nivel.1` ni `extra`, ni el bloque que ponía el 10.',
      'Sus valores se saben sin ejecutar nada.',
      'propagacion-de-constantes',
      WEGMAN,
      ['20', '14006'],
    ),
    cambio(
      'cero',
      'constantes',
      'Sumar 0',
      '`total.3 = suma_e %16, 0`.',
      'Se sabe que `extra.3` vale 0, y la suma se queda para el pase siguiente.',
    ),
    etapa(
      'valores',
      'Con cada cuenta una vez',
      'Una sola división por vuelta, y ninguna copia.',
      'Dos nombres con el mismo valor pasan a ser uno.',
      'numeracion-de-valores',
      CLICK,
      ['16', '11005'],
    ),
    etapa(
      'bucles',
      'Con la división fuera',
      '`mitad.1` se calcula antes de entrar en el bucle.',
      '`fuerza` no cambia dentro, y dividir entre 2 no falla nunca.',
      'invariante-de-bucle-movido',
      CLICK,
      ['16', '10006'],
    ),
    {
      ...cambio(
        'mitad',
        'bucles',
        'La división, fuera',
        '`mitad.1 = div_e fuerza.1, 2`, en el bloque de antes del bucle.',
        'Se hace una vez, y vale para todos los golpes.',
      ),
      sinElla: 'Con mil golpes, la misma división se haría mil veces.',
    },
    cambio(
      'producto',
      'bucles',
      'El producto se queda',
      '`%13 = mul_e mitad.1, mitad.1 @11`, dentro del bucle.',
      'Tampoco cambia, pero puede no caber en 64 bits.',
    ),
    etapa(
      'muertas',
      'Sin lo que no usa nadie',
      'Se han ido `critico.1` y la cuenta que lo preparaba.',
      'Ni se devuelven, ni escriben, ni pueden fallar.',
      'eliminacion-de-codigo-muerto',
      null,
      ['14', '8006'],
    ),
    etapa(
      'caminos',
      'Con los bloques juntos',
      'La entrada y `si.1.fin` son ya un solo bloque.',
      'Del primero solo se podía ir al segundo.',
      null,
      null,
      ['13', '8005'],
    ),
  ],
  relaciones: [
    ...ORDEN.slice(1).map((hacia, lugar) => ({
      tipo: 'transforma' as const,
      desde: ORDEN[lugar] ?? 'antes',
      hacia,
      explicacion: 'La función que sale de un pase es la que recibe el siguiente.',
    })),
    {
      tipo: 'alimenta',
      desde: 'antes/si',
      hacia: 'constantes/cero',
      explicacion: 'El 0 viene del camino que sí se toma.',
    },
    {
      tipo: 'alimenta',
      desde: 'constantes/cero',
      hacia: 'valores',
      explicacion: 'Sumar 0 deja lo que había. Los usos de `total.3` pasan a ser de `%16`.',
    },
    {
      tipo: 'alimenta',
      desde: 'antes/mitades',
      hacia: 'valores',
      explicacion: 'La segunda división se cambia por la primera.',
    },
    {
      tipo: 'necesita',
      desde: 'bucles/producto',
      hacia: 'bucles/mitad',
      explicacion: 'Multiplica la mitad que se ha calculado fuera.',
    },
    {
      tipo: 'alimenta',
      desde: 'antes/critico',
      hacia: 'muertas',
      explicacion: 'Lo quita este, aunque estaba de más desde el principio.',
    },
  ],
  recorridos: [
    {
      id: 'el-si-que-sobra',
      titulo: 'Qué pasa con el nivel',
      pasos: [
        { pieza: 'antes/si', texto: 'Se compara 1 con 5 cada vez que se llama a la función.' },
        {
          pieza: 'constantes',
          texto: 'La comparación da falso. Se quitan ella y el bloque al que no se llega.',
        },
        { pieza: 'constantes/cero', texto: 'Queda una suma que no hace nada, una vez por golpe.' },
        { pieza: 'valores', texto: 'Y este pase la quita. De ahí salen mil instrucciones menos.' },
      ],
    },
    {
      id: 'la-division-repetida',
      titulo: 'Qué pasa con las dos mitades',
      pasos: [
        { pieza: 'antes/mitades', texto: 'La misma división, dos veces en cada golpe.' },
        { pieza: 'valores', texto: 'La segunda da lo mismo que la primera, y se quita.' },
        {
          pieza: 'bucles/mitad',
          texto:
            'La que queda tampoco cambia de un golpe a otro. Se hace una vez, antes de entrar en el bucle.',
        },
        {
          pieza: 'bucles/producto',
          texto:
            'El producto se queda dentro. Si no cabe, el programa falla, y sin golpes no tiene que fallar.',
        },
      ],
    },
  ],
};

export default lamina;
