import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const gems = (lugar: string) => ({ recurso: '17-2007-harris-sengupta-owens-scan', lugar });
const blelloch = (lugar: string) => ({ recurso: '17-1990-blelloch-prefix-sums', lugar });

const sumas = (cuantas: string): Cifra => ({
  nombre: 'Sumas',
  valor: cuantas,
  categoria: 'ilustracion',
  matiz: 'con 16 números',
});

const lamina: Lamina = {
  id: 'lam-dos-arboles-de-prefijos',
  titulo: 'Los prefijos de 16 números, en cuatro pasos o con 30 sumas',
  pregunta: '¿Quién trabaja en cada paso, y cuántas sumas cuesta terminar antes?',
  omite: [
    'Cada paso se dibuja como si todas sus sumas se hicieran a la vez. Un SM hace como mucho 64 sumas de enteros por ciclo, y con 1024 números un paso son muchos ciclos.',
    'Dónde cae cada número en los bancos de la memoria compartida. En el árbol se amontonan si no se deja un hueco cada 32.',
    'Las copias. Hillis y Steele copian en cada paso los números que ya están acabados, porque alternan entre dos vectores.',
  ],
  fuentes: [gems('§39.2.1 y §39.2.2'), blelloch('p. 39 a 42 (PDF 5 a 8)')],
  piezas: [
    {
      id: 'hillis',
      padre: null,
      nombre: 'Hillis y Steele',
      ingles: 'naive parallel scan',
      categoria: 'implementacion',
      queEs: 'Cuatro pasos en los que casi todos los números reciben una suma.',
      porQue: 'En cada paso, cada número pasa a juntar el doble de vecinos que antes.',
      cifras: [
        sumas('49'),
        { nombre: 'Pasos', valor: '4', categoria: 'ilustracion', matiz: 'con 16 números' },
      ],
      cita: gems('§39.2.1'),
    },
    {
      id: 'hillis/a-1',
      padre: 'hillis',
      nombre: 'A distancia 1',
      categoria: 'implementacion',
      queEs: 'Cada número recoge el de al lado. Quedan sumas de dos.',
      porQue: 'Es el primer grupo que se puede juntar.',
      cifras: [sumas('15')],
    },
    {
      id: 'hillis/a-2',
      padre: 'hillis',
      nombre: 'A distancia 2',
      categoria: 'implementacion',
      queEs: 'Cada uno recoge la suma que hay dos sitios antes. Quedan sumas de cuatro.',
      porQue: 'Los dos vecinos más cercanos ya están dentro de la suya.',
      cifras: [sumas('14')],
    },
    {
      id: 'hillis/a-4',
      padre: 'hillis',
      nombre: 'A distancia 4',
      categoria: 'implementacion',
      queEs: 'Sumas de ocho. Los cuatro primeros sitios ya no cambian.',
      porQue: 'La distancia se dobla porque se ha doblado lo que cada uno lleva sumado.',
      cifras: [sumas('12')],
    },
    {
      id: 'hillis/a-8',
      padre: 'hillis',
      nombre: 'A distancia 8',
      categoria: 'implementacion',
      queEs: 'La última. La mitad de la derecha recoge lo que le faltaba.',
      porQue: 'Con 16 números, la distancia siguiente se saldría del vector.',
      cifras: [sumas('8')],
    },
    {
      id: 'arbol',
      padre: null,
      nombre: 'El árbol de Blelloch',
      ingles: 'work-efficient scan',
      categoria: 'implementacion',
      queEs: 'Cuatro pasos hacia arriba, un cero, y cuatro pasos hacia abajo.',
      porQue: 'Hillis y Steele repite muchas sumas. Aquí cada una se hace una vez y se reparte.',
      cifras: [
        sumas('30'),
        { nombre: 'Pasos', valor: '8', categoria: 'ilustracion', matiz: 'con 16 números' },
      ],
      cita: blelloch('p. 39 a 42 (PDF 5 a 8)'),
    },
    {
      id: 'arbol/subir',
      padre: 'arbol',
      nombre: 'Subir',
      ingles: 'up-sweep',
      categoria: 'implementacion',
      queEs: 'Una reducción. Suman 8 parejas, después 4, 2 y 1.',
      porQue: 'Por el camino quedan apuntadas las sumas de trozos de 2, de 4 y de 8.',
      sinElla: 'Al bajar no habría nada que repartir.',
      cifras: [sumas('15')],
      termino: 'reduccion-paralela',
      cita: gems('§39.2.2'),
    },
    {
      id: 'arbol/el-cero',
      padre: 'arbol',
      nombre: 'El cero de arriba',
      ingles: 'identity',
      categoria: 'implementacion',
      queEs: 'El total se borra y en su sitio se pone un 0.',
      porQue: 'Arriba está el vector entero, y antes del vector entero no hay nada.',
      sinElla: 'A todos los prefijos les sobraría la suma de los 16.',
      detalle: [
        'Con otra operación se pone el valor que no la cambia, un 1 si es el producto y el menor de todos si es el máximo.',
      ],
    },
    {
      id: 'arbol/bajar',
      padre: 'arbol',
      nombre: 'Bajar',
      ingles: 'down-sweep',
      categoria: 'implementacion',
      queEs:
        'Cada nodo le pasa a su hijo izquierdo lo que tiene, y al derecho, eso mismo más lo que sumaba el izquierdo.',
      porQue:
        'Antes del hijo izquierdo hay lo mismo que antes del padre. Antes del derecho está, además, el izquierdo.',
      cifras: [sumas('15')],
      cita: blelloch('p. 41 (PDF 7)'),
    },
    {
      id: 'prefijos',
      padre: null,
      nombre: 'Los prefijos',
      categoria: 'ilustracion',
      queEs: 'En cada sitio, la suma de todos los números que había delante de él.',
      porQue: 'Es lo que se pedía, y las dos maneras acaban con los mismos 16 números.',
      termino: 'suma-de-prefijos-paralela',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'hillis/a-1',
      hacia: 'hillis/a-2',
      explicacion: 'Hay que esperar a que estén todas las sumas de dos.',
    },
    {
      tipo: 'precede',
      desde: 'hillis/a-2',
      hacia: 'hillis/a-4',
      explicacion: 'Las sumas de cuatro se juntan para hacer las de ocho.',
    },
    {
      tipo: 'precede',
      desde: 'hillis/a-4',
      hacia: 'hillis/a-8',
      explicacion: 'Los ocho primeros sitios ya tienen lo que van a recoger los otros ocho.',
    },
    {
      tipo: 'transforma',
      desde: 'hillis/a-8',
      hacia: 'prefijos',
      explicacion: 'Después de la última distancia no le falta nada a nadie.',
    },
    {
      tipo: 'necesita',
      desde: 'arbol/bajar',
      hacia: 'arbol/subir',
      explicacion: 'Reparte las sumas de trozos que quedaron apuntadas en el mismo vector.',
    },
    {
      tipo: 'necesita',
      desde: 'arbol/bajar',
      hacia: 'arbol/el-cero',
      explicacion: 'Es lo primero que se reparte.',
    },
    {
      tipo: 'transforma',
      desde: 'arbol/bajar',
      hacia: 'prefijos',
      explicacion: 'En las hojas queda lo que hay delante de cada una.',
    },
    {
      tipo: 'compite',
      desde: 'hillis',
      hacia: 'arbol',
      explicacion: 'Una da la mitad de pasos y la otra hace menos sumas.',
    },
  ],
  recorridos: [
    {
      id: 'terminar-antes',
      titulo: 'En cuatro pasos',
      pasos: [
        { pieza: 'hillis/a-1', texto: '15 sumas. Cada sitio junta dos números.' },
        { pieza: 'hillis/a-2', texto: '14 sumas más, y cada sitio junta cuatro.' },
        { pieza: 'hillis/a-4', texto: '12 sumas, y ya son ocho.' },
        { pieza: 'hillis/a-8', texto: '8 sumas. Con esto son 49.' },
        { pieza: 'prefijos', texto: 'Un bucle habría hecho 15.' },
      ],
    },
    {
      id: 'sumar-menos',
      titulo: 'Con 30 sumas',
      pasos: [
        { pieza: 'arbol/subir', texto: 'Una reducción, con 15 sumas. El total queda en el último sitio.' },
        { pieza: 'arbol/el-cero', texto: 'El total se borra. Delante del vector entero no hay nada.' },
        {
          pieza: 'arbol/bajar',
          texto: 'Otras 15 sumas, y en cada paso trabajan el doble que en el anterior.',
        },
        { pieza: 'prefijos', texto: 'Los mismos números, con 30 sumas en ocho pasos.' },
      ],
    },
  ],
};

export default lamina;
