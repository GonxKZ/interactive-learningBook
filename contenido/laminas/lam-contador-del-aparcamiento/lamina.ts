import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';

const lee = (lugar: string) => ({ recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar });

const PLAZAS = 3;
const ESTADOS = [0, 1, 2, 3];
const cuantos = (coches: number): string => (coches === 1 ? '1 coche' : `${coches} coches`);

const burbujas = ESTADOS.map((n): Pieza => ({
  id: `estado-${n}`,
  padre: null,
  nombre: n === 0 ? 'Vacío, 0 coches' : n === PLAZAS ? 'Completo, 3 coches' : `Dentro hay ${cuantos(n)}`,
  categoria: 'ilustracion',
  queEs: `El aparcamiento con ${cuantos(n)} dentro. El letrero enseña un ${n}.`,
  porQue:
    n === 0
      ? 'Así está al abrir por la mañana. De aquí no sale ninguna flecha hacia abajo, porque no puede salir un coche que no está.'
      : n === PLAZAS
        ? 'Es donde se enciende el cartel de COMPLETO. De aquí no sale ninguna flecha hacia arriba, porque la barrera no se levanta.'
        : 'Para saber qué hacer con lo que venga basta con este número. Cómo se llegó a él da igual.',
  termino: 'estado',
  cita: lee('§3.3, pp. 48 y 49'),
}));

const subidas = ESTADOS.slice(0, -1).map((n): Pieza => ({
  id: `sube-${n}`,
  padre: null,
  nombre: `De ${n} a ${n + 1}`,
  categoria: 'ilustracion',
  queEs: `La transición que se sigue cuando entra un coche y había ${cuantos(n)}.`,
  porQue: 'Sin una flecha, el dibujo dice que la máquina se queda donde está.',
}));

const bajadas = ESTADOS.slice(1).map((n): Pieza => ({
  id: `baja-${n}`,
  padre: null,
  nombre: `De ${n} a ${n - 1}`,
  categoria: 'ilustracion',
  queEs: `La transición que se sigue cuando sale un coche y había ${cuantos(n)}.`,
  porQue: 'Cada coche que se va deja una plaza libre, y el letrero tiene que decirlo.',
}));

const controlan = (guarda: string, flechas: readonly Pieza[], explicacion: string): readonly Relacion[] =>
  flechas.map(({ id }) => ({ tipo: 'controla', desde: guarda, hacia: id, explicacion }));

const lamina: Lamina = {
  id: 'lam-contador-del-aparcamiento',
  titulo: 'El letrero del aparcamiento, con todos sus estados',
  pregunta:
    '¿Qué hace el letrero en cada situación, y qué parte del dibujo falla cuando entra un coche a la vez que sale otro?',
  omite: [
    'Cada burbuja es un peldaño con el aparcamiento encima. Las dos barreras de cartón son las guardas, y no la que se levanta para que pase un coche.',
    'No dibuja las cámaras. Lo que ven en cada instante está en las solapas de las guardas.',
    'Las tres flechas que suben llevan la misma guarda, y las tres que bajan, también. Aquí cada una está escrita una sola vez.',
    'Quedarse en el mismo estado no se dibuja. Si ninguna guarda es cierta, la máquina no se mueve.',
  ],
  fuentes: [lee('§3.3.1, figura 3.4, p. 50')],
  piezas: [
    {
      id: 'inicio',
      padre: null,
      nombre: 'Por aquí se empieza',
      categoria: 'ilustracion',
      queEs: 'La flecha que no viene de ninguna burbuja. Señala el estado inicial.',
      porQue: 'Con las mismas flechas y otro principio, el letrero estaría mal todo el día.',
      cita: lee('§3.3.1, p. 49'),
    },
    ...burbujas,
    ...subidas,
    ...bajadas,
    {
      id: 'guarda-de-entrada',
      padre: null,
      nombre: 'La guarda de las que suben',
      ingles: 'guard',
      categoria: 'ilustracion',
      queEs: 'La condición que tiene que cumplirse para sumar uno, «entra un coche y no sale ninguno».',
      porQue: 'Las cámaras miran a la vez, así que en un mismo instante pueden ver las dos un coche.',
      sinElla:
        'Las flechas que suben se seguirían en cada instante, y el letrero llegaría a 3 sin que entrara nadie.',
      cita: lee('§3.3.1, ejemplo 3.4, p. 50'),
    },
    {
      id: 'guarda-de-entrada/entra',
      padre: 'guarda-de-entrada',
      nombre: '«Entra un coche»',
      categoria: 'ilustracion',
      queEs: 'Lo que dice la cámara de la entrada en ese instante.',
      porQue: 'Es el motivo para sumar.',
      sinElla: 'Se sumaría uno siempre que no saliera nadie, también con la puerta vacía.',
    },
    {
      id: 'guarda-de-entrada/y-no-sale',
      padre: 'guarda-de-entrada',
      nombre: '«Y no sale ninguno»',
      categoria: 'ilustracion',
      queEs: 'Lo que dice la cámara de la salida en ese mismo instante.',
      porQue: 'Si entra uno y sale otro, dentro hay los mismos que antes y no hay nada que sumar.',
      sinElla:
        'Cuando entra un coche a la vez que sale otro, las tres flechas que suben se siguen sin deber. El letrero pasa de 0 a 1, de 1 a 2 o de 2 a 3, y desde ahí va un coche por delante. Es el fallo con el que empieza el capítulo.',
      cita: lee('§3.3.1, ejemplo 3.4, p. 50'),
    },
    {
      id: 'guarda-de-salida',
      padre: null,
      nombre: 'La guarda de las que bajan',
      categoria: 'ilustracion',
      queEs: 'La condición para restar uno, «sale un coche y no entra ninguno».',
      porQue: 'Es la misma idea en la otra puerta.',
      sinElla: 'El letrero bajaría a 0 él solo.',
    },
    {
      id: 'guarda-de-salida/sale',
      padre: 'guarda-de-salida',
      nombre: '«Sale un coche»',
      categoria: 'ilustracion',
      queEs: 'Lo que dice la cámara de la salida en ese instante.',
      porQue: 'Es el motivo para restar.',
      sinElla: 'Se restaría uno siempre que no entrara nadie.',
    },
    {
      id: 'guarda-de-salida/y-no-entra',
      padre: 'guarda-de-salida',
      nombre: '«Y no entra ninguno»',
      categoria: 'ilustracion',
      queEs: 'Lo que dice la cámara de la entrada en ese mismo instante.',
      porQue: 'Si entra otro a la vez, el número tiene que quedarse como está.',
      sinElla: 'Con un coche en cada puerta el letrero restaría uno y se quedaría corto.',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'inicio',
      hacia: 'estado-0',
      explicacion: 'El aparcamiento abre vacío.',
      cita: lee('§3.3.1, p. 49'),
    },
    ...subidas.flatMap(({ id }, n): readonly Relacion[] => [
      {
        tipo: 'alimenta',
        desde: `estado-${n}`,
        hacia: id,
        explicacion: 'La flecha solo cuenta si la máquina está en esta burbuja.',
      },
      {
        tipo: 'transforma',
        desde: id,
        hacia: `estado-${n + 1}`,
        explicacion: 'Al seguirla, hay un coche más.',
      },
    ]),
    ...bajadas.flatMap(({ id }, i): readonly Relacion[] => [
      {
        tipo: 'alimenta',
        desde: `estado-${i + 1}`,
        hacia: id,
        explicacion: 'La flecha solo cuenta si la máquina está en esta burbuja.',
      },
      {
        tipo: 'transforma',
        desde: id,
        hacia: `estado-${i}`,
        explicacion: 'Al seguirla, hay un coche menos.',
      },
    ]),
    ...controlan(
      'guarda-de-entrada',
      subidas,
      'La flecha se sigue solo en los instantes en los que esta condición es cierta.',
    ),
    ...controlan(
      'guarda-de-salida',
      bajadas,
      'La flecha se sigue solo en los instantes en los que esta condición es cierta.',
    ),
    {
      tipo: 'equivale',
      desde: 'guarda-de-entrada/y-no-sale',
      hacia: 'guarda-de-salida/sale',
      explicacion:
        'Miran la misma cámara, la de la salida. Una pide que no vea ningún coche y la otra, que lo vea.',
    },
    {
      tipo: 'equivale',
      desde: 'guarda-de-entrada/entra',
      hacia: 'guarda-de-salida/y-no-entra',
      explicacion:
        'Miran la misma cámara. Lo que una pide, la otra lo prohíbe, y por eso nunca son ciertas a la vez.',
    },
  ],
  recorridos: [
    {
      id: 'la-manana-del-letrero',
      titulo: 'Los seis instantes de la mañana, con el letrero bien hecho',
      pasos: [
        { pieza: 'inicio', texto: 'El aparcamiento abre vacío.' },
        { pieza: 'sube-0', texto: 'Entra un coche y no sale ninguno. De 0 a 1.' },
        { pieza: 'sube-1', texto: 'Entra otro. De 1 a 2.' },
        {
          pieza: 'guarda-de-entrada/y-no-sale',
          texto: 'Entra uno y sale otro a la vez. Esta mitad de la guarda es falsa, y la flecha no se sigue.',
        },
        {
          pieza: 'estado-2',
          texto:
            'Tampoco vale la otra guarda, porque entra alguien. El letrero se queda en 2, que son los que hay.',
        },
        { pieza: 'baja-2', texto: 'Sale uno. De 2 a 1.' },
        { pieza: 'estado-1', texto: 'En el quinto instante no pasa nada y el letrero no se mueve.' },
        { pieza: 'sube-1', texto: 'Entra uno. De 1 a 2, y dentro hay 2.' },
      ],
    },
    {
      id: 'sin-mirar-la-salida',
      titulo: 'Sin mirar la salida',
      pasos: [
        {
          pieza: 'guarda-de-entrada',
          texto: 'A la guarda de las que suben le falta «y no sale ninguno». Dentro hay 2 coches.',
        },
        {
          pieza: 'sube-2',
          texto:
            'Entra uno y sale otro a la vez. Con la mitad que queda, la guarda ya es cierta, y se sigue la flecha.',
        },
        { pieza: 'estado-3', texto: 'El letrero dice COMPLETO, y dentro siguen siendo 2.' },
      ],
    },
  ],
};

export default lamina;
