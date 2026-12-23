import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';
const CPP17 = '07-spec-2017-wg21-cpp17-n4659';
const CPP14 = '07-spec-2014-wg21-cpp14-n4296';

const texto = `i = i++ + 1;
`;

const diseccion: Diseccion = {
  id: 'dis-i-mas-mas',
  titulo: 'Una variable que se cambia dos veces',
  pregunta: '¿Cuál de los dos cambios va el último?',
  gramatica: 'cpp',
  texto,
  seLee: 'A i se le asigna lo que valía i más uno. Por el camino, i se incrementa.',
  tramos: {
    destino: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 2 }],
    igual: [{ linea: 1, columna: 3, lineaFinal: 1, columnaFinal: 4 }],
    post: [{ linea: 1, columna: 5, lineaFinal: 1, columnaFinal: 8 }],
    uno: [{ linea: 1, columna: 9, lineaFinal: 1, columnaFinal: 12 }],
  },
  piezas: [
    {
      id: 'destino',
      padre: null,
      nombre: 'La `i` de la izquierda',
      categoria: 'norma',
      queEs: 'El objeto en el que se guarda.',
      porQue: 'Va después del lado derecho entero.',
      cita: { recurso: CPP23, lugar: '§7.6.19, párr. 1' },
    },
    {
      id: 'igual',
      padre: null,
      nombre: '`=`',
      categoria: 'norma',
      queEs: 'El segundo cambio de `i`, y el que se queda.',
      porQue: 'Desde C++17, el lado derecho acaba con sus efectos antes de que se toque el izquierdo.',
      detalle: ['Hasta C++14 no había orden con el otro cambio, y la línea era comportamiento indefinido.'],
      termino: 'secuenciado-antes',
      cita: { recurso: CPP23, lugar: '§7.6.19, párr. 1' },
    },
    {
      id: 'post',
      padre: null,
      nombre: '`i++`',
      categoria: 'norma',
      queEs: 'Da lo que valía `i` y le suma 1.',
      porQue: 'Son dos cosas, un valor y un efecto, y la asignación espera a las dos.',
      sinElla: 'Sería `i = i + 1`, que está bien en todas las ediciones.',
      termino: 'efecto-secundario',
      cita: { recurso: CPP23, lugar: '§7.6.1.6, párr. 1' },
    },
    {
      id: 'uno',
      padre: null,
      nombre: '`+ 1`',
      categoria: 'norma',
      queEs: 'Suma uno al valor que ha dado `i++`.',
      porQue: 'No le importa si `i` ya ha cambiado, porque trabaja con el valor.',
      termino: 'calculo-de-valor',
      cita: { recurso: CPP23, lugar: '§6.9.1, párr. 10' },
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'post', hacia: 'uno', explicacion: 'Le da el valor de antes.' },
    { tipo: 'alimenta', desde: 'uno', hacia: 'igual', explicacion: 'Es lo que se guarda.' },
    {
      tipo: 'precede',
      desde: 'post',
      hacia: 'igual',
      explicacion: 'El incremento ocurre antes de guardar. Es la regla de C++17.',
    },
    {
      tipo: 'controla',
      desde: 'igual',
      hacia: 'destino',
      explicacion: 'Escribe encima de lo que dejó el incremento.',
    },
  ],
  recorridos: [
    {
      id: 'con-un-uno',
      titulo: 'Con `i` igual a 1',
      pasos: [
        { pieza: 'post', texto: 'Da un 1 y deja `i` en 2.' },
        { pieza: 'uno', texto: '1 más 1 son 2.' },
        { pieza: 'igual', texto: 'Se guarda el 2.' },
        { pieza: 'destino', texto: '`i` vale 2. El incremento no ha servido de nada.' },
      ],
    },
  ],
  fuentes: [
    { recurso: CPP23, lugar: '§6.9.1 y §7.6.19' },
    { recurso: CPP14, lugar: '§1.9, párr. 15' },
    { recurso: CPP17, lugar: '§4.6, párr. 17' },
  ],
};

export default diseccion;
