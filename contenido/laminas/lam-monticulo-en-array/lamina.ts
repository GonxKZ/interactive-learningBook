import type { Lamina } from '#dominio/anatomia/lamina.ts';

const mit = (lugar: string) => ({ recurso: 'mit-6006-2020-lec08', lugar });
const dpv = (lugar: string) => ({ recurso: 'dpv-2006-ch04', lugar });

const lamina: Lamina = {
  id: 'lam-monticulo-en-array',
  titulo: 'Doce números, con dos hijos por nodo y con cuatro',
  pregunta: '¿Quién es el padre de cada casilla, si no hay ningún puntero que lo diga?',
  omite: [
    'Son los doce números de `colas-de-prioridad/monticulo`, metidos en el mismo orden en los dos.',
    'Con doce, los dos caben en una línea de caché. La diferencia se nota cuando el array es mucho más grande que la caché.',
    'Las casillas que se dejan sin usar delante de la raíz, para que los hermanos no se repartan entre dos líneas, no aparecen.',
  ],
  fuentes: [mit('pp. 3 y 4'), dpv('p. 126')],
  piezas: [
    {
      id: 'dos',
      padre: null,
      nombre: 'Con dos hijos',
      ingles: 'binary heap',
      categoria: 'ilustracion',
      queEs: '3, 7, 12, 18, 9, 40, 60, 31, 45, 25, 22 y 50.',
      porQue: 'Los hijos de la casilla i están en la 2i + 1 y en la 2i + 2. El padre, en la mitad de i − 1.',
      cita: mit('p. 3'),
      termino: 'monticulo',
    },
    {
      id: 'dos/raiz',
      padre: 'dos',
      nombre: 'La raíz',
      categoria: 'ilustracion',
      queEs: 'La casilla 0, con el 3.',
      porQue: 'Ningún número es mayor que sus hijos, así que el menor de todos solo puede estar aquí.',
      ocupa: { regla: 'casillas del montículo de dos', desde: 0, hasta: 0 },
    },
    {
      id: 'dos/segundo',
      padre: 'dos',
      nombre: 'El segundo piso',
      categoria: 'ilustracion',
      queEs: 'Las casillas 1 y 2, con el 7 y el 12.',
      porQue: 'Al sacar el 3 sube el menor de los dos. Entre ellos no hay ningún orden.',
      ocupa: { regla: 'casillas del montículo de dos', desde: 1, hasta: 2 },
    },
    {
      id: 'dos/tercero',
      padre: 'dos',
      nombre: 'El tercero',
      categoria: 'ilustracion',
      queEs: 'De la 3 a la 6, con el 18, el 9, el 40 y el 60.',
      porQue:
        'La 3 y la 4 son hijas de la 1. La 5 y la 6, de la 2. Hay un 9 debajo del 7 y un 40 debajo del 12.',
      ocupa: { regla: 'casillas del montículo de dos', desde: 3, hasta: 6 },
    },
    {
      id: 'dos/ultimo',
      padre: 'dos',
      nombre: 'El último',
      categoria: 'ilustracion',
      queEs: 'De la 7 a la 11, con el 31, el 45, el 25, el 22 y el 50.',
      porQue: 'Se llena de izquierda a derecha. El que llegue irá a la 12, y su padre será la 5.',
      ocupa: { regla: 'casillas del montículo de dos', desde: 7, hasta: 11 },
    },
    {
      id: 'cuatro',
      padre: null,
      nombre: 'Con cuatro hijos',
      ingles: '4-ary heap',
      categoria: 'ilustracion',
      queEs: 'Los mismos números. Los hijos de la casilla i van de la 4i + 1 a la 4i + 4.',
      porQue: 'Tiene la mitad de pisos. En cada uno hay que mirar a cuatro hermanos para saber cuál sube.',
      cita: dpv('p. 126'),
    },
    {
      id: 'cuatro/raiz',
      padre: 'cuatro',
      nombre: 'La raíz',
      categoria: 'ilustracion',
      queEs: 'La casilla 0, con el 3.',
      porQue: 'La regla es la misma, y el menor está en el mismo sitio.',
      ocupa: { regla: 'casillas del montículo de cuatro', desde: 0, hasta: 0 },
    },
    {
      id: 'cuatro/hermanos',
      padre: 'cuatro',
      nombre: 'Cuatro hermanos',
      categoria: 'ilustracion',
      queEs: 'De la casilla 1 a la 4.',
      porQue: 'Están seguidos. Con números de 4 bytes son 16, y al traer uno se traen los cuatro.',
      ocupa: { regla: 'casillas del montículo de cuatro', desde: 1, hasta: 4 },
    },
    {
      id: 'cuatro/nietos',
      padre: 'cuatro',
      nombre: 'Los nietos',
      categoria: 'ilustracion',
      queEs: 'De la casilla 5 a la 11. Hay sitio hasta la 20.',
      porQue:
        'De la 5 a la 8 son hijos de la 1, y de la 9 en adelante, de la 2. La 3 y la 4 todavía no tienen.',
      ocupa: { regla: 'casillas del montículo de cuatro', desde: 5, hasta: 11 },
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'dos/raiz',
      hacia: 'dos/segundo',
      explicacion: 'De la casilla 0 se baja a la 1 o a la 2.',
    },
    {
      tipo: 'precede',
      desde: 'dos/segundo',
      hacia: 'dos/tercero',
      explicacion: 'De la 1, a la 3 o a la 4. De la 2, a la 5 o a la 6.',
    },
    {
      tipo: 'precede',
      desde: 'dos/tercero',
      hacia: 'dos/ultimo',
      explicacion: 'La 3 baja a la 7 o a la 8, la 4 a la 9 o a la 10, y la 5 solo a la 11.',
    },
    {
      tipo: 'equivale',
      desde: 'dos',
      hacia: 'cuatro',
      explicacion: 'De los dos salen los números en el mismo orden.',
    },
    {
      tipo: 'precede',
      desde: 'cuatro/raiz',
      hacia: 'cuatro/hermanos',
      explicacion: 'De la casilla 0 se baja a cualquiera de las cuatro.',
    },
    {
      tipo: 'precede',
      desde: 'cuatro/hermanos',
      hacia: 'cuatro/nietos',
      explicacion: 'Cada una tiene otras cuatro debajo.',
    },
  ],
  recorridos: [
    {
      id: 'sacar',
      titulo: 'Sacar el menor',
      pasos: [
        {
          pieza: 'dos/raiz',
          texto: 'Sale el 3. El 50, que era el último, espera a que haya un sitio para él.',
        },
        { pieza: 'dos/segundo', texto: 'Entre el 7 y el 12 sube el 7.' },
        { pieza: 'dos/tercero', texto: 'De los hijos del 7, el 18 y el 9, sube el 9.' },
        {
          pieza: 'dos/ultimo',
          texto: 'De los del 9, el 25 y el 22, sube el 22, y el 50 se queda en su casilla.',
        },
        { pieza: 'cuatro/hermanos', texto: 'Con cuatro hijos habría que haber mirado a los cuatro.' },
        { pieza: 'cuatro/nietos', texto: 'Y después a otros cuatro, y ya se habría llegado al fondo.' },
      ],
    },
  ],
};

export default lamina;
