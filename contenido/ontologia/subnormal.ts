import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'subnormal',
  nombre: 'subnormal',
  ingles: 'subnormal number',
  variantes: ['subnormales', 'denormal', 'denormalizado', 'desnormalizado', 'denormalized number'],
  necesidad:
    'Entre el cero y el menor número normal queda un hueco mucho mayor que los que hay después. Si se deja vacío, dos números distintos pueden dar cero al restarlos.',
  definicion:
    'Número de [[coma-flotante|coma flotante]] más pequeño que el menor de los normales. Se guarda con el campo del exponente a cero y su [[significando]] empieza por 0 en lugar de por 1. Los subnormales están repartidos a la misma distancia que los normales más pequeños y llenan el hueco hasta el cero.',
  frontera:
    'Tienen menos cifras significativas que los normales, y menos cuanto más pequeños, así que la garantía de que un resultado se equivoca poco en proporción a su tamaño deja de valer ahí. Que sean lentos depende del procesador. Que existan, también: muchos procesadores tienen un ajuste que los convierte en cero.',
  falsosAmigos: [
    {
      palabra: 'denormal',
      idioma: 'en',
      aclaracion:
        'Es el nombre que tenían en la norma de 1985 y el que usan muchos manuales. Es la misma cosa.',
    },
  ],
  lenguajes: {
    c: {
      como: '`fpclassify(x) == FP_SUBNORMAL` los reconoce, y desde C23 también `issubnormal`. `DBL_TRUE_MIN` es el menor.',
    },
    cpp: {
      como: '`std::numeric_limits<double>::denorm_min()` da el menor. `min()`, a pesar de su nombre, da el menor normal.',
    },
    java: { como: '`Double.MIN_VALUE` es el menor subnormal y `Double.MIN_NORMAL`, el menor normal.' },
    python: { como: '`sys.float_info.min` es el menor normal. El menor subnormal se escribe `5e-324`.' },
    rust: {
      como: '`is_subnormal` los reconoce. `f64::MIN_POSITIVE` es el menor normal.',
    },
    cuda: {
      como: 'Se conservan por defecto. Con la opción `-ftz=true` de `nvcc`, las operaciones con `float` los convierten en cero.',
    },
  },
  vecinos: [
    {
      termino: 'coma-flotante',
      vinculo: 'es-un',
      explicacion: 'Es un número de coma flotante escrito sin el 1 implícito de los normales.',
    },
    {
      termino: 'exponente-sesgado',
      vinculo: 'presupone',
      explicacion: 'Se reconoce porque ese campo vale cero.',
    },
  ],
  citas: [
    { recurso: 'goldberg-1991-floating-point', lugar: '«Denormalized Numbers», p. 202 a 204' },
    { recurso: 'kahan-1997-ieee754-status', lugar: 'p. 15 a 17' },
    { recurso: '17-2026-nvidia-floating-point-13-5', lugar: '§4.4' },
  ],
});
