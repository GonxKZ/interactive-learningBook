import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'epsilon-de-maquina',
  nombre: 'épsilon de máquina',
  ingles: 'machine epsilon',
  variantes: ['épsilon de la máquina', 'machine epsilon'],
  necesidad:
    'Para acotar los errores de una cuenta larga hace falta un solo número por formato, que no cambie con cada valor.',
  definicion:
    'Distancia entre el 1 y el número siguiente en un formato de [[coma-flotante|coma flotante]]. En base dos y con p cifras de [[significando]] es 2 elevado a 1 − p. La mitad es el mayor [[error-relativo|error relativo]] que comete un redondeo al más cercano.',
  frontera:
    'Hay dos costumbres. En C, y en este libro, es la distancia entera. Otros textos, como el artículo de Goldberg, llaman así a la mitad. Tampoco es una tolerancia para comparar números: con valores mucho mayores que 1 es más pequeño que la distancia entre dos vecinos, y con valores mucho menores es enorme.',
  falsosAmigos: [
    {
      palabra: 'epsilon',
      idioma: 'en',
      aclaracion:
        'En `java.lang.Double` no hay ninguna constante con ese nombre, y `Double.MIN_VALUE` es otra cosa, el menor número positivo.',
    },
  ],
  lenguajes: {
    c: {
      como: '`FLT_EPSILON` y `DBL_EPSILON`, en `<float.h>`.',
      codigo: 'DBL_EPSILON   /* 2.2204460492503131e-16 */',
    },
    cpp: { como: '`std::numeric_limits<double>::epsilon()`.' },
    java: {
      como: 'No tiene una constante. Se obtiene con `Math.ulp(1.0)`.',
      codigo: 'Math.ulp(1.0);   // 2.220446049250313E-16',
    },
    python: { como: '`sys.float_info.epsilon` vale `2.220446049250313e-16`.' },
    rust: { como: '`f64::EPSILON` y `f32::EPSILON`.' },
    cuda: { como: '`FLT_EPSILON`, igual que en C.' },
  },
  vecinos: [
    {
      termino: 'ulp',
      vinculo: 'se-distingue-de',
      explicacion: 'Es la ulp del 1. La de otros números es distinta.',
    },
    {
      termino: 'cota-de-error',
      vinculo: 'parte-de',
      explicacion: 'Las cotas se escriben con su mitad, que aquí se llama u.',
    },
  ],
  citas: [
    { recurso: 'goldberg-1991-floating-point', lugar: 'p. 177' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§5.2.5.3.3' },
  ],
});
