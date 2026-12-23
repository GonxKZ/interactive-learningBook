import type { Lamina } from '#dominio/anatomia/lamina.ts';

const GJ = { recurso: '08-paper-1998-bracha-odersky-wadler-gj', lugar: '§3, p. 5' };
const BORRADO = { recurso: '09-2026-jls27', lugar: '§4.6, p. 79' };
const PUENTE = { recurso: '09-2026-jls27', lugar: '§15.12.4.5, p. 662' };
const FIRMA = { recurso: '09-2026-jvms27', lugar: '§4.7.9, p. 134' };
const CLASE = { recurso: '09-2026-jls27', lugar: '§8.1.2, p. 252' };

const lamina: Lamina = {
  id: 'lam-borrado',
  titulo: 'Lo que queda de una Caja<Integer>',
  pregunta: '¿Dónde acaba cada cosa que se escribe entre ángulos?',
  omite: [
    'La caja implementa `Comparable<Caja<T>>` y su dato se guarda en un campo. El constructor no se dibuja.',
    'Lo que hay en la memoria es lo de HotSpot 21 con las opciones que trae puestas. Otra máquina virtual puede colocar los objetos de otra manera.',
  ],
  fuentes: [GJ, BORRADO, PUENTE, FIRMA, CLASE],
  piezas: [
    {
      id: 'fuente',
      padre: null,
      nombre: 'Lo que se escribe, `Caja.java`',
      categoria: 'norma',
      queEs: 'La clase con su parámetro de tipo, como la lee el compilador.',
      porQue: 'Aquí se comprueban los tipos. Lo que está mal no pasa de este punto.',
      cita: BORRADO,
    },
    {
      id: 'fuente/cota',
      padre: 'fuente',
      nombre: 'La cota, `T extends Comparable<T>`',
      ingles: 'bound',
      categoria: 'norma',
      queEs: 'El límite de lo que puede ser `T`.',
      porQue: 'Permite llamar a `compareTo` sobre el dato sin saber de qué clase es.',
      sinElla: '`T` se quedaría en `Object`, que no sabe compararse.',
      cita: BORRADO,
    },
    {
      id: 'fuente/dame',
      padre: 'fuente',
      nombre: '`T dame()`',
      categoria: 'norma',
      queEs: 'Un método que promete devolver lo que se guardó, con su tipo.',
      porQue: 'Quien tiene una `Caja<Integer>` recibe un `Integer` sin escribir ninguna conversión.',
    },
    {
      id: 'fuente/compara',
      padre: 'fuente',
      nombre: '`int compareTo(Caja<T> otra)`',
      categoria: 'norma',
      queEs: 'El método que pide `Comparable<Caja<T>>`.',
      porQue: 'Con los tipos puestos, es el mismo que declara la interfaz.',
    },
    {
      id: 'uso',
      padre: null,
      nombre: 'La línea que usa la caja',
      categoria: 'norma',
      queEs: '`Integer n = caja.dame();`, en otra clase cualquiera.',
      porQue: 'Aquí se sabe que la caja es de `Integer`. Dentro de `Caja` no se sabe.',
    },
    {
      id: 'uso/conversion',
      padre: 'uso',
      nombre: 'La conversión, `checkcast Integer`',
      categoria: 'observacion',
      queEs: 'Una instrucción que comprueba lo que ha devuelto `dame`.',
      porQue: 'El método borrado promete un `Comparable`, y la variable pide un `Integer`.',
      sinElla:
        'En cuanto se usara `n` como un `Integer`, la máquina virtual rechazaría la clase entera antes de empezar.',
      cita: GJ,
    },
    {
      id: 'clase',
      padre: null,
      nombre: 'Lo que se compila, `Caja.class`',
      categoria: 'norma',
      queEs: 'Un solo archivo, que sirve para todas las cajas.',
      porQue: 'Con uno basta, porque dentro ya no hay ninguna `T`.',
      sinElla: 'Habría que compilar una clase para cada tipo, como en C++.',
      cita: CLASE,
    },
    {
      id: 'clase/dato',
      padre: 'clase',
      nombre: 'El campo, `Comparable dato`',
      categoria: 'observacion',
      queEs: 'Una referencia a cualquier cosa que se sepa comparar.',
      porQue: 'Donde ponía `T` ha quedado su cota.',
      sinElla: 'No habría dónde guardar nada.',
      cita: BORRADO,
    },
    {
      id: 'clase/compara',
      padre: 'clase',
      nombre: '`compareTo(Caja)`',
      categoria: 'observacion',
      queEs: 'El método que se ha escrito, sin los ángulos.',
      porQue: 'Recibe una `Caja`, y `Comparable` borrada pide uno que reciba un `Object`.',
      sinElla:
        'No habría manera de comparar dos cajas. Lo que hace falta comparar lo sabe quien escribió la clase.',
    },
    {
      id: 'clase/puente',
      padre: 'clase',
      nombre: '`compareTo(Object)`',
      ingles: 'bridge method',
      categoria: 'observacion',
      queEs: 'El puente. Comprueba que le llega una `Caja` y llama al otro.',
      porQue: 'Quien ordena una lista llama a este, porque es el que declara `Comparable`.',
      sinElla: 'Al ordenar saltaría un `AbstractMethodError`.',
      cita: PUENTE,
    },
    {
      id: 'clase/firma',
      padre: 'clase',
      nombre: 'El atributo `Signature`',
      categoria: 'norma',
      queEs: 'La declaración con sus tipos, guardada aparte.',
      porQue: 'Otro programa se puede compilar contra este archivo sin tener `Caja.java`.',
      sinElla: 'El compilador vería una clase cruda, con `Comparable` en lugar de `T`.',
      cita: FIRMA,
    },
    {
      id: 'memoria',
      padre: null,
      nombre: 'Lo que hay en la memoria',
      categoria: 'observacion',
      queEs: 'Dos objetos. Entre los dos son 32 bytes para un número de 4.',
      porQue: 'El campo de la caja es una referencia, y un `int` tiene que ir en un objeto.',
    },
    {
      id: 'memoria/caja',
      padre: 'memoria',
      nombre: 'La `Caja`, 16 bytes',
      categoria: 'observacion',
      queEs: 'Doce bytes de cabecera y cuatro de la referencia.',
      porQue: 'Mide lo mismo guarde lo que guarde. En ningún sitio pone que sea de `Integer`.',
      cita: CLASE,
    },
    {
      id: 'memoria/numero',
      padre: 'memoria',
      nombre: 'El `Integer`, 16 bytes',
      categoria: 'observacion',
      queEs: 'Otra cabecera y los cuatro bytes del número.',
      porQue: 'Este sí sabe lo que es. Su clase es la que mira el `checkcast`.',
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'fuente/cota',
      hacia: 'clase/dato',
      explicacion: 'Cada `T` se cambia por su cota.',
    },
    {
      tipo: 'transforma',
      desde: 'fuente/compara',
      hacia: 'clase/compara',
      explicacion: 'Se quita lo que va entre ángulos.',
    },
    {
      tipo: 'necesita',
      desde: 'clase/puente',
      hacia: 'clase/compara',
      explicacion: 'Después de comprobar lo que recibe, le pasa el trabajo.',
    },
    {
      tipo: 'describe',
      desde: 'clase/firma',
      hacia: 'fuente/dame',
      explicacion: 'Guarda que devolvía una `T`. El compilador lo lee al compilar la línea de uso.',
    },
    {
      tipo: 'transforma',
      desde: 'fuente/dame',
      hacia: 'uso/conversion',
      explicacion: 'Lo que el método ya no puede prometer lo comprueba quien llama.',
    },
    {
      tipo: 'describe',
      desde: 'clase',
      hacia: 'memoria/caja',
      explicacion: 'Todas las cajas llevan en la cabecera esta misma clase.',
    },
    {
      tipo: 'apunta',
      desde: 'memoria/caja',
      hacia: 'memoria/numero',
      explicacion: 'Es la referencia del campo `dato`.',
    },
    {
      tipo: 'espera',
      desde: 'uso/conversion',
      hacia: 'memoria/numero',
      explicacion: 'Para comprobar la clase hay que ir al objeto y leer su cabecera.',
    },
  ],
  recorridos: [
    {
      id: 'sacar-el-numero',
      titulo: 'Sacar el número',
      pasos: [
        { pieza: 'uso', texto: 'La línea llama a `dame` con una `Caja<Integer>`.' },
        { pieza: 'memoria/caja', texto: 'El objeto solo sabe que es una `Caja`.' },
        { pieza: 'clase/dato', texto: 'Devuelve lo que hay en el campo, un `Comparable`.' },
        { pieza: 'uso/conversion', texto: 'La línea comprueba que es un `Integer`.' },
        { pieza: 'memoria/numero', texto: 'Lo es, y se lee el número.' },
      ],
    },
    {
      id: 'ordenar-cajas',
      titulo: 'Ordenar una lista de cajas',
      pasos: [
        { pieza: 'clase/puente', texto: 'Quien ordena llama a `compareTo(Object)`, el de `Comparable`.' },
        { pieza: 'clase/compara', texto: 'El puente llama al que se ha escrito.' },
        { pieza: 'clase/dato', texto: 'Se comparan los dos datos.' },
      ],
    },
    {
      id: 'compilar-contra-el-archivo',
      titulo: 'Compilar sin el código fuente',
      pasos: [
        { pieza: 'clase/firma', texto: 'El compilador lee aquí que `dame` devolvía una `T`.' },
        { pieza: 'uso', texto: 'Con una `Caja<Integer>`, esa `T` es `Integer`.' },
        { pieza: 'uso/conversion', texto: 'Y ya sabe qué comprobación tiene que añadir.' },
      ],
    },
  ],
};

export default lamina;
