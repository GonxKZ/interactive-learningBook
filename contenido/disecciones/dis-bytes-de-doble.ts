import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const INTEL = 'intel-2025-sdm-vol2a';

const texto = 'f3 0f 1e fa\n8d 04 3f\nc3\n';

const tramo = (linea: number, columna: number, columnaFinal: number) => ({
  linea,
  columna,
  lineaFinal: linea,
  columnaFinal,
});

const diseccion: Diseccion = {
  id: 'dis-bytes-de-doble',
  titulo: 'Los ocho bytes de `doble`',
  pregunta: '¿Qué parte de estos números dice «suma» y qué parte dice «con quién»?',
  gramatica: 'txt',
  texto,
  seLee:
    'Aquí se puede llegar con una llamada. Suma rdi consigo mismo y deja las 32 cifras de abajo en eax. Vuelve a quien te llamó.',
  tramos: {
    entrada: [tramo(1, 1, 12)],
    suma: [tramo(2, 1, 9)],
    'suma/codigo': [tramo(2, 1, 3)],
    'suma/destino': [tramo(2, 4, 6)],
    'suma/sumandos': [tramo(2, 7, 9)],
    vuelta: [tramo(3, 1, 3)],
  },
  piezas: [
    {
      id: 'entrada',
      padre: null,
      nombre: '`endbr64`',
      categoria: 'abi',
      queEs: 'Una marca que dice «se puede entrar por aquí». Para la cuenta no hace nada.',
      porQue:
        'Algunos procesadores pueden comprobar que un salto a una dirección calculada cae en una de estas marcas, y así un programa atacado no puede saltar a cualquier sitio.',
      detalle: [
        'La pone el compilador de este sistema porque viene configurado así. Con `-fcf-protection=none` la función queda en cuatro bytes.',
      ],
    },
    {
      id: 'suma',
      padre: null,
      nombre: '`lea (%rdi,%rdi,1), %eax`',
      categoria: 'abi',
      queEs: 'Calcula rdi + 1 · rdi y lo deja en el registro eax.',
      porQue:
        'Es una instrucción pensada para calcular direcciones, base más índice por escala. El compilador la aprovecha porque hace la suma y la deja en otro registro de una sola vez.',
      sinElla: 'La función volvería sin haber calculado nada.',
    },
    {
      id: 'suma/codigo',
      padre: 'suma',
      nombre: '`8d`, el código de operación',
      categoria: 'abi',
      queEs: 'El número de la instrucción LEA.',
      porQue:
        'Es lo primero que busca el procesador, detrás de los prefijos si los hay, y de él depende cuántos bytes vienen después.',
      sinElla: 'Los dos bytes siguientes no significarían nada.',
      termino: 'codigo-de-operacion',
      cita: { recurso: INTEL, lugar: 'cap. 3, «LEA»' },
    },
    {
      id: 'suma/destino',
      padre: 'suma',
      nombre: '`04`, dónde va el resultado',
      categoria: 'abi',
      queEs:
        'En binario, 00 000 100. El 000 del medio es el registro eax, y el 100 avisa de que falta otro byte.',
      porQue:
        'Con ocho bits hay que decir el registro de destino y qué clase de cuenta se hace para la dirección.',
      sinElla: 'No se sabría en qué registro dejar la suma.',
      detalle: [
        'Los manuales lo llaman ModR/M, por los tres campos que lleva: modo, registro y registro o memoria.',
      ],
      cita: { recurso: INTEL, lugar: '§2.1.3 y tabla 2-2' },
    },
    {
      id: 'suma/sumandos',
      padre: 'suma',
      nombre: '`3f`, los dos sumandos',
      categoria: 'abi',
      queEs: 'En binario, 00 111 111. Escala 1, índice rdi y base rdi.',
      porQue: 'Aquí está el «dos veces x»: el mismo registro aparece en los dos sitios.',
      sinElla: 'La cuenta se quedaría sin operandos.',
      detalle: ['Se llama SIB, por *scale*, *index* y *base*.'],
      cita: { recurso: INTEL, lugar: '§2.1.3 y tabla 2-3' },
    },
    {
      id: 'vuelta',
      padre: null,
      nombre: '`ret`',
      categoria: 'abi',
      queEs: 'Un salto a la dirección que dejó apuntada quien llamó a la función.',
      porQue: 'A `doble` se la puede llamar desde muchos sitios, y tiene que volver cada vez al que toca.',
      sinElla:
        'El procesador seguiría leyendo los bytes que hubiera detrás como si fueran más instrucciones.',
      termino: 'salto',
      capitulo: 'llamadas-y-pila',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'entrada',
      hacia: 'suma',
      explicacion: 'Quien llama llega a la marca, y de ahí se sigue por el byte de al lado.',
    },
    {
      tipo: 'describe',
      desde: 'suma/codigo',
      hacia: 'suma/destino',
      explicacion:
        'Porque es un 8d, el byte siguiente se lee así. Detrás de otro código significaría otra cosa.',
    },
    {
      tipo: 'necesita',
      desde: 'suma/destino',
      hacia: 'suma/sumandos',
      explicacion: 'Su 100 final dice que la base y el índice vienen en un byte más.',
    },
    {
      tipo: 'precede',
      desde: 'suma',
      hacia: 'vuelta',
      explicacion:
        'El contador de programa pasa de una a otra sin que nadie se lo diga, porque están seguidas.',
    },
  ],
  recorridos: [
    {
      id: 'leer-los-bytes',
      titulo: 'Cómo los lee el procesador',
      pasos: [
        {
          pieza: 'entrada',
          texto:
            'El contador señala el f3. Los cuatro primeros bytes son la marca y no cambian ningún registro.',
        },
        {
          pieza: 'suma/codigo',
          texto: 'El siguiente es 8d. Es un LEA, y detrás tiene que venir al menos un byte más.',
        },
        {
          pieza: 'suma/destino',
          texto: 'Llega el 04. El resultado irá a eax, y el 100 del final pide otro byte.',
        },
        {
          pieza: 'suma/sumandos',
          texto: 'El 3f nombra a rdi dos veces. Ya está todo, y eax pasa a valer 2 · rdi.',
        },
        {
          pieza: 'vuelta',
          texto: 'Queda el c3. El contador cambia de golpe y sigue por donde iba quien llamó.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: INTEL, lugar: '§2.1' }],
};

export default diseccion;
