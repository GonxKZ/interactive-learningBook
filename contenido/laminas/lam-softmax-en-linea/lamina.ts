import type { Lamina } from '#dominio/anatomia/lamina.ts';

const DAO = { recurso: '17-2022-dao-flashattention', lugar: 'págs. 4 y 5' };
const DAO_2 = { recurso: '17-2023-dao-flashattention2', lugar: 'pág. 6' };

const lamina: Lamina = {
  id: 'lam-softmax-en-linea',
  titulo: 'Doce números, de cuatro en cuatro',
  pregunta: '¿Cómo se puede hacer la softmax de una fila sin haber visto el final?',
  omite: [
    'Cada valor es un vector, y aquí es un solo número. Con un vector se corrige y se suma cada componente por separado.',
    'Son los pesos de una consulta. Un bloque de hilos lleva muchas a la vez, y cada una tiene su mayor y su suma.',
  ],
  fuentes: [DAO, DAO_2],
  piezas: [
    {
      id: 'fila',
      padre: null,
      nombre: 'La fila de puntos',
      categoria: 'ilustracion',
      queEs: 'Los doce parecidos de una consulta con doce claves. Llegan en tres teselas de cuatro.',
      porQue: 'Se calculan según llegan las claves, y se olvidan en cuanto se han usado.',
      sinElla: 'No habría de dónde sacar los pesos.',
    },
    {
      id: 'fila/primera',
      padre: 'fila',
      nombre: 'La primera tesela',
      categoria: 'ilustracion',
      queEs: 'Los puntos 1, 2, 0 y 1. El mayor es el 2.',
      porQue: 'Es lo único que se ha visto, así que de momento los pesos se miden contra ese 2.',
    },
    {
      id: 'fila/segunda',
      padre: 'fila',
      nombre: 'La segunda tesela',
      categoria: 'ilustracion',
      queEs: 'Los puntos 0, 1, 4 y 2. Trae un mayor nuevo, el 4.',
      porQue: 'Obliga a corregir lo que se llevaba hecho.',
    },
    {
      id: 'fila/tercera',
      padre: 'fila',
      nombre: 'La tercera tesela',
      categoria: 'ilustracion',
      queEs: 'Los puntos 3, 0, 1 y 2. Ninguno pasa de 4.',
      porQue: 'Se suma sin tocar lo de antes.',
    },
    {
      id: 'mayor',
      padre: null,
      nombre: 'El mayor hasta ahora',
      categoria: 'norma',
      queEs: 'Un número. Vale 2 después de la primera tesela y 4 desde la segunda.',
      porQue: 'Restarlo antes de la exponencial hace que ningún peso pase de 1, y así no hay infinitos.',
      sinElla: 'Con puntos de 100, la exponencial ya no cabe en un `float`.',
      cita: DAO,
    },
    {
      id: 'correccion',
      padre: null,
      nombre: 'La corrección',
      categoria: 'norma',
      queEs: 'La exponencial del mayor viejo menos el nuevo. Aquí, 0,1353.',
      porQue:
        'Los pesos de antes se calcularon restando 2 y tenían que haber restado 4. Multiplicar por esto lo arregla para todos a la vez.',
      sinElla: 'La primera tesela pesaría siete veces más de lo que le toca.',
      cita: DAO,
    },
    {
      id: 'suma',
      padre: null,
      nombre: 'La suma de los pesos',
      categoria: 'norma',
      queEs: 'Lo que han sumado los pesos hasta ahora, en la escala del mayor.',
      porQue: 'Es lo que hay al final en el denominador.',
      cita: DAO,
    },
    {
      id: 'acumulado',
      padre: null,
      nombre: 'Los valores acumulados',
      categoria: 'norma',
      queEs: 'Cada valor multiplicado por su peso, todo sumado y sin dividir.',
      porQue: 'La división se deja para el final, y se hace una vez.',
      cita: DAO_2,
    },
    {
      id: 'resultado',
      padre: null,
      nombre: 'El resultado',
      categoria: 'ilustracion',
      queEs: '72,5514, que es lo acumulado entre la suma.',
      porQue: 'Es el mismo número que sale con los doce delante.',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'fila/primera',
      hacia: 'fila/segunda',
      explicacion: 'Las teselas llegan en este orden, aunque valdría cualquier otro.',
    },
    {
      tipo: 'precede',
      desde: 'fila/segunda',
      hacia: 'fila/tercera',
      explicacion: 'La corrección se hace antes de sumar cada una.',
    },
    {
      tipo: 'alimenta',
      desde: 'fila/tercera',
      hacia: 'suma',
      explicacion: 'Sus pesos se suman tal cual, porque el mayor sigue siendo el 4.',
    },
    {
      tipo: 'alimenta',
      desde: 'fila',
      hacia: 'mayor',
      explicacion: 'De cada tesela se saca el mayor antes que nada.',
    },
    {
      tipo: 'alimenta',
      desde: 'mayor',
      hacia: 'correccion',
      explicacion: 'Hacen falta el de antes y el de ahora.',
    },
    {
      tipo: 'controla',
      desde: 'correccion',
      hacia: 'suma',
      explicacion: 'La multiplica cuando el mayor ha cambiado.',
    },
    {
      tipo: 'controla',
      desde: 'correccion',
      hacia: 'acumulado',
      explicacion: 'También lo multiplica, por el mismo número.',
    },
    { tipo: 'alimenta', desde: 'suma', hacia: 'resultado', explicacion: 'Divide.' },
    { tipo: 'alimenta', desde: 'acumulado', hacia: 'resultado', explicacion: 'Es lo que se divide.' },
  ],
  recorridos: [
    {
      id: 'tres-teselas',
      titulo: 'Las tres teselas, una detrás de otra',
      pasos: [
        { pieza: 'fila/primera', texto: 'Llega la primera. El mayor es 2.' },
        { pieza: 'suma', texto: 'Los pesos suman 1,8711, y los valores acumulados van por 42,454.' },
        { pieza: 'fila/segunda', texto: 'La segunda trae un 4.' },
        {
          pieza: 'correccion',
          texto: 'Lo que había se multiplica por 0,1353, y solo entonces se suma lo nuevo.',
        },
        { pieza: 'fila/tercera', texto: 'La tercera no trae nada mayor que 4. La corrección vale 1.' },
        { pieza: 'resultado', texto: 'Se divide 147,1329 entre 2,0280 y sale 72,5514.' },
      ],
    },
  ],
};

export default lamina;
