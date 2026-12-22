import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';
const VALVANO = 'valvano-2014-ebook-c06-ports-mmio';

const diseccion: Diseccion = {
  id: 'dis-registro-mapeado',
  titulo: 'Un registro con nombre de variable',
  pregunta: '¿Cómo se convierte un número en algo que se puede leer y escribir?',
  gramatica: 'cpp',
  texto: '#define RCC_APB2ENR (*(volatile uint32_t *)0x40021018)\n',
  seLee:
    'Donde ponga RCC_APB2ENR, pon lo que hay en la dirección 0x40021018, que son 32 bits sin signo que pueden cambiar solos.',
  tramos: {
    define: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 8 }],
    nombre: [{ linea: 1, columna: 9, lineaFinal: 1, columnaFinal: 20 }],
    expresion: [{ linea: 1, columna: 21, lineaFinal: 1, columnaFinal: 55 }],
    llegar: [{ linea: 1, columna: 22, lineaFinal: 1, columnaFinal: 23 }],
    conversion: [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 44 }],
    volatile: [{ linea: 1, columna: 24, lineaFinal: 1, columnaFinal: 32 }],
    ancho: [{ linea: 1, columna: 33, lineaFinal: 1, columnaFinal: 41 }],
    puntero: [{ linea: 1, columna: 42, lineaFinal: 1, columnaFinal: 43 }],
    direccion: [{ linea: 1, columna: 44, lineaFinal: 1, columnaFinal: 54 }],
  },
  piezas: [
    {
      id: 'define',
      padre: null,
      nombre: '`#define`',
      categoria: 'norma',
      queEs: 'La orden de sustituir un nombre por un texto. Se cumple antes de compilar, copiando y pegando.',
      porQue:
        'Escribir la dirección en cada sitio donde hace falta es pedir que un día se escriba mal. Así aparece una vez.',
      detalle: [
        'Como solo copia texto, el nombre no ocupa memoria ni existe en el programa ya compilado.',
        'La línea no lleva punto y coma al final. Si lo llevara, se copiaría también.',
      ],
      cita: { recurso: C23, lugar: '§6.10.5' },
    },
    {
      id: 'nombre',
      padre: null,
      nombre: 'El nombre del registro',
      categoria: 'observacion',
      queEs:
        'El que le da el fabricante en su manual. `RCC` es el bloque que reparte el reloj, `APB2` el bus en el que están los puertos de patas y `ENR`, *enable register*.',
      porQue: 'Con el mismo nombre que en el manual, quien lee el programa puede buscar qué hace cada bit.',
      sinElla: 'La sustitución no tendría a qué responder, y habría que escribir la dirección en cada línea.',
      cita: { recurso: 'brown-2016-discovering-stm32', lugar: 'p. 62' },
    },
    {
      id: 'expresion',
      padre: null,
      nombre: 'La expresión que lo sustituye',
      categoria: 'norma',
      queEs: 'Algo que se puede poner a los dos lados del `=`, igual que una variable.',
      porQue:
        'Con ella, `RCC_APB2ENR = 1;` escribe en el registro y `x = RCC_APB2ENR;` lo lee, sin que haya ninguna variable declarada.',
      detalle: [
        'Los paréntesis de fuera protegen la copia. Sin ellos, lo que haya alrededor podría agruparse con el asterisco de otra manera.',
      ],
    },
    {
      id: 'llegar',
      padre: 'expresion',
      nombre: 'El asterisco de fuera',
      categoria: 'norma',
      queEs: 'El que llega a lo que hay en la dirección.',
      porQue:
        'Un puntero es solo la dirección. Para leer o escribir lo que hay en ella, C pide un asterisco delante.',
      sinElla:
        'El nombre valdría la dirección. `x = RCC_APB2ENR;` guardaría un puntero en `x` y no leería el registro.',
      cita: { recurso: VALVANO, lugar: '§6.3' },
    },
    {
      id: 'conversion',
      padre: 'expresion',
      nombre: 'La conversión',
      categoria: 'implementacion',
      queEs:
        'Un tipo entre paréntesis, que convierte lo que tiene a la derecha. Aquí, un número en un puntero.',
      porQue:
        'C no deja poner un asterisco delante de un entero, porque no sabría cuántos bytes leer. El tipo se lo dice.',
      sinElla: 'El compilador da un error, porque un entero no se puede seguir como si fuera un puntero.',
      detalle: [
        'La norma permite convertir un entero en puntero y deja a cada compilador decidir a dónde apunta. GCC y Clang usan el número tal cual.',
      ],
      cita: { recurso: C23, lugar: '§6.3.2.3, párr. 5' },
    },
    {
      id: 'volatile',
      padre: 'conversion',
      nombre: '`volatile`',
      categoria: 'norma',
      queEs: 'El aviso de que lo que hay ahí puede cambiar sin que lo haga el programa.',
      porQue:
        'Sin él, el compilador lo trata como memoria corriente y puede quitar lecturas o escrituras que cree inútiles.',
      sinElla:
        'Sin optimizar suele funcionar. Con optimizaciones, un bucle que espera un bit de este registro lo lee una vez y no vuelve a mirar.',
      termino: 'volatile',
      cita: { recurso: C23, lugar: '§6.7.4.1, párr. 8' },
    },
    {
      id: 'ancho',
      padre: 'conversion',
      nombre: '`uint32_t`',
      categoria: 'norma',
      queEs: 'Un entero sin signo de 32 bits justos.',
      porQue:
        'El registro mide 32 bits. Con `unsigned long`, el mismo programa pediría 32 en el microcontrolador y 64 en un PC con Linux.',
      detalle: ['Está en `<stdint.h>`, una de las cabeceras que se pueden usar sin sistema operativo.'],
    },
    {
      id: 'puntero',
      padre: 'conversion',
      nombre: 'El asterisco de dentro',
      categoria: 'norma',
      queEs: 'El que hace que el tipo sea «puntero a». Con él, el número pasa a ser una dirección.',
      porQue:
        'Es el otro papel del mismo signo. Dentro de un tipo declara un puntero, y delante de una expresión lo sigue.',
      detalle: [
        '`volatile` está a su izquierda, así que se refiere a lo apuntado. A su derecha se referiría al puntero.',
      ],
      cita: { recurso: 'regehr-2010-nine-ways-volatile', lugar: 'error 3' },
    },
    {
      id: 'direccion',
      padre: 'expresion',
      nombre: 'La dirección',
      categoria: 'observacion',
      queEs: 'Dónde está el registro en el mapa de memoria del chip.',
      porQue: 'La eligió ST al diseñarlo y no cambia. Está en el manual y en la cabecera del fabricante.',
      detalle: [
        '`0x40021000` es el principio del bloque `RCC` y `0x18`, lo que hay que avanzar hasta este registro.',
      ],
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'define',
      hacia: 'nombre',
      explicacion: 'Sin un nombre no hay nada que sustituir.',
    },
    {
      tipo: 'transforma',
      desde: 'nombre',
      hacia: 'expresion',
      explicacion: 'Antes de compilar, cada aparición del nombre se cambia por este texto.',
    },
    {
      tipo: 'necesita',
      desde: 'llegar',
      hacia: 'conversion',
      explicacion:
        'Solo se puede seguir algo que ya sea un puntero, y además hay que saber cuánto mide lo apuntado.',
    },
    {
      tipo: 'transforma',
      desde: 'direccion',
      hacia: 'conversion',
      explicacion: 'Entra un entero y sale un puntero con el mismo valor.',
    },
    {
      tipo: 'describe',
      desde: 'ancho',
      hacia: 'llegar',
      explicacion: 'Dice cuántos bits se leen o se escriben al seguir el puntero.',
    },
    {
      tipo: 'describe',
      desde: 'volatile',
      hacia: 'llegar',
      explicacion: 'Dice que cada vez que se siga el puntero hay que ir de verdad a la dirección.',
    },
    {
      tipo: 'controla',
      desde: 'puntero',
      hacia: 'volatile',
      explicacion:
        'Decide a qué se refiere la palabra. A su izquierda habla de lo apuntado y a su derecha, del puntero.',
    },
  ],
  recorridos: [
    {
      id: 'de-dentro-afuera',
      titulo: 'De dentro afuera',
      pasos: [
        { pieza: 'direccion', texto: 'Empieza por el número. Para C es un entero como otro cualquiera.' },
        { pieza: 'puntero', texto: 'La conversión lo hace puntero. Ahora es una dirección.' },
        { pieza: 'ancho', texto: 'Lo que hay en ella son 32 bits sin signo.' },
        { pieza: 'volatile', texto: 'Y pueden cambiar solos, así que hay que ir a mirar cada vez.' },
        {
          pieza: 'llegar',
          texto: 'El asterisco de fuera llega a esos 32 bits. Desde aquí ya se lee y se escribe.',
        },
        { pieza: 'nombre', texto: 'El nombre evita escribir todo lo anterior cada vez.' },
      ],
    },
  ],
  fuentes: [
    { recurso: VALVANO, lugar: '§6.3' },
    { recurso: C23, lugar: '§6.3.2.3, §6.7.4.1 y §6.10.5' },
  ],
};

export default diseccion;
