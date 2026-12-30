import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const the = (pagina: number): Cita => ({
  recurso: '16_pap_1968_dijkstra_the_multiprogramming_system_ewd196',
  lugar: `EWD196-${pagina.toString()}`,
});

const lamina: Lamina = {
  id: 'lam-niveles-de-the',
  titulo: 'Los niveles del sistema THE',
  pregunta: '¿Qué aparato deja de verse en cada nivel, y por qué van en ese orden?',
  omite: [
    'Los procesos se esperan unos a otros con semáforos. No salen, y hacen falta en todos los niveles.',
    'Dentro del nivel 3 hay un proceso por cada aparato. Aquí van todos juntos.',
    'La altura de cada nivel no dice nada de cuánto código tenía. El artículo no lo cuenta.',
  ],
  fuentes: [the(5), the(6), the(7), the(1)],
  piezas: [
    {
      id: 'maquina',
      padre: null,
      nombre: 'El Electrologica X8',
      categoria: 'implementacion',
      queEs:
        'La máquina, con 32K palabras de 27 bits, un tambor de 512K y lectoras, perforadoras, teletipos, un trazador y una impresora.',
      porQue: 'Todo lo que hay encima existe para que nadie tenga que tratar con ella directamente.',
      cita: the(1),
    },
    {
      id: 'maquina/procesador',
      padre: 'maquina',
      nombre: 'El procesador y su reloj',
      categoria: 'implementacion',
      queEs: 'Un solo procesador para todos los programas, y un reloj que lo interrumpe cada cierto tiempo.',
      porQue: 'Mientras un programa espera a un aparato, el procesador puede hacer otra cosa.',
      capitulo: 'planificacion',
      cita: the(5),
    },
    {
      id: 'maquina/tambor',
      padre: 'maquina',
      nombre: 'El tambor',
      ingles: 'drum',
      categoria: 'implementacion',
      queEs: 'Un cilindro magnético que da una vuelta cada 40 ms. Es dieciséis veces mayor que la memoria.',
      porQue: 'En 32K palabras no cabían a la vez todos los programas y sus datos.',
      cita: the(1),
    },
    {
      id: 'maquina/consola',
      padre: 'maquina',
      nombre: 'La consola',
      categoria: 'implementacion',
      queEs: 'Un teletipo por el que el operador escribe y la máquina contesta.',
      porQue: 'Alguien tiene que poder decir que se ha atascado el papel, y enterarse de que se ha atascado.',
      detalle: [
        'Para la máquina son dos aparatos. Lo que se teclea no sale en el papel hasta que el programa lo manda imprimir.',
      ],
      cita: the(6),
    },
    {
      id: 'maquina/perifericos',
      padre: 'maquina',
      nombre: 'Los periféricos',
      categoria: 'implementacion',
      queEs: 'Tres lectoras de cinta de papel, tres perforadoras, la impresora y el trazador.',
      porQue:
        'Por ellos entran los programas y salen los resultados, mucho más despacio de lo que se calcula.',
      cita: the(1),
    },
    {
      id: 'nivel-0',
      padre: null,
      nombre: 'Nivel 0, repartir el procesador',
      ingles: 'processor allocation',
      categoria: 'implementacion',
      queEs: 'Decide qué proceso sigue, entre los que pueden seguir.',
      porQue:
        'Por encima de aquí cada proceso va como si tuviera un procesador para él, y da igual cuántos haya.',
      sinElla: 'Cada programa tendría que pensar en qué momento le quitan el procesador.',
      termino: 'planificador',
      cita: the(5),
    },
    {
      id: 'nivel-0/reloj',
      padre: 'nivel-0',
      nombre: 'La interrupción del reloj',
      categoria: 'implementacion',
      queEs: 'Se atiende aquí y en ningún otro sitio.',
      porQue: 'Sirve para que ningún proceso se quede con el procesador para siempre.',
      detalle: ['Al probar el nivel 1, uno de los que hacían las pruebas se olvidó de que el reloj existía.'],
      cita: the(8),
    },
    {
      id: 'nivel-1',
      padre: null,
      nombre: 'Nivel 1, los segmentos',
      ingles: 'segment controller',
      categoria: 'implementacion',
      queEs: 'Un proceso que lleva la cuenta de qué trozos están en la memoria y cuáles en el tambor.',
      porQue:
        'Por encima de aquí se pide la información por su nombre de segmento, y en qué página está ya no es asunto de nadie.',
      sinElla: 'Cada programa movería a mano sus datos entre la memoria y el tambor.',
      detalle: [
        'Tiene que ir encima del 0 porque es un proceso, y los procesos existen gracias al nivel 0.',
        'Espera al tambor y a los demás procesos, y atiende la interrupción del tambor.',
      ],
      capitulo: 'fallos-de-pagina',
      cita: the(5),
    },
    {
      id: 'nivel-2',
      padre: null,
      nombre: 'Nivel 2, las conversaciones',
      ingles: 'message interpreter',
      categoria: 'implementacion',
      queEs: 'Un proceso que lee lo que teclea el operador y se lo pasa a quien le toca.',
      porQue:
        'Por encima de aquí es como si cada proceso tuviera su propia consola. Lo único que se nota es que solo se puede hablar de uno en uno.',
      sinElla: 'Cuando el operador empezara a escribir, nadie sabría a qué proceso le habla.',
      cita: the(6),
    },
    {
      id: 'nivel-2/vocabulario',
      padre: 'nivel-2',
      nombre: 'Las frases que entiende',
      categoria: 'implementacion',
      queEs: 'Las palabras con las que se habla con el operador, guardadas en segmentos.',
      porQue: 'Pueden ser muchas, y en segmentos pueden pasar casi todo el tiempo en el tambor.',
      sinElla:
        'Si el intérprete estuviera en el nivel 1, no habría segmentos y las frases ocuparían siempre un trozo de la memoria.',
      detalle: ['Por esto las conversaciones van encima de los segmentos y no al lado.'],
      cita: the(6),
    },
    {
      id: 'nivel-3',
      padre: null,
      nombre: 'Nivel 3, los aparatos',
      categoria: 'implementacion',
      queEs: 'Los procesos que van juntando lo que entra y repartiendo lo que sale.',
      porQue:
        'Por encima de aquí hay unidades lógicas. Un programa lee de una entrada y no sabe en qué lectora está su cinta.',
      sinElla: 'Un programa que quisiera la impresora esperaría parado a que acabara el que la tuviera.',
      detalle: [
        'Van encima de las conversaciones porque tienen que poder avisar al operador cuando un aparato falla.',
      ],
      cita: the(6),
    },
    {
      id: 'nivel-4',
      padre: null,
      nombre: 'Nivel 4, los programas de los usuarios',
      categoria: 'implementacion',
      queEs: 'Los programas de verdad, independientes unos de otros.',
      porQue: 'Son la razón de que exista todo lo demás.',
      cita: the(7),
    },
    {
      id: 'nivel-5',
      padre: null,
      nombre: 'Nivel 5, el operador',
      categoria: 'implementacion',
      queEs: 'La persona que pone las cintas y contesta en la consola.',
      porQue: 'También tiene que hacer bien su parte para que el sistema funcione.',
      detalle: ['Dijkstra lo pone en la lista y anota al lado que no lo implementaron ellos.'],
      cita: the(7),
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'nivel-0',
      hacia: 'maquina/procesador',
      explicacion: 'Solo él sabe cuántos procesadores hay.',
    },
    {
      tipo: 'controla',
      desde: 'nivel-1',
      hacia: 'maquina/tambor',
      explicacion: 'Solo él sabe que hay un tambor.',
    },
    {
      tipo: 'controla',
      desde: 'nivel-2',
      hacia: 'maquina/consola',
      explicacion: 'Solo él lee las teclas y manda imprimir en la consola.',
    },
    {
      tipo: 'controla',
      desde: 'nivel-3',
      hacia: 'maquina/perifericos',
      explicacion: 'Reparte los aparatos, que son menos que los procesos que los quieren.',
    },
    {
      tipo: 'controla',
      desde: 'nivel-0/reloj',
      hacia: 'maquina/procesador',
      explicacion: 'Cada vez que salta, el nivel 0 puede quitarle el procesador a quien lo tenga.',
    },
    {
      tipo: 'alimenta',
      desde: 'nivel-5',
      hacia: 'maquina/consola',
      explicacion: 'Lo que teclea llega a la máquina letra a letra.',
    },
    {
      tipo: 'necesita',
      desde: 'nivel-1',
      hacia: 'nivel-0',
      explicacion: 'Es un proceso, y el nivel 0 es quien hace que haya procesos.',
    },
    {
      tipo: 'necesita',
      desde: 'nivel-2/vocabulario',
      hacia: 'nivel-1',
      explicacion: 'Las frases están en segmentos.',
    },
    {
      tipo: 'necesita',
      desde: 'nivel-3',
      hacia: 'nivel-2',
      explicacion: 'Cuando un aparato falla, hay que decírselo al operador.',
    },
    {
      tipo: 'necesita',
      desde: 'nivel-4',
      hacia: 'nivel-3',
      explicacion: 'Los programas leen y escriben a través de las unidades lógicas.',
    },
  ],
  recorridos: [
    {
      id: 'lo-que-desaparece',
      titulo: 'Subir un nivel y perder de vista un aparato',
      pasos: [
        {
          pieza: 'maquina',
          texto: 'Abajo se ve todo. Un procesador, un tambor, una consola y unas cuantas lectoras.',
        },
        { pieza: 'nivel-0', texto: 'Encima del nivel 0 ya no hay un procesador. Hay procesos.' },
        { pieza: 'nivel-1', texto: 'Encima del 1 no hay tambor ni páginas. Hay segmentos con nombre.' },
        { pieza: 'nivel-2', texto: 'Encima del 2, cada proceso tiene su consola.' },
        { pieza: 'nivel-3', texto: 'Encima del 3 no hay lectoras. Hay entradas y salidas.' },
        { pieza: 'nivel-4', texto: 'Aquí se escribe un programa sin nombrar ninguno de esos aparatos.' },
      ],
    },
    {
      id: 'el-operador-teclea',
      titulo: 'El operador empieza a escribir',
      pasos: [
        { pieza: 'maquina/consola', texto: 'Pulsa una tecla. Llegan la letra y una interrupción.' },
        {
          pieza: 'nivel-2',
          texto: 'El intérprete manda imprimirla y espera las demás hasta tener la primera frase.',
        },
        {
          pieza: 'nivel-2/vocabulario',
          texto:
            'En esa frase el operador ha dicho a qué proceso le habla. Para entenderla hay que buscar las palabras.',
        },
        {
          pieza: 'nivel-1',
          texto: 'Están en un segmento que ahora mismo puede estar en el tambor. El nivel 1 lo trae.',
        },
        { pieza: 'nivel-0', texto: 'Mientras llega, el procesador se le da a otro proceso.' },
        { pieza: 'nivel-2', texto: 'Ya se sabe con quién habla, y empieza la conversación con ese proceso.' },
      ],
    },
  ],
};

export default lamina;
