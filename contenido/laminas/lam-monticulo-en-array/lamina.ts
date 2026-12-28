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
  ],
  fuentes: [mit('pp. 3 y 4'), dpv('pp. 125 y 126')],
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
      id: 'de-padre-en-padre',
      titulo: 'Quién está encima de cada uno',
      pasos: [
        {
          pieza: 'dos/ultimo',
          texto:
            'El 25 está en la casilla 9. A 9 se le quita 1 y se divide entre 2. Sale 4, y en la 4 está su padre, el 9.',
        },
        {
          pieza: 'dos/tercero',
          texto: 'El padre de la 4 está en la 1. De 3 entre 2 sale 1, y el resto se tira.',
        },
        {
          pieza: 'dos/segundo',
          texto:
            'Y el de la 1, en la 0. Con tres cuentas se ha llegado arriba, y no se ha leído ninguna dirección.',
        },
        {
          pieza: 'cuatro/nietos',
          texto: 'Con cuatro hijos se divide entre 4. De la 9 se va a la 2, y de la 2 a la 0.',
        },
      ],
    },
    {
      id: 'no-esta-ordenado',
      titulo: 'No está ordenado',
      pasos: [
        {
          pieza: 'dos',
          texto: 'Puestos de menor a mayor cumplirían la regla, porque cada padre va antes que sus hijos.',
        },
        {
          pieza: 'dos/tercero',
          texto:
            'Así también la cumplen. El 9 va detrás del 12 y del 18, y el 60, que es el mayor, no está al final. A cada uno solo se le compara con su padre.',
        },
      ],
    },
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
      ],
    },
    {
      id: 'sacar-con-cuatro',
      titulo: 'Sacar el menor, con cuatro hijos',
      pasos: [
        { pieza: 'cuatro/raiz', texto: 'Sale el 3, y el 50 se queda esperando igual que en el otro.' },
        {
          pieza: 'cuatro/hermanos',
          texto:
            'Hay que encontrar al menor de cuatro. Es el 7, y saberlo cuesta tres comparaciones en lugar de una.',
        },
        {
          pieza: 'cuatro/nietos',
          texto:
            'De los del 7 sube el 12, y el 50 ocupa su sitio. Han sido dos pisos en lugar de tres, y ocho comparaciones en lugar de seis.',
        },
      ],
    },
    {
      id: 'meter-el-5',
      titulo: 'Meter el 5',
      pasos: [
        { pieza: 'dos/ultimo', texto: 'El 5 va a la primera casilla libre, la 11. Encima tiene un 40.' },
        { pieza: 'dos/tercero', texto: 'Es menor, y cambian de sitio. Ahora tiene encima al 12.' },
        { pieza: 'dos/segundo', texto: 'Otra vez. Encima queda el 7.' },
        { pieza: 'dos/raiz', texto: 'Y otra. Con tres comparaciones ha llegado arriba.' },
        {
          pieza: 'cuatro/raiz',
          texto: 'Con cuatro hijos hay un piso menos, y han bastado dos. Subiendo no se mira a los hermanos.',
        },
      ],
    },
    {
      id: 'meter-el-42',
      titulo: 'Meter el 42',
      pasos: [
        { pieza: 'dos/ultimo', texto: 'La primera casilla libre es la 11.' },
        {
          pieza: 'dos/ultimo',
          texto:
            'El 42 se pone ahí. Encima tiene un 40, que no es mayor, así que se queda. Con números al azar les pasa a cuatro de cada diez.',
        },
      ],
    },
    {
      id: 'buscar-el-22',
      titulo: '¿Está el 22?',
      pasos: [
        {
          pieza: 'dos/segundo',
          texto:
            'Los que ya se han mirado se quedan boca abajo. El 22 es mayor que el 7 y que el 12, así que puede estar debajo de cualquiera de los dos.',
        },
        {
          pieza: 'dos/tercero',
          texto: 'El 40 y el 60 ya son mayores, y debajo de ellos no está. Debajo del 18 y del 9 podría.',
        },
        {
          pieza: 'dos/ultimo',
          texto: 'Aparece después de mirar once casillas de doce. Un montículo no sirve para buscar.',
        },
      ],
    },
    {
      id: 'todos-de-golpe',
      titulo: 'Los doce de golpe, sin meterlos uno a uno',
      pasos: [
        {
          pieza: 'dos/ultimo',
          texto:
            'Los doce como han llegado. Los seis últimos no tienen a nadie debajo, así que ya están bien.',
        },
        {
          pieza: 'dos/tercero',
          texto:
            'Se empieza por el último que tiene hijos. El 12 se queda encima del 50, el 25 cambia con el 9 y el 7, con el 3.',
        },
        {
          pieza: 'dos/segundo',
          texto: 'El 40 cambia con el 12. El 18 baja dos pisos, primero con el 3 y luego con el 7.',
        },
        {
          pieza: 'dos/raiz',
          texto:
            'Y el 31, que estaba arriba, baja hasta el fondo. El 22 y el 25 han quedado al revés que antes, y también vale.',
        },
      ],
    },
    {
      id: 'el-ultimo-que-queda',
      titulo: 'Sacar el último que queda',
      pasos: [
        { pieza: 'dos/raiz', texto: 'Queda el 60, y es a la vez el primero, el último y el menor.' },
        {
          pieza: 'dos/raiz',
          texto:
            'Sale, y no hay nadie que poner en su lugar. Eso hay que preguntarlo antes de sacarlo, porque la casilla 0 ya no existe.',
        },
      ],
    },
  ],
};

export default lamina;
