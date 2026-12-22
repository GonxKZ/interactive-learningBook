import type { Lamina } from '#dominio/anatomia/lamina.ts';

const c23 = (lugar: string) => ({ recurso: '04-especificacion-2024-wg14-c23-n3220', lugar });
const intel = (lugar: string) => ({ recurso: 'intel-2026-sdm-vol1', lugar });

const lamina: Lamina = {
  id: 'lam-rueda-del-complemento-a-dos',
  titulo: 'La rueda de los enteros',
  pregunta: '¿Por qué 7 + 1 da −8 con signo y 8 sin él, si el procesador hace la misma suma?',
  omite: [
    'Tiene cuatro bits para que quepan todas las marcas. Con ocho serían 256 y con 32, más de cuatro mil millones, y las cuentas se harían igual.',
    'La rueda es una manera de verlo. Dentro del procesador hay un sumador, con sus columnas y su acarreo, y nada da vueltas.',
    'Enseña lo que hace la máquina. Lo que C promete cuando un `int` se desborda es otra cosa, y está en el texto.',
  ],
  fuentes: [c23('§6.2.5, párr. 11, y §6.2.6.2, párr. 2'), intel('§3.4.3.1')],
  piezas: [
    {
      id: 'patron',
      padre: null,
      nombre: 'Patrón',
      ingles: 'bit pattern',
      categoria: 'norma',
      queEs: 'Cuatro bits. Es lo único que hay guardado, y cada marca de la rueda tiene el suyo.',
      porQue:
        'Un registro o una casilla de memoria guardan bits. Que sean un número lo decide quien los lee.',
      sinElla: 'No queda nada que leer.',
      familia: { cuantas: 16, seDistinguenPor: 'sus cuatro bits, de 0000 a 1111' },
      detalle: [
        'Van en círculo porque detrás de `1111` no hay más. Al sumarle 1, el resultado necesitaría cinco bits, y los cuatro que quedan son `0000`.',
      ],
      termino: 'bit',
    },
    {
      id: 'bit-del-signo',
      padre: 'patron',
      nombre: 'El de la izquierda',
      ingles: 'sign bit',
      categoria: 'norma',
      queEs: 'El bit que más pesa. Sin signo cuenta 8 y con signo, −8.',
      porQue: 'Hace falta que alguno reste, y si es el mayor, él solo decide si el número es negativo.',
      detalle: [
        'De los dieciséis patrones lo tienen a 1 ocho, los de la mitad izquierda de la rueda. Con signo son los ocho negativos.',
      ],
      cifras: [
        { nombre: 'Peso sin signo', valor: '8', categoria: 'norma' },
        { nombre: 'Peso con signo', valor: '−8', categoria: 'norma', cita: c23('§6.2.6.2, párr. 2') },
      ],
      cita: c23('§6.2.6.2, párr. 2'),
    },
    {
      id: 'los-otros-bits',
      padre: 'patron',
      nombre: 'Los otros tres',
      ingles: 'value bits',
      categoria: 'norma',
      queEs: 'Pesan 4, 2 y 1 en las dos lecturas.',
      porQue:
        'Como suman lo mismo con signo y sin él, el procesador puede usar un solo sumador para las dos.',
      cita: c23('§6.2.6.2, párr. 2'),
    },
    {
      id: 'sin-signo',
      padre: null,
      nombre: 'Leídos sin signo',
      ingles: 'unsigned',
      categoria: 'norma',
      queEs: 'El aro de fuera. Da a cada patrón un número del 0 al 15.',
      porQue:
        'Para contar bytes, posiciones o personas no hacen falta los negativos, y así se llega el doble de lejos.',
      sinElla: 'La mitad de la rueda se gastaría en números que ese programa no usa nunca.',
      cifras: [
        { nombre: 'Con 4 bits', valor: 'de 0 a 15', categoria: 'norma' },
        { nombre: 'Con 8', valor: 'de 0 a 255', categoria: 'norma' },
        { nombre: 'Con 32', valor: 'de 0 a 4 294 967 295', categoria: 'norma' },
      ],
      termino: 'entero-sin-signo',
      cita: c23('§6.2.5, párr. 11'),
    },
    {
      id: 'con-signo',
      padre: null,
      nombre: 'Leídos con signo',
      ingles: "two's complement",
      categoria: 'norma',
      queEs: 'El aro de dentro. A los ocho patrones que empiezan por 1 les da el mismo número menos 16.',
      porQue:
        'Restar 3 es retroceder tres marcas, y en una rueda de dieciséis se llega al mismo sitio avanzando trece. Si −3 usa el patrón del 13, basta con sumar.',
      sinElla: 'El procesador necesitaría un circuito para sumar positivos y otro para los que llevan signo.',
      cifras: [
        { nombre: 'Con 4 bits', valor: 'de −8 a 7', categoria: 'norma' },
        { nombre: 'Con 8', valor: 'de −128 a 127', categoria: 'norma' },
        { nombre: 'Con 32', valor: 'de −2 147 483 648 a 2 147 483 647', categoria: 'norma' },
      ],
      termino: 'complemento-a-dos',
      cita: c23('§6.2.6.2, párr. 2'),
    },
    {
      id: 'aguja',
      padre: null,
      nombre: 'La aguja',
      categoria: 'ilustracion',
      queEs: 'Señala el patrón que hay guardado ahora. Sumar n es avanzarla n marcas.',
      porQue: 'Sumar es contar hacia delante, y en la rueda se puede hacer con el dedo.',
      sinElla: 'La rueda sería una tabla con dieciséis filas.',
      detalle: ['Para restar 3 se avanza 13. La aguja no sabe retroceder, y tampoco le hace falta.'],
    },
    {
      id: 'costura-sin-signo',
      padre: null,
      nombre: 'Costura del 15',
      ingles: 'unsigned wraparound',
      categoria: 'norma',
      queEs: 'El sitio donde el aro de fuera salta del 15 al 0.',
      porQue: 'Los números siguen y las marcas se acaban. El corte tiene que caer en algún punto.',
      detalle: [
        'Con enteros sin signo, C dice qué pasa al cruzarla. Se queda el resto de dividir entre 16, y es igual en todas las máquinas.',
        'En el aro de dentro, por aquí se pasa del −1 al 0, y ahí no hay ningún salto.',
      ],
      cita: c23('§6.2.5, párr. 11'),
    },
    {
      id: 'costura-con-signo',
      padre: null,
      nombre: 'Costura del 7',
      ingles: 'signed overflow',
      categoria: 'norma',
      queEs: 'El sitio donde el aro de dentro salta del 7 al −8.',
      porQue: 'Con signo, el 0 tiene que quedar en medio. El corte se va al lado contrario de la rueda.',
      detalle: [
        'En el aro de fuera se pasa del 7 al 8 sin ningún salto. El procesador hace una sola suma, y a cada lectura le sale bien o mal.',
      ],
      cita: c23('§6.2.6.2, párr. 2'),
    },
    {
      id: 'bandera-de-acarreo',
      padre: null,
      nombre: 'Bandera de acarreo',
      ingles: 'carry flag, CF',
      categoria: 'implementacion',
      queEs: 'Se levanta cuando la suma cruza la costura del 15. Es el 1 que sale de la última columna.',
      porQue:
        'El resultado ya no cabe, y alguien puede necesitar saberlo. Con ella se suman números más anchos que el registro.',
      detalle: ['En la suma que acaba de cruzar, el resultado sin signo es 16 menos de lo que tocaba.'],
      termino: 'acarreo',
      cita: intel('§3.4.3.1'),
    },
    {
      id: 'bandera-de-desbordamiento',
      padre: null,
      nombre: 'Bandera de desbordamiento',
      ingles: 'overflow flag, OF',
      categoria: 'implementacion',
      queEs: 'Se levanta cuando la suma, leída con signo, no cabe entre −8 y 7.',
      porQue:
        'El procesador no sabe si tú lees con signo o sin él. Levanta las banderas de las dos lecturas y mira la que te toque.',
      detalle: [
        'Dos positivos que dan un negativo, o dos negativos que dan un positivo. En cualquier otro caso no se levanta.',
      ],
      termino: 'desbordamiento-aritmetico',
      cita: intel('§3.4.3.1'),
    },
    {
      id: 'pliegue',
      padre: null,
      nombre: 'El pliegue',
      categoria: 'ilustracion',
      queEs: 'La línea que une el 0 con el −8. Doblada por ahí, cada número cae encima de su opuesto.',
      porQue: 'Cambiar de signo es dar la vuelta a la distancia hasta el 0, y eso es lo que hace un espejo.',
      detalle: [
        'El 3 cae sobre el −3 y el 7, sobre el −7. En la línea se quedan dos, que son su propio opuesto. Uno es el 0. El otro es el −8, porque el 8 no está en la rueda.',
      ],
    },
    {
      id: 'menos-ocho',
      padre: null,
      nombre: 'El −8',
      ingles: 'most negative number',
      categoria: 'norma',
      queEs: 'El patrón `1000`. Es el único negativo sin un positivo que le corresponda.',
      porQue:
        'El 0 ocupa uno de los ocho patrones que empiezan por 0, así que a los positivos les quedan siete.',
      detalle: [
        'Al cambiarle el signo sale él mismo. Invierte los bits de `1000`, que da `0111`, suma uno y vuelves a `1000`.',
        'En 32 bits es −2 147 483 648, y es el número que hace fallar a `abs` y a la división entre −1.',
      ],
      cita: c23('§6.2.6.2, párr. 2'),
    },
  ],
  relaciones: [
    {
      tipo: 'traduce',
      desde: 'sin-signo',
      hacia: 'patron',
      explicacion: 'Suma los pesos 8, 4, 2 y 1 de los bits que están a 1.',
    },
    {
      tipo: 'traduce',
      desde: 'con-signo',
      hacia: 'patron',
      explicacion: 'Hace la misma suma, pero el primer peso es −8.',
    },
    {
      tipo: 'controla',
      desde: 'bit-del-signo',
      hacia: 'con-signo',
      explicacion: 'A 1, el número sale 16 más pequeño que en el aro de fuera.',
    },
    {
      tipo: 'alimenta',
      desde: 'los-otros-bits',
      hacia: 'sin-signo',
      explicacion: 'Aportan 4, 2 y 1.',
    },
    {
      tipo: 'alimenta',
      desde: 'los-otros-bits',
      hacia: 'con-signo',
      explicacion: 'Aportan 4, 2 y 1, igual que en el otro aro.',
    },
    {
      tipo: 'controla',
      desde: 'bit-del-signo',
      hacia: 'sin-signo',
      explicacion: 'A 1, suma 8.',
    },
    {
      tipo: 'apunta',
      desde: 'aguja',
      hacia: 'patron',
      explicacion: 'Está sobre el resultado de la última suma.',
    },
    {
      tipo: 'controla',
      desde: 'costura-sin-signo',
      hacia: 'bandera-de-acarreo',
      explicacion: 'Si la aguja pasa por aquí al sumar, la bandera se levanta.',
    },
    {
      tipo: 'controla',
      desde: 'costura-con-signo',
      hacia: 'bandera-de-desbordamiento',
      explicacion:
        'Se levanta al cruzarla sumando un positivo. También al sumar un negativo y pasarse del −8 por el otro lado.',
    },
    {
      tipo: 'equivale',
      desde: 'menos-ocho',
      hacia: 'pliegue',
      explicacion: 'Está sobre la línea, así que al doblar la rueda no se mueve.',
    },
  ],
  recorridos: [
    {
      id: 'quince-mas-uno',
      titulo: 'Quince más uno',
      pasos: [
        { pieza: 'aguja', texto: 'Está en `1111`. En el aro de fuera es el 15, el mayor de todos.' },
        { pieza: 'costura-sin-signo', texto: 'Suma 1. La aguja avanza una marca y pasa por la costura.' },
        {
          pieza: 'patron',
          texto: 'Cae en `0000`. El resultado de verdad, `10000`, tiene cinco bits, y aquí caben cuatro.',
        },
        { pieza: 'bandera-de-acarreo', texto: 'El 1 que no cabe levanta la bandera de acarreo.' },
        { pieza: 'sin-signo', texto: 'Sin signo se lee 15 + 1 = 0. Son 16 menos de lo que tocaba.' },
        {
          pieza: 'con-signo',
          texto: 'En el aro de dentro la misma suma es −1 + 1 = 0, y no hay nada que corregir.',
        },
        { pieza: 'bandera-de-desbordamiento', texto: 'Por eso esta otra bandera sigue bajada.' },
      ],
    },
    {
      id: 'siete-mas-uno',
      titulo: 'Siete más uno',
      pasos: [
        { pieza: 'aguja', texto: 'Está en `0111`. En los dos aros es el 7.' },
        {
          pieza: 'costura-con-signo',
          texto: 'Suma 1. La aguja avanza una marca y pasa por la otra costura.',
        },
        { pieza: 'bit-del-signo', texto: 'Cae en `1000`. El bit de la izquierda se ha puesto a 1.' },
        { pieza: 'sin-signo', texto: 'Sin signo es un 8. La cuenta está bien.' },
        { pieza: 'con-signo', texto: 'Con signo es un −8, y eran dos números positivos.' },
        { pieza: 'bandera-de-desbordamiento', texto: 'Se levanta la bandera de desbordamiento.' },
        {
          pieza: 'bandera-de-acarreo',
          texto: 'La de acarreo no se mueve, porque de la última columna no ha salido ningún 1.',
        },
      ],
    },
    {
      id: 'restar-es-avanzar',
      titulo: 'Restar avanzando',
      pasos: [
        { pieza: 'aguja', texto: 'Empieza en el 5, `0101`. Hay que restarle 3.' },
        { pieza: 'con-signo', texto: 'Restar 3 es sumar −3, y el −3 es el patrón `1101`.' },
        {
          pieza: 'sin-signo',
          texto: 'Ese mismo patrón, en el aro de fuera, es el 13. La aguja avanza trece marcas.',
        },
        { pieza: 'costura-sin-signo', texto: 'Da casi la vuelta entera y cruza la costura del 15.' },
        {
          pieza: 'bandera-de-desbordamiento',
          texto:
            'También ha pasado por la del 7, y esta bandera no se levanta. Lo que se suma es un negativo, y el resultado cabe.',
        },
        { pieza: 'patron', texto: 'Se para en `0010`, que es 2. El acarreo se tira y la resta está hecha.' },
      ],
    },
    {
      id: 'cambiar-de-signo',
      titulo: 'Doblar la rueda',
      pasos: [
        { pieza: 'pliegue', texto: 'La línea va del 0 al −8. Dobla la rueda por ahí.' },
        { pieza: 'con-signo', texto: 'El −1 cae debajo del 1, el −2 debajo del 2, y así hasta el 7.' },
        {
          pieza: 'sin-signo',
          texto:
            'Mira ahora los de fuera. Debajo del 1 está el 15 y debajo del 2, el 14. Las siete parejas suman 16, y por eso −3 usa el patrón del 13.',
        },
        { pieza: 'menos-ocho', texto: 'El −8 está en el mismo doblez y no se mueve.' },
        {
          pieza: 'costura-con-signo',
          texto: 'Su opuesto sería el 8. Al pasar del 7 está la costura, y detrás vuelve a estar el −8.',
        },
      ],
    },
  ],
};

export default lamina;
