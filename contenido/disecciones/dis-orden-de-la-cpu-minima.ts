import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = '0001 1010\n';

const tramo = (columna: number, columnaFinal: number) => ({ linea: 1, columna, lineaFinal: 1, columnaFinal });

const diseccion: Diseccion = {
  id: 'dis-orden-de-la-cpu-minima',
  titulo: 'Una orden de ocho cifras',
  pregunta: '¿Cómo cabe «trae lo que hay en la celda 10» en un número?',
  gramatica: 'txt',
  texto,
  seLee: 'Carga en el acumulador lo que haya en la celda 10.',
  tramos: {
    codigo: [tramo(1, 5)],
    direccion: [tramo(6, 10)],
  },
  piezas: [
    {
      id: 'codigo',
      padre: null,
      nombre: 'El código de operación',
      ingles: 'opcode',
      categoria: 'ilustracion',
      queEs: 'Las cuatro cifras altas. 0001 es un 1, el número que le hemos dado a LOAD.',
      porQue:
        'La unidad de control es un circuito y no entiende nombres. Lo que mira son estos cuatro cables.',
      sinElla:
        'Habría una dirección y nadie sabría si hay que leer esa celda, escribir en ella o saltar allí.',
      detalle: [
        'Con cuatro cifras caben 16 códigos. Esta máquina usa siete, del 0 al 6. Si encuentra uno de los otros nueve, se para.',
      ],
      termino: 'codigo-de-operacion',
    },
    {
      id: 'direccion',
      padre: null,
      nombre: 'La dirección',
      ingles: 'address',
      categoria: 'ilustracion',
      queEs: 'Las cuatro cifras bajas. 1010 es un 10, el número de una celda.',
      porQue:
        'La orden dice dónde está el dato en lugar de llevarlo dentro. Así sirve aunque el dato cambie, y cabe aunque el dato sea más grande que cuatro cifras.',
      sinElla: 'LOAD tendría que cargar siempre la misma celda.',
      detalle: [
        'Con cuatro cifras se pueden nombrar 16 celdas, y por eso la memoria tiene 16. Una memoria mayor pide órdenes más largas o direcciones que salgan de un registro.',
        'HALT no la usa. Sus cuatro cifras bajas pueden valer cualquier cosa.',
      ],
      termino: 'direccion',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'codigo',
      hacia: 'direccion',
      explicacion:
        'El código decide qué significan las cuatro cifras de al lado. En LOAD son la celda que se lee, en STORE la que se escribe y en JUMP el sitio al que se salta.',
    },
  ],
  recorridos: [
    {
      id: 'del-numero-a-la-orden',
      titulo: 'Del 26 a LOAD 10',
      pasos: [
        {
          pieza: 'codigo',
          texto:
            '26 entre 16 da 1 y sobran 10. El cociente son las cuatro cifras altas, 0001, y el 1 es LOAD.',
        },
        { pieza: 'direccion', texto: 'Lo que sobra son las cuatro bajas, 1010. Es la celda 10.' },
      ],
    },
  ],
  fuentes: [{ recurso: 'von-neumann-1945-edvac', lugar: '§15.3 y §15.4, p. 40 y 41' }],
};

export default diseccion;
