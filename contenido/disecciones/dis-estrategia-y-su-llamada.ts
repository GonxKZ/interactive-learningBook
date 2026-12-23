import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const GAMMA = '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop';

const texto = `std::unique_ptr<Mezcla> mezcla = std::make_unique<Opacidad>(128);

for (std::size_t i = 0; i < fondo.size(); ++i)
    fondo[i] = mezcla->con(fondo[i], tinta[i]);
`;

const diseccion: Diseccion = {
  id: 'dis-estrategia-y-su-llamada',
  titulo: 'Una estrategia con objetos, al crearla y al usarla',
  pregunta: '¿Dónde se pide memoria y dónde se salta?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Se crea una mezcla con opacidad 128 y se guarda como una mezcla cualquiera. Después, para cada color de la fila, se le pregunta a esa mezcla cuánto sale.',
  tramos: {
    crear: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 66 }],
    'crear/dueno': [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 24 }],
    'crear/dueno/base': [{ linea: 1, columna: 17, lineaFinal: 1, columnaFinal: 23 }],
    'crear/pedir': [{ linea: 1, columna: 34, lineaFinal: 1, columnaFinal: 65 }],
    'crear/pedir/clase': [{ linea: 1, columna: 51, lineaFinal: 1, columnaFinal: 59 }],
    'crear/pedir/dato': [{ linea: 1, columna: 61, lineaFinal: 1, columnaFinal: 64 }],
    bucle: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 47 }],
    mezclar: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 48 }],
    'mezclar/flecha': [{ linea: 4, columna: 16, lineaFinal: 4, columnaFinal: 24 }],
    'mezclar/con': [{ linea: 4, columna: 24, lineaFinal: 4, columnaFinal: 27 }],
    'mezclar/argumentos': [{ linea: 4, columna: 27, lineaFinal: 4, columnaFinal: 47 }],
    'mezclar/guardar': [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 15 }],
  },
  piezas: [
    {
      id: 'crear',
      padre: null,
      nombre: 'Crear la estrategia',
      categoria: 'ilustracion',
      queEs: 'Se hace una vez, cuando se elige cómo se mezcla la capa.',
      porQue: 'Aquí se paga la petición de memoria. En el bucle ya no se pide nada.',
      sinElla: 'La fila no tendría a quién preguntar.',
    },
    {
      id: 'crear/dueno',
      padre: 'crear',
      nombre: 'El dueño',
      categoria: 'implementacion',
      queEs: 'Un puntero de 8 bytes que libera el objeto cuando desaparece.',
      porQue: 'Las mezclas miden distinto. Guardando un puntero, la capa mide siempre lo mismo.',
      detalle: [
        'Para liberarlo llama al destructor virtual de `Mezcla`. Es otra llamada a través de la tabla, y hace falta porque el dueño no sabe si dentro hay una `Opacidad`.',
      ],
      sinElla: 'Habría que acordarse de escribir el `delete`.',
    },
    {
      id: 'crear/dueno/base',
      padre: 'crear/dueno',
      nombre: 'Lo único que se sabe después',
      categoria: 'ilustracion',
      queEs: 'El nombre de la clase base. De aquí en adelante nadie recuerda que era una `Opacidad`.',
      porQue: 'Es lo que permite cambiar una mezcla por otra sin tocar el bucle.',
      detalle: [
        'También es lo que le tapa los ojos al compilador, que no puede meter la función en el bucle porque no sabe cuál es.',
      ],
      sinElla: 'La fila estaría atada a una mezcla concreta.',
      cita: { recurso: GAMMA, lugar: '§3.2, pp. 6 y 7' },
    },
    {
      id: 'crear/pedir',
      padre: 'crear',
      nombre: 'La petición de memoria',
      categoria: 'implementacion',
      queEs: 'Pide 16 bytes y construye allí el objeto.',
      porQue: 'El objeto tiene que seguir vivo cuando acabe la función que lo crea.',
      cifras: [
        { nombre: 'La dirección de la tabla', valor: '8 bytes', categoria: 'implementacion' },
        { nombre: 'La opacidad', valor: '4 bytes', categoria: 'implementacion' },
        { nombre: 'Relleno', valor: '4 bytes', categoria: 'implementacion' },
      ],
      sinElla: 'No habría objeto al que apuntar.',
    },
    {
      id: 'crear/pedir/clase',
      padre: 'crear/pedir',
      nombre: 'Aquí se elige',
      categoria: 'ilustracion',
      queEs: 'El único sitio en el que aparece el nombre de la mezcla.',
      porQue: 'Su constructor escribe en los primeros 8 bytes la dirección de la tabla de `Opacidad`.',
      sinElla: 'No se sabría qué función hay detrás de `con`.',
    },
    {
      id: 'crear/pedir/dato',
      padre: 'crear/pedir',
      nombre: 'El dato de esta mezcla',
      categoria: 'ilustracion',
      queEs: 'Cuánto tapa la tinta, de 0 a 255.',
      porQue:
        'Por él hacen falta objetos distintos. `Multiplicar` no tiene datos y le bastaría uno para todas las capas.',
      sinElla: 'El objeto solo tendría la dirección de la tabla.',
    },
    {
      id: 'bucle',
      padre: null,
      nombre: 'El bucle',
      categoria: 'ilustracion',
      queEs: 'Una vuelta por cada color de cada píxel.',
      porQue:
        'Todo lo que se haga dentro se multiplica. Un lienzo de 2000 por 1500 con tres colores son nueve millones de vueltas.',
      sinElla: 'Una llamada suelta no la nota nadie.',
    },
    {
      id: 'mezclar',
      padre: null,
      nombre: 'La llamada',
      categoria: 'implementacion',
      queEs: 'Dos lecturas de memoria y un salto antes de empezar a mezclar.',
      porQue: 'Adónde hay que ir está escrito en el objeto, y hay que ir a mirarlo.',
      sinElla: 'No se mezclaría nada.',
    },
    {
      id: 'mezclar/flecha',
      padre: 'mezclar',
      nombre: 'Primera lectura, el objeto',
      categoria: 'implementacion',
      queEs:
        'Con el puntero se va al objeto y se leen sus primeros 8 bytes, que son la dirección de la tabla.',
      porQue: 'Cada objeto lleva la de su clase, y es lo que distingue a una mezcla de otra.',
      detalle: ['En el bucle compilado es `mov (%r12),%rax`.'],
      sinElla: 'No se sabría en qué tabla mirar.',
    },
    {
      id: 'mezclar/con',
      padre: 'mezclar',
      nombre: 'Segunda lectura, la tabla, y el salto',
      categoria: 'implementacion',
      queEs: 'Se lee la tercera casilla de la tabla y se salta a la dirección que haya.',
      porQue: '`con` ocupa la misma casilla en todas las clases que heredan de `Mezcla`.',
      detalle: [
        'Es `call *0x10(%rax)`. El 0x10 son 16 bytes, dos casillas de 8. En ellas están las dos versiones del destructor.',
      ],
      sinElla: 'Se leería la dirección y nadie saltaría a ella.',
    },
    {
      id: 'mezclar/argumentos',
      padre: 'mezclar',
      nombre: 'Lo que se le da',
      categoria: 'ilustracion',
      queEs:
        'Dos números de un byte. Sin escribirlo se le pasa también el objeto, para que encuentre su opacidad.',
      porQue: 'La función se comparte entre todas las `Opacidad`, y lo que cambia es el objeto.',
      sinElla: 'La mezcla no sabría qué mezclar.',
    },
    {
      id: 'mezclar/guardar',
      padre: 'mezclar',
      nombre: 'Un resultado cada vez',
      categoria: 'implementacion',
      queEs: 'Vuelve un byte y se guarda.',
      porQue:
        'El procesador podría mezclar dieciséis de golpe. Con una función que recibe uno y devuelve uno, no hay manera.',
      sinElla: 'Se calcularía el color y se perdería.',
    },
  ],
  relaciones: [
    {
      tipo: 'posee',
      desde: 'crear/dueno',
      hacia: 'crear/pedir',
      explicacion: 'Lo libera cuando desaparece.',
    },
    {
      tipo: 'describe',
      desde: 'crear/dueno/base',
      hacia: 'mezclar/con',
      explicacion: 'Dice qué funciones se pueden pedir y en qué casilla de la tabla está cada una.',
    },
    {
      tipo: 'controla',
      desde: 'crear/pedir/clase',
      hacia: 'mezclar/con',
      explicacion: 'La tabla que se escribe al crear el objeto decide adónde se salta en cada vuelta.',
    },
    {
      tipo: 'alimenta',
      desde: 'crear/pedir/dato',
      hacia: 'mezclar/argumentos',
      explicacion: 'La función lo encuentra en el objeto que se le pasa.',
    },
    {
      tipo: 'precede',
      desde: 'mezclar/flecha',
      hacia: 'mezclar/con',
      explicacion: 'Sin la primera lectura no se puede hacer la segunda.',
    },
    { tipo: 'controla', desde: 'bucle', hacia: 'mezclar', explicacion: 'La repite una vez por color.' },
    {
      tipo: 'espera',
      desde: 'mezclar/guardar',
      hacia: 'mezclar/con',
      explicacion: 'Hasta que la función no vuelve no hay nada que guardar.',
    },
    {
      tipo: 'precede',
      desde: 'crear',
      hacia: 'bucle',
      explicacion: 'Se crea una vez y se usa en todas las vueltas.',
    },
  ],
  recorridos: [
    {
      id: 'una-vuelta',
      titulo: 'De la petición al salto',
      pasos: [
        { pieza: 'crear/pedir', texto: 'Al crearla se piden 16 bytes. Solo se hace una vez.' },
        { pieza: 'crear/dueno/base', texto: 'Se guarda como una `Mezcla` y se olvida cuál es.' },
        { pieza: 'mezclar/flecha', texto: 'En cada color se va al objeto a por la dirección de su tabla.' },
        { pieza: 'mezclar/con', texto: 'Se va a la tabla a por la dirección de `con`, y se salta.' },
        { pieza: 'mezclar/guardar', texto: 'Vuelve un byte. A la vuelta siguiente, todo otra vez.' },
      ],
    },
  ],
  fuentes: [{ recurso: GAMMA, lugar: '§3.2, pp. 6 y 7' }],
};

export default diseccion;
