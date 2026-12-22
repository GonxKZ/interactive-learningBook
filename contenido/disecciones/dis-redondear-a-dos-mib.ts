import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';

const texto = `uintptr_t direccion = (uintptr_t)p;
uintptr_t alineada = (direccion + ENORME - 1) & ~(ENORME - 1);
`;

const diseccion: Diseccion = {
  id: 'dis-redondear-a-dos-mib',
  titulo: 'Subir una dirección hasta el siguiente múltiplo de 2 MiB',
  pregunta: '¿Qué hace cada símbolo de estas dos líneas?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Toma la dirección que guarda p como un número entero. Súmale 2 MiB menos uno y borra los 21 bits de abajo. Lo que queda es el primer múltiplo de 2 MiB que no está por debajo de la dirección de partida.',
  tramos: {
    convertir: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 36 }],
    'convertir/tipo': [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 34 }],
    'convertir/p': [{ linea: 1, columna: 34, lineaFinal: 1, columnaFinal: 35 }],
    'convertir/direccion': [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 20 }],
    redondear: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 63 }],
    'redondear/alineada': [{ linea: 2, columna: 11, lineaFinal: 2, columnaFinal: 19 }],
    'redondear/pasarse': [{ linea: 2, columna: 22, lineaFinal: 2, columnaFinal: 46 }],
    'redondear/pasarse/casi-dos-mib': [{ linea: 2, columna: 33, lineaFinal: 2, columnaFinal: 45 }],
    'redondear/y': [{ linea: 2, columna: 47, lineaFinal: 2, columnaFinal: 48 }],
    'redondear/mascara': [{ linea: 2, columna: 49, lineaFinal: 2, columnaFinal: 62 }],
    'redondear/mascara/negar': [{ linea: 2, columna: 49, lineaFinal: 2, columnaFinal: 50 }],
    'redondear/mascara/unos': [{ linea: 2, columna: 50, lineaFinal: 2, columnaFinal: 62 }],
  },
  piezas: [
    {
      id: 'convertir',
      padre: null,
      nombre: 'Del puntero al número',
      categoria: 'norma',
      queEs: 'Guarda en `direccion`, como un entero, la dirección a la que apunta `p`.',
      porQue: 'C no deja aplicar `&` ni `~` a un puntero. Con un entero se puede hacer cualquier cuenta.',
      cita: { recurso: C23, lugar: '§7.22.1.4' },
    },
    {
      id: 'convertir/tipo',
      padre: 'convertir',
      nombre: '`(uintptr_t)`',
      categoria: 'norma',
      queEs:
        'Una conversión escrita a mano. Entre paréntesis va el tipo al que se quiere pasar, un entero sin signo en el que cabe un puntero.',
      porQue:
        'Un `int` mide 4 bytes y una dirección de x86-64, 8. Con `uintptr_t`, que viene en `<stdint.h>`, no se pierde ningún bit.',
      detalle: [
        'La norma promete que, si se convierte un puntero a `void` en `uintptr_t` y después se vuelve a convertir, sale un puntero igual al de partida.',
        'El tipo es opcional en la norma, para las máquinas en las que un puntero no cabe en ningún entero. Los sistemas que usas todos los días lo tienen.',
      ],
      cita: { recurso: C23, lugar: '§7.22.1.4' },
    },
    {
      id: 'convertir/p',
      padre: 'convertir',
      nombre: '`p`',
      categoria: 'norma',
      queEs: 'El puntero que ha devuelto `mmap`. Es múltiplo de 4096 y casi nunca de 2 MiB.',
      porQue: 'Es el punto de partida. La región empieza aquí y mide 2 MiB más de lo que hace falta.',
    },
    {
      id: 'convertir/direccion',
      padre: 'convertir',
      nombre: '`direccion`',
      categoria: 'norma',
      queEs: 'La misma dirección, ya como número.',
      porQue: 'Se usa dos veces, aquí debajo y al calcular cuánto hay que avanzar.',
    },
    {
      id: 'redondear',
      padre: null,
      nombre: 'Redondear hacia arriba',
      categoria: 'norma',
      queEs: 'Calcula el primer múltiplo de 2 MiB que hay a partir de `direccion`.',
      porQue: 'Una página de 2 MiB solo puede empezar en un múltiplo de 2 MiB.',
      detalle: [
        'Vale para cualquier tamaño que sea una potencia de dos. Para los demás, la máscara no sirve y hay que dividir.',
      ],
    },
    {
      id: 'redondear/alineada',
      padre: 'redondear',
      nombre: '`alineada`',
      categoria: 'norma',
      queEs: 'El resultado, un número que acaba en 21 ceros en binario.',
      porQue: 'La diferencia `alineada - direccion` es lo que se le suma después a `p`.',
    },
    {
      id: 'redondear/pasarse',
      padre: 'redondear',
      nombre: 'Pasarse sin llegar al siguiente',
      categoria: 'norma',
      queEs: 'Suma a la dirección 2 MiB menos un byte.',
      porQue:
        'Lo que viene detrás solo sabe redondear hacia abajo. Sumando antes casi un tramo entero, bajar deja en el múltiplo de arriba.',
      sinElla:
        'La máscara sola daría el múltiplo anterior, que está fuera de la memoria que dio `mmap` salvo que la región ya empezara alineada.',
    },
    {
      id: 'redondear/pasarse/casi-dos-mib',
      padre: 'redondear/pasarse',
      nombre: '`+ ENORME - 1`',
      categoria: 'norma',
      queEs: '2\u202f097\u202f151 bytes, uno menos que 2 MiB.',
      porQue:
        'Con ese uno de menos, una dirección que ya era múltiplo no llega al siguiente y se queda donde estaba.',
      sinElla: 'Sumando 2 MiB justos, a quien ya estaba bien colocado se le haría saltar un tramo entero.',
    },
    {
      id: 'redondear/y',
      padre: 'redondear',
      nombre: '`&`',
      categoria: 'norma',
      queEs:
        'Compara los dos números bit a bit y deja un 1 solo donde los dos tienen un 1. Entre dos números, `&` no tiene nada que ver con la dirección de una variable.',
      porQue: 'Es la forma de quedarse con unos bits y borrar otros de una vez.',
      cita: { recurso: C23, lugar: '§6.5.11' },
    },
    {
      id: 'redondear/mascara',
      padre: 'redondear',
      nombre: 'La máscara',
      categoria: 'norma',
      queEs: 'Un número con los 21 bits de abajo a 0 y todos los demás a 1.',
      porQue: 'Con `&`, los ceros borran y los unos dejan pasar.',
    },
    {
      id: 'redondear/mascara/negar',
      padre: 'redondear/mascara',
      nombre: '`~`',
      categoria: 'norma',
      queEs: 'Da la vuelta a todos los bits. Los ceros pasan a unos y los unos, a ceros.',
      porQue:
        'Escribir la máscara a mano obligaría a contar 43 unos. Es más fácil hacer su contraria y darle la vuelta.',
      cita: { recurso: C23, lugar: '§6.5.4.3, párr. 4' },
    },
    {
      id: 'redondear/mascara/unos',
      padre: 'redondear/mascara',
      nombre: '`(ENORME - 1)`',
      categoria: 'norma',
      queEs: 'Un número con los 21 bits de abajo a 1 y los demás a 0.',
      porQue:
        '2 MiB en binario es un 1 seguido de 21 ceros. Al restarle uno, el 1 desaparece y los 21 ceros se vuelven unos, igual que 1000 − 1 son tres nueves.',
      sinElla: '`~` necesita algo a lo que dar la vuelta.',
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'convertir/tipo',
      hacia: 'convertir/p',
      explicacion: 'Lee la dirección como un entero. Los bits son los mismos.',
    },
    {
      tipo: 'alimenta',
      desde: 'convertir/p',
      hacia: 'convertir/direccion',
      explicacion: 'De aquí sale el número que se guarda.',
    },
    {
      tipo: 'alimenta',
      desde: 'convertir/direccion',
      hacia: 'redondear/pasarse',
      explicacion: 'Es la dirección que hay que subir.',
    },
    {
      tipo: 'alimenta',
      desde: 'redondear/pasarse/casi-dos-mib',
      hacia: 'redondear/pasarse',
      explicacion: 'Es lo que se le suma.',
    },
    {
      tipo: 'alimenta',
      desde: 'redondear/pasarse',
      hacia: 'redondear/y',
      explicacion: 'Es el número del que se van a borrar los bits de abajo.',
    },
    {
      tipo: 'controla',
      desde: 'redondear/mascara',
      hacia: 'redondear/y',
      explicacion: 'Dice qué bits pasan y cuáles se quedan a cero.',
    },
    {
      tipo: 'necesita',
      desde: 'redondear/mascara/negar',
      hacia: 'redondear/mascara/unos',
      explicacion: 'Le da la vuelta para tener los ceros abajo.',
    },
    {
      tipo: 'necesita',
      desde: 'redondear/y',
      hacia: 'redondear/pasarse',
      explicacion: 'Borrar bits solo baja. Para subir hay que haberse pasado antes.',
    },
    {
      tipo: 'alimenta',
      desde: 'redondear/y',
      hacia: 'redondear/alineada',
      explicacion: 'Es el resultado de la cuenta.',
    },
  ],
  recorridos: [
    {
      id: 'en-orden',
      titulo: 'La cuenta, en el orden en que se hace',
      pasos: [
        {
          pieza: 'convertir',
          texto: 'La dirección que guarda `p` pasa a ser un número. Supón que es 5 MiB justos.',
        },
        {
          pieza: 'redondear/pasarse',
          texto: 'Se le suman 2 MiB menos un byte y sale un byte menos que 7 MiB.',
        },
        {
          pieza: 'redondear/mascara/unos',
          texto: 'Aparte, 2 MiB menos uno es un número con 21 unos abajo.',
        },
        { pieza: 'redondear/mascara/negar', texto: 'Al darle la vuelta, los 21 de abajo quedan a cero.' },
        {
          pieza: 'redondear/y',
          texto:
            'El `&` borra esos 21 bits. Lo que se borra es casi 1 MiB, y quedan 6 MiB, que es múltiplo de 2 MiB.',
        },
        {
          pieza: 'redondear/alineada',
          texto: 'La región empezará en 6 MiB. Se ha perdido 1 MiB de lo pedido.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: C23, lugar: '§6.5.4.3, §6.5.11 y §7.22.1.4' }],
};

export default diseccion;
