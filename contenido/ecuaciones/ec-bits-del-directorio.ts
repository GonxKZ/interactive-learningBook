import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';

const ecuacion: Ecuacion = {
  id: 'ec-bits-del-directorio',
  titulo: 'Lo que ocupa el apunte de una línea',
  tex: 'b = 2 + \\lceil \\log_2 N \\rceil + N',
  seLee:
    'Los bits de una entrada son dos para el estado, más los que hacen falta para nombrar a un núcleo entre ene, más uno por cada núcleo.',
  simbolos: [
    {
      id: 'N',
      tex: 'N',
      nombre: 'número de núcleos',
      seLee: 'ene',
      queEs: 'Cuántos núcleos pueden tener una copia de la línea en sus cachés privadas.',
      unidad: ['núcleo', 'núcleos'],
      minimo: 2,
      maximo: 1024,
      paso: 1,
      inicial: 8,
      escala: 'logaritmica',
    },
  ],
  resultado: {
    tex: 'b',
    nombre: 'bits de la entrada',
    seLee: 'be',
    unidad: ['bit', 'bits'],
    queEs:
      'Lo que el directorio guarda por cada línea. La línea tiene 512 bits de datos, así que al pasar de ahí el apunte ocupa más que lo apuntado.',
  },
  calcular: ({ N = 2 }) => 2 + Math.ceil(Math.log2(N)) + N,
  ejemplo: {
    valores: { N: 8 },
    desarrollo: [
      'El estado cabe en 2 bits.',
      'Para nombrar a un dueño entre 8 hacen falta 3 bits, porque 2³ = 8.',
      'La lista de quién tiene copia lleva un bit por núcleo, 8.',
      '2 + 3 + 8 = 13 bits, un 2,5 % de los 512 de la línea.',
    ],
  },
  limites:
    'Es la entrada más sencilla, con un bit por núcleo. Los directorios de verdad gastan menos cuando hay muchos núcleos: apuntan por grupos, o guardan los nombres de unos pocos y, si se pasan, avisan a todos. Y solo hace falta una entrada por cada línea que esté en alguna caché, no por cada línea de la memoria.',
  cita: { recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar: '§8.2.2, figura 8.2, p. 154' },
};

export default ecuacion;
