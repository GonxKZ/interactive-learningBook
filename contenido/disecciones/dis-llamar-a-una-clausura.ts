import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const SICP: Cita = { recurso: '06-1996-abelson-sussman-sicp-2ed', lugar: '§4.1, pág. 492 y 493' };

const texto = `const { codigo, entorno } = comoClausura(quien);
gasta(1, sitio);
let dentro = entorno;
for (const [i, valor] of valores.entries()) {
  const nombre = codigo.parametros[i] ?? '';
  dentro = { nombre, celda: { valor }, fuera: dentro };
}
return bloque(codigo.cuerpo, dentro) ?? null;
`;

const diseccion: Diseccion = {
  id: 'dis-llamar-a-una-clausura',
  titulo: 'Llamar a una función, pieza a pieza',
  pregunta: '¿Dónde está escrito que una función ve lo que se veía donde la crearon?',
  gramatica: 'typescript',
  texto,
  seLee:
    'Saca de la clausura el código y el entorno. Gasta una unidad. Parte del entorno de la clausura y añade un eslabón por parámetro, cada uno con su valor en una celda nueva. Ejecuta el cuerpo con ese entorno y devuelve lo que salga, o `null` si no sale nada.',
  tramos: {
    abrir: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 49 }],
    'abrir/codigo': [{ linea: 1, columna: 9, lineaFinal: 1, columnaFinal: 15 }],
    'abrir/entorno': [{ linea: 1, columna: 17, lineaFinal: 1, columnaFinal: 24 }],
    gasto: [{ linea: 2, columna: 1, lineaFinal: 2, columnaFinal: 17 }],
    'gasto/sitio': [{ linea: 2, columna: 10, lineaFinal: 2, columnaFinal: 15 }],
    partida: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 22 }],
    parametros: [{ linea: 4, columna: 1, lineaFinal: 7, columnaFinal: 2 }],
    'parametros/parejas': [{ linea: 4, columna: 6, lineaFinal: 4, columnaFinal: 43 }],
    'parametros/nombre': [{ linea: 5, columna: 3, lineaFinal: 5, columnaFinal: 45 }],
    'parametros/eslabon': [{ linea: 6, columna: 3, lineaFinal: 6, columnaFinal: 56 }],
    'parametros/eslabon/celda': [{ linea: 6, columna: 22, lineaFinal: 6, columnaFinal: 38 }],
    'parametros/eslabon/fuera': [{ linea: 6, columna: 40, lineaFinal: 6, columnaFinal: 53 }],
    cuerpo: [{ linea: 8, columna: 1, lineaFinal: 8, columnaFinal: 46 }],
    'cuerpo/nada': [{ linea: 8, columna: 38, lineaFinal: 8, columnaFinal: 45 }],
  },
  piezas: [
    {
      id: 'abrir',
      padre: null,
      nombre: 'Abrir la clausura',
      categoria: 'implementacion',
      queEs: 'Saca las dos cosas que guarda y les pone nombre.',
      porQue: 'Para ejecutar una función hacen falta las dos, qué hacer y a qué se refieren sus nombres.',
      sinElla: 'No habría nada que ejecutar.',
      termino: 'clausura',
      detalle: [
        '`comoClausura` comprueba antes que el valor es una función. En un programa que ha pasado por el comprobador de tipos siempre lo es.',
      ],
    },
    {
      id: 'abrir/codigo',
      padre: 'abrir',
      nombre: '`codigo`',
      categoria: 'implementacion',
      queEs: 'El nodo del árbol de la función, con los nombres de sus parámetros y su cuerpo.',
      porQue: 'Es el mismo para todas las clausuras que salgan de esa línea del programa.',
      sinElla: 'El entorno no serviría para nada.',
    },
    {
      id: 'abrir/entorno',
      padre: 'abrir',
      nombre: '`entorno`',
      categoria: 'implementacion',
      queEs: 'La cadena que había cuando se creó la función.',
      porQue: 'La función puede usar nombres que no son suyos, y tienen que ser los que se veían desde allí.',
      sinElla: 'Una función solo podría usar sus parámetros y lo que declare dentro.',
      termino: 'entorno',
    },
    {
      id: 'gasto',
      padre: null,
      nombre: 'La unidad de la llamada',
      categoria: 'implementacion',
      queEs: 'Apunta que se ha hecho una llamada, y para el programa si ya no quedan unidades.',
      porQue:
        'Va detrás de evaluar los argumentos y delante del cuerpo. Las tres implementaciones de L cobran en ese mismo momento, y así se paran en el mismo sitio.',
      sinElla: 'Una función que llama a otra que llama a otra podría tardar años sin gastar nada.',
    },
    {
      id: 'gasto/sitio',
      padre: 'gasto',
      nombre: '`sitio`',
      categoria: 'implementacion',
      queEs: 'La línea y la columna de la llamada en el programa de L.',
      porQue: 'Si se acaba el presupuesto, el mensaje señala la llamada que ya no se pudo hacer.',
    },
    {
      id: 'partida',
      padre: null,
      nombre: 'Partir del entorno guardado',
      categoria: 'implementacion',
      queEs: 'La línea que hace que el ámbito de L sea léxico.',
      porQue:
        'Si aquí pusiera el entorno de quien llama, los nombres libres se buscarían allí, y sería ámbito dinámico.',
      sinElla: 'La función no vería ni `escribe`.',
      cita: SICP,
    },
    {
      id: 'parametros',
      padre: null,
      nombre: 'Un eslabón por parámetro',
      categoria: 'implementacion',
      queEs: 'Un bucle que da a cada parámetro el valor que le toca.',
      porQue: 'Dentro del cuerpo, un parámetro es un nombre como los demás y se busca igual.',
      sinElla: 'El cuerpo no encontraría sus parámetros.',
    },
    {
      id: 'parametros/parejas',
      padre: 'parametros',
      nombre: 'Cada valor con su lugar',
      categoria: 'implementacion',
      queEs: '`entries` da los valores de la lista con su número: el 0 y el primero, el 1 y el segundo.',
      porQue: 'Con el número se encuentra el nombre del parámetro, que está en otra lista.',
    },
    {
      id: 'parametros/nombre',
      padre: 'parametros',
      nombre: 'El nombre del parámetro',
      categoria: 'implementacion',
      queEs: 'El que está en el mismo lugar de la lista de parámetros.',
      porQue:
        'TypeScript no sabe que las dos listas miden lo mismo, y obliga a decir qué se pone si no hay nombre. El comprobador de tipos de L ya se había asegurado.',
    },
    {
      id: 'parametros/eslabon',
      padre: 'parametros',
      nombre: 'El eslabón nuevo',
      categoria: 'implementacion',
      queEs: 'Lleva el nombre y una celda, y apunta a la cadena que había hasta ahora.',
      porQue:
        'Se hace otro en lugar de cambiar el que hay, porque la clausura guarda ese y se puede volver a llamar.',
      sinElla: 'La segunda llamada se encontraría con los parámetros de la primera.',
    },
    {
      id: 'parametros/eslabon/celda',
      padre: 'parametros/eslabon',
      nombre: 'La celda',
      categoria: 'implementacion',
      queEs: 'Un objeto recién hecho con el valor del argumento dentro.',
      porQue:
        'Cada llamada estrena celdas. Si la función crea otra que use el parámetro, la celda la sobrevivirá.',
    },
    {
      id: 'parametros/eslabon/fuera',
      padre: 'parametros/eslabon',
      nombre: 'Lo que había antes',
      categoria: 'implementacion',
      queEs: 'El hilo hasta el resto de la cadena.',
      porQue: 'Si el nombre que se busca no es este parámetro, hay que seguir buscando.',
    },
    {
      id: 'cuerpo',
      padre: null,
      nombre: 'Ejecutar el cuerpo',
      categoria: 'implementacion',
      queEs: 'El cuerpo es un bloque como los del `si` y el `para`, y lo ejecuta la misma función.',
      porQue: 'De aquí se vuelve a `evaluar`, que se encontrará otras llamadas y volverá a esta función.',
      sinElla: 'Se habría preparado todo para nada.',
    },
    {
      id: 'cuerpo/nada',
      padre: 'cuerpo',
      nombre: '`?? null`',
      categoria: 'implementacion',
      queEs: 'Si el cuerpo llega al final sin ningún `devuelve`, la llamada vale `null`.',
      porQue:
        '`undefined` quiere decir «sigue con la sentencia siguiente», y fuera de esta función ya no hay ninguna que seguir.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'gasto/sitio',
      hacia: 'gasto',
      explicacion: 'Es lo que saldrá en el mensaje si no queda presupuesto.',
    },
    {
      tipo: 'apunta',
      desde: 'parametros/eslabon/fuera',
      hacia: 'partida',
      explicacion: 'El primer eslabón que se añade apunta al entorno de la clausura.',
    },
    {
      tipo: 'transforma',
      desde: 'cuerpo',
      hacia: 'cuerpo/nada',
      explicacion: 'Solo cuando el cuerpo acaba sin haber devuelto nada.',
    },
    {
      tipo: 'alimenta',
      desde: 'abrir/entorno',
      hacia: 'partida',
      explicacion: 'Es el principio de la cadena con la que se va a ejecutar el cuerpo.',
    },
    {
      tipo: 'alimenta',
      desde: 'abrir/codigo',
      hacia: 'parametros/nombre',
      explicacion: 'Trae los nombres de los parámetros, en orden.',
    },
    {
      tipo: 'alimenta',
      desde: 'abrir/codigo',
      hacia: 'cuerpo',
      explicacion: 'Trae las sentencias que hay que ejecutar.',
    },
    {
      tipo: 'alimenta',
      desde: 'parametros/parejas',
      hacia: 'parametros/eslabon/celda',
      explicacion: 'El valor del argumento, ya calculado.',
    },
    {
      tipo: 'precede',
      desde: 'gasto',
      hacia: 'cuerpo',
      explicacion: 'Si no queda presupuesto, el cuerpo no llega a empezar.',
    },
    {
      tipo: 'necesita',
      desde: 'cuerpo',
      hacia: 'partida',
      explicacion: 'Sin entorno no se puede evaluar ni un nombre.',
    },
    {
      tipo: 'necesita',
      desde: 'cuerpo',
      hacia: 'parametros/eslabon',
      explicacion: 'De aquí salen los valores con los que se ha llamado a la función.',
    },
  ],
  recorridos: [
    {
      id: 'llamar-a-cuadrado',
      titulo: 'La llamada cuadrado(3)',
      pasos: [
        { pieza: 'abrir', texto: 'El valor de `cuadrado` es una clausura. Se saca lo que lleva dentro.' },
        { pieza: 'gasto', texto: 'Se apunta una unidad.' },
        { pieza: 'partida', texto: 'La cadena empieza en lo que se veía al declarar `cuadrado`.' },
        {
          pieza: 'parametros/eslabon',
          texto: 'Se le añade un eslabón que se llama `n`, con un 3 en su celda.',
        },
        { pieza: 'cuerpo', texto: 'Con él se ejecuta `devuelve n * n;`, que da 9.' },
      ],
    },
  ],
  fuentes: [SICP],
};

export default diseccion;
