import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';

const LLVM = {
  recurso: '06-2026-llvm-target-independent-code-generator',
  lugar: '«Representing X86 addressing modes in MachineInstrs»',
};

/** Un trozo de la línea: de la primera columna a la que va justo detrás de la última. */
const de = (columna: number, columnaFinal: number): Tramo => ({
  linea: 1,
  columna,
  lineaFinal: 1,
  columnaFinal,
});

const diseccion: Diseccion = {
  id: 'dis-lea-sin-registros',
  titulo: 'Una instrucción elegida que aún no tiene registros',
  pregunta: '¿Qué está decidido ya en esta línea y qué falta por decidir?',
  gramatica: 'txt',
  texto: '%2:gr64 = LEA64r %1:gr64, 8, %0:gr64_nosp, 16, $noreg\n',
  seLee:
    'El valor %2 se calcula con la instrucción lea de 64 bits, y es %1 más ocho veces %0 más 16. Los tres pueden ir en cualquier registro de 64 bits, salvo %0, que no puede ir en rsp.',
  tramos: {
    destino: [de(1, 8)],
    'destino/nombre': [de(1, 3)],
    'destino/clase': [de(4, 8)],
    codigo: [de(11, 17)],
    direccion: [de(18, 54)],
    'direccion/base': [de(18, 25)],
    'direccion/escala': [de(27, 28)],
    'direccion/indice': [de(30, 42)],
    'direccion/desplazamiento': [de(44, 46)],
    'direccion/segmento': [de(48, 54)],
  },
  piezas: [
    {
      id: 'destino',
      padre: null,
      nombre: 'Lo que calcula',
      categoria: 'implementacion',
      queEs: 'El nombre del resultado y en qué registros puede estar.',
      porQue: 'Las líneas de abajo lo piden por este nombre.',
      sinElla: 'La cuenta se haría y nadie podría usarla.',
      termino: 'registro-virtual',
    },
    {
      id: 'destino/nombre',
      padre: 'destino',
      nombre: '`%2`',
      ingles: 'virtual register',
      categoria: 'implementacion',
      queEs: 'Un registro virtual. Ningún procesador tiene uno que se llame así.',
      porQue: 'Todavía no se sabe qué registros van a estar libres.',
      detalle: ['En el ensamblador del final ha acabado en `rax`, que es donde se devuelve el resultado.'],
    },
    {
      id: 'destino/clase',
      padre: 'destino',
      nombre: '`gr64`',
      ingles: 'register class',
      categoria: 'implementacion',
      queEs: 'La lista de registros entre los que se puede elegir. Aquí, los enteros de 64 bits.',
      porQue: 'Esta instrucción no puede escribir en un registro de coma flotante ni en uno de 32 bits.',
      sinElla: 'El reparto podría poner el valor donde la instrucción no llega.',
    },
    {
      id: 'codigo',
      padre: null,
      nombre: '`LEA64r`',
      ingles: 'opcode',
      categoria: 'implementacion',
      queEs: 'La instrucción de x86-64 que se ha elegido, con el nombre que le da LLVM.',
      porQue: 'Hace en un paso el desplazamiento de tres bits y las dos sumas que había en la IR.',
      sinElla: 'No se sabría qué hacer con los operandos.',
      termino: 'seleccion-de-instrucciones',
      detalle: ['En el ensamblador se escribe `leaq`. El 64 dice cuántos bits tiene, igual que la `q`.'],
    },
    {
      id: 'direccion',
      padre: null,
      nombre: 'Los cinco operandos de una dirección',
      ingles: 'memory operand',
      categoria: 'implementacion',
      queEs:
        'Una cuenta con la forma de las direcciones de x86-64, base más índice por escala más un número.',
      porQue: '`lea` usa el circuito de calcular direcciones para hacer sumas.',
      sinElla: 'La instrucción no tendría nada que sumar.',
      termino: 'modo-de-direccionamiento',
      cita: LLVM,
    },
    {
      id: 'direccion/base',
      padre: 'direccion',
      nombre: '`%1`, la base',
      ingles: 'base register',
      categoria: 'implementacion',
      queEs: 'Lo que se suma tal cual. Es la `b` de `a * 8 + b + 16`.',
      porQue: 'La línea de antes lo ha copiado desde `rsi`, donde llega el segundo argumento.',
    },
    {
      id: 'direccion/escala',
      padre: 'direccion',
      nombre: '`8`, la escala',
      ingles: 'scale',
      categoria: 'implementacion',
      queEs: 'Por cuánto se multiplica el índice. Solo puede ser 1, 2, 4 u 8.',
      porQue: 'Se guarda en dos bits de la instrucción.',
      cita: { recurso: 'intel-2026-sdm-vol1', lugar: '§3.7.5' },
    },
    {
      id: 'direccion/indice',
      padre: 'direccion',
      nombre: '`%0`, el índice',
      ingles: 'index register',
      categoria: 'implementacion',
      queEs: 'Lo que se multiplica por la escala. Es la `a`.',
      porQue: 'Es el único de los dos registros que admite una multiplicación.',
      detalle: [
        'Su clase es `gr64_nosp`, los de 64 bits menos `rsp`. El puntero de pila no se puede usar de índice, y el reparto tiene que saberlo.',
      ],
      cita: { recurso: 'intel-2026-sdm-vol1', lugar: '§3.7.5' },
    },
    {
      id: 'direccion/desplazamiento',
      padre: 'direccion',
      nombre: '`16`, el desplazamiento',
      ingles: 'displacement',
      categoria: 'implementacion',
      queEs: 'Un número que va escrito dentro de la instrucción.',
      porQue: 'Se conoce al compilar y no hace falta gastar un registro en él.',
    },
    {
      id: 'direccion/segmento',
      padre: 'direccion',
      nombre: '`$noreg`',
      categoria: 'implementacion',
      queEs: 'Ningún registro. Es el sitio del segmento, y está vacío.',
      porQue: 'LLVM escribe siempre los cinco operandos en el mismo orden, se usen o no.',
      detalle: [
        'La guía de LLVM dice que las `lea` llevan solo cuatro, sin el segmento. En LLVM 21 llevan los cinco.',
      ],
      cita: LLVM,
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'direccion',
      hacia: 'destino',
      explicacion: 'Lo que da la cuenta es lo que se guarda. No se lee la memoria.',
    },
    {
      tipo: 'controla',
      desde: 'codigo',
      hacia: 'direccion',
      explicacion: 'Dice qué se hace con los cinco operandos. Una `mov` leería de esa dirección.',
    },
    {
      tipo: 'alimenta',
      desde: 'direccion/escala',
      hacia: 'direccion/indice',
      explicacion: 'Multiplica solo al índice.',
    },
    {
      tipo: 'necesita',
      desde: 'destino/nombre',
      hacia: 'destino/clase',
      explicacion: 'De esa lista saldrá su registro.',
    },
    {
      tipo: 'controla',
      desde: 'direccion',
      hacia: 'direccion/segmento',
      explicacion: 'El sitio está aunque no se use.',
    },
    {
      tipo: 'precede',
      desde: 'direccion/base',
      hacia: 'direccion/desplazamiento',
      explicacion: 'Es el orden en que LLVM los escribe, distinto del de `16(%rsi,%rdi,8)`.',
    },
  ],
  recorridos: [
    {
      id: 'lo-decidido',
      titulo: 'Lo que ya está decidido',
      pasos: [
        { pieza: 'codigo', texto: 'La instrucción, `lea` de 64 bits.' },
        { pieza: 'direccion/escala', texto: 'El 8, que venía de un desplazamiento de tres bits.' },
        { pieza: 'direccion/desplazamiento', texto: 'El 16, escrito dentro.' },
        { pieza: 'direccion/segmento', texto: 'Y que no hay segmento.' },
      ],
    },
    {
      id: 'lo-que-falta',
      titulo: 'Lo que falta',
      pasos: [
        { pieza: 'destino/nombre', texto: 'Dónde queda el resultado.' },
        { pieza: 'destino/clase', texto: 'Tiene que ser uno de estos.' },
        { pieza: 'direccion/base', texto: 'De qué registro sale `b`.' },
        { pieza: 'direccion/indice', texto: 'De cuál sale `a`, que no puede ser `rsp`.' },
      ],
    },
  ],
  fuentes: [LLVM, { recurso: 'intel-2026-sdm-vol1', lugar: '§3.7.5' }],
};

export default diseccion;
