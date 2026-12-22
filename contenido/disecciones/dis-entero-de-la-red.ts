import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';

/** Un trozo de la única línea: de la primera columna a la que va justo detrás de la última. */
const de = (columna: number, columnaFinal: number): Tramo => ({
  linea: 1,
  columna,
  lineaFinal: 1,
  columnaFinal,
});

const diseccion: Diseccion = {
  id: 'dis-entero-de-la-red',
  titulo: 'Montar un entero con los bytes que llegan de la red',
  pregunta: '¿Por qué funciona igual en una máquina little-endian y en una big-endian?',
  gramatica: 'cpp',
  texto: 'return (uint32_t)b[0] << 24 | (uint32_t)b[1] << 16 | (uint32_t)b[2] << 8 | b[3];\n',
  seLee:
    'Devuelve el primer byte corrido veinticuatro lugares, junto con el segundo corrido dieciséis, el tercero corrido ocho y el cuarto donde está.',
  tramos: {
    orden: [de(1, 81)],
    'orden/primero': [de(8, 28)],
    'orden/primero/conversion': [de(8, 18)],
    'orden/primero/byte': [de(18, 22)],
    'orden/primero/correr': [de(23, 28)],
    'orden/juntar': [de(29, 30), de(52, 53), de(74, 75)],
    'orden/segundo': [de(31, 51)],
    'orden/tercero': [de(54, 73)],
    'orden/ultimo': [de(76, 80)],
  },
  piezas: [
    {
      id: 'orden',
      padre: null,
      nombre: 'La línea entera',
      categoria: 'norma',
      queEs: 'Reparte cuatro bytes en los 32 bits de un entero y lo devuelve.',
      porQue:
        'El formato dice que el primer byte es el que más pesa. La línea dice lo mismo, y no pregunta en qué orden guarda los suyos esta máquina.',
      termino: 'orden-de-red',
    },
    {
      id: 'orden/primero',
      padre: 'orden',
      nombre: 'El primer byte, en su sitio',
      categoria: 'norma',
      queEs: 'El byte que llegó antes, colocado en los bits 24 a 31.',
      porQue: 'En orden de red el que llega antes es el que más pesa.',
      cifras: [{ nombre: 'peso', valor: '256³', categoria: 'norma' }],
      cita: { recurso: C23, lugar: '§6.5.8, párr. 4' },
    },
    {
      id: 'orden/primero/conversion',
      padre: 'orden/primero',
      nombre: '`(uint32_t)`',
      categoria: 'norma',
      queEs: 'Convierte el byte en un entero sin signo de 32 bits antes de correrlo.',
      porQue: 'Así el desplazamiento se hace sin signo, donde cualquier resultado de 32 bits vale.',
      sinElla:
        'C promociona `b[0]` a `int`. Si el byte vale `80` o más en hexadecimal, correrlo 24 lugares no cabe en un `int` y el comportamiento es indefinido. El programa suele acertar de todos modos, y por eso el error dura años.',
      detalle: ['En el último byte no hace falta, porque no se corre.'],
      termino: 'entero-sin-signo',
      cita: { recurso: C23, lugar: '§6.3.1.1, párr. 2, y §6.5.8, párr. 4' },
    },
    {
      id: 'orden/primero/byte',
      padre: 'orden/primero',
      nombre: '`b[0]`',
      categoria: 'norma',
      queEs: 'El byte de la dirección más baja, el primero que llegó.',
      porQue: '`b` es un array de `unsigned char`. Leerlo así da el byte tal cual, sin interpretarlo.',
      termino: 'byte',
    },
    {
      id: 'orden/primero/correr',
      padre: 'orden/primero',
      nombre: '`<< 24`',
      categoria: 'norma',
      queEs: 'Corre el byte 24 lugares a la izquierda y deja ceros detrás.',
      porQue: 'Correr 24 lugares es multiplicar por 256³, lo que pesa el primero de cuatro bytes.',
      termino: 'desplazamiento-de-bits',
      cita: { recurso: C23, lugar: '§6.5.8, párr. 4' },
    },
    {
      id: 'orden/juntar',
      padre: 'orden',
      nombre: 'Los tres `|`',
      categoria: 'norma',
      queEs: 'Juntan los cuatro trozos en un solo entero, columna a columna.',
      porQue:
        'Cada trozo tiene ceros donde los otros tienen sus bits, así que ninguno estorba. Una suma daría lo mismo.',
      detalle: ['`<<` se calcula antes que `|`, y por eso no hacen falta más paréntesis.'],
      cita: { recurso: C23, lugar: '§6.5.13' },
    },
    {
      id: 'orden/segundo',
      padre: 'orden',
      nombre: 'El segundo byte',
      categoria: 'norma',
      queEs: 'Igual que el primero, en los bits 16 a 23.',
      porQue: 'Pesa 256 veces menos que el anterior.',
      cifras: [{ nombre: 'peso', valor: '256²', categoria: 'norma' }],
    },
    {
      id: 'orden/tercero',
      padre: 'orden',
      nombre: 'El tercer byte',
      categoria: 'norma',
      queEs: 'En los bits 8 a 15.',
      porQue: 'Pesa 256 unidades.',
      cifras: [{ nombre: 'peso', valor: '256', categoria: 'norma' }],
    },
    {
      id: 'orden/ultimo',
      padre: 'orden',
      nombre: 'El último byte',
      categoria: 'norma',
      queEs: 'Se queda en los ocho bits bajos.',
      porQue: 'Es el que cuenta unidades, y no hay que moverlo.',
      cifras: [{ nombre: 'peso', valor: '1', categoria: 'norma' }],
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'orden/primero/correr',
      hacia: 'orden/primero/conversion',
      explicacion: 'Sin ella se corre un `int`, que lleva signo y puede quedarse sin sitio.',
    },
    {
      tipo: 'transforma',
      desde: 'orden/primero/byte',
      hacia: 'orden/primero/conversion',
      explicacion: 'Ocho bits pasan a ser 32, con ceros delante.',
    },
    {
      tipo: 'alimenta',
      desde: 'orden/primero',
      hacia: 'orden/juntar',
      explicacion: 'Aporta los bits 24 a 31.',
    },
    {
      tipo: 'alimenta',
      desde: 'orden/segundo',
      hacia: 'orden/juntar',
      explicacion: 'Aporta los bits 16 a 23.',
    },
    {
      tipo: 'alimenta',
      desde: 'orden/tercero',
      hacia: 'orden/juntar',
      explicacion: 'Aporta los bits 8 a 15.',
    },
    {
      tipo: 'alimenta',
      desde: 'orden/ultimo',
      hacia: 'orden/juntar',
      explicacion: 'Aporta los bits 0 a 7.',
    },
  ],
  recorridos: [
    {
      id: 'los-bytes-de-640',
      titulo: 'Leer `00 00 02 80`',
      pasos: [
        {
          pieza: 'orden/primero',
          texto: 'El primero es `00`. Corrido 24 lugares sigue siendo 0.',
        },
        { pieza: 'orden/segundo', texto: 'El segundo también es `00` y no aporta nada.' },
        {
          pieza: 'orden/tercero',
          texto: 'El tercero es `02`. Corrido ocho lugares es `0x0200`, o sea, 512.',
        },
        { pieza: 'orden/ultimo', texto: 'El último es `80`, que son 128, y se queda donde está.' },
        { pieza: 'orden/juntar', texto: '512 y 128 no comparten ningún bit. Juntos son 640.' },
      ],
    },
  ],
  fuentes: [
    { recurso: C23, lugar: '§6.3.1.1, §6.5.8 y §6.5.13' },
    { recurso: 'carter-2019-pc-assembly-language', lugar: '§3.5.1' },
  ],
};

export default diseccion;
