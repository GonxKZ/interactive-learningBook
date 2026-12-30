import type { Lamina } from '#dominio/anatomia/lamina.ts';

const intel = (lugar: string) => ({ recurso: 'intel-2025-sdm-vol2a', lugar });
const riscv = (lugar: string) => ({ recurso: 'riscv-2026-isa-spec', lugar });

const lamina: Lamina = {
  id: 'lam-anatomia-de-una-instruccion',
  titulo: 'Una instrucción, bit a bit',
  pregunta: '¿Qué dice cada bit de una instrucción, y qué pasa si se cambia?',
  omite: [
    'Las tres salen del mismo `s += v[i]` y no hacen lo mismo. La de x86-64 lee de la memoria y suma. Las otras dos solo leen, y la suma va en otra instrucción.',
    'La lista empieza en la dirección 1000 para que las cuentas se puedan hacer a mano. En un programa de verdad, el número sería mucho mayor.',
    'La suma y la resta cambian también las banderas, que aquí no están dibujadas.',
    'Los campos de AArch64 se han comprobado con un desensamblador, el de LLVM 21, y no con el manual de Arm.',
    'En la memoria, los bytes de AArch64 y de RISC-V van al revés de como se escriben aquí. El primero es el de la derecha.',
  ],
  fuentes: [
    intel('§2.1, figura 2-1, y tablas 2-2, 2-3 y 2-4'),
    { recurso: 'intel-2026-sdm-vol1', lugar: '§3.1.1, §3.4.1 y §4.1.1' },
    riscv('§1.5, §7.1.1 y §7.1.2.2'),
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.12' },
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.2.3' },
  ],
  piezas: [
    {
      id: 'x86',
      padre: null,
      nombre: 'x86-64',
      categoria: 'norma',
      queEs: 'Los cuatro bytes `48 03 04 cf`, que se leen `addq (%rdi,%rcx,8), %rax`.',
      porQue:
        'Suma a `rax` los ocho bytes que hay en una dirección, y calcula esa dirección con dos registros y una escala.',
      detalle: [
        'Los bytes van en el orden en el que están en la memoria. El procesador los lee de izquierda a derecha, y hasta el tercero no sabe que hay un cuarto.',
        'Lo que es de cobre nombra un registro. Lo de oro es un número y lo de aluminio dice cómo hay que leer lo demás. El resto elige la operación.',
      ],
      cifras: [{ nombre: 'Mide', valor: '4 bytes', categoria: 'norma', matiz: 'esta. Las hay de 1 a 15' }],
      cita: intel('§2.1, figura 2-1'),
    },
    {
      id: 'rex',
      padre: 'x86',
      nombre: 'Prefijo REX',
      ingles: 'REX prefix',
      categoria: 'norma',
      queEs: 'Un byte que va delante y amplía lo que dicen los siguientes.',
      porQue:
        'Los x86 de 32 bits tenían ocho registros, y en sus bytes no quedaba sitio para nombrar dieciséis ni para pedir cuentas de 64 bits.',
      sinElla: 'La suma sería de 32 bits, y no se podría nombrar ningún registro de `r8` a `r15`.',
      ocupa: { regla: 'bytes de la instrucción', desde: 1, hasta: 1 },
      cita: intel('§2.2.1.2, tabla 2-4'),
    },
    {
      id: 'marca',
      padre: 'rex',
      nombre: 'Marca de REX',
      categoria: 'norma',
      queEs: 'Los bits `0100`, con los que empieza cualquier REX.',
      porQue: 'El procesador tiene que distinguir un prefijo de un código de operación.',
      sinElla: 'El byte se leería como otra instrucción.',
      detalle: [
        'En los procesadores de 32 bits, los bytes de `40` a `4f` sumaban o restaban 1 a un registro. En el modo de 64 bits se quitaron para dejarle el sitio a REX.',
      ],
      ocupa: { regla: 'bits del byte', desde: 4, hasta: 7 },
      cita: intel('§2.2.1.2'),
    },
    {
      id: 'w',
      padre: 'rex',
      nombre: 'W',
      categoria: 'norma',
      queEs: 'Un 1 pide operandos de 64 bits.',
      porQue:
        'En el modo de 64 bits, casi todas las cuentas siguen siendo de 32 mientras no se diga otra cosa.',
      sinElla: 'Con un 0, `addq` pasa a ser `addl` y suma cuatro bytes en vez de ocho.',
      ocupa: { regla: 'bits del byte', desde: 3, hasta: 3 },
      cita: intel('tabla 2-4'),
    },
    {
      id: 'r',
      padre: 'rex',
      nombre: 'R',
      categoria: 'norma',
      queEs: 'El cuarto bit del registro que nombra el campo del medio de ModR/M.',
      porQue: 'Ese campo solo tiene tres bits, y con tres bits se cuentan ocho registros.',
      sinElla: 'El registro de destino solo podría ser uno de los ocho primeros.',
      ocupa: { regla: 'bits del byte', desde: 2, hasta: 2 },
      cita: intel('tabla 2-4'),
    },
    {
      id: 'x',
      padre: 'rex',
      nombre: 'X',
      categoria: 'norma',
      queEs: 'El cuarto bit del registro que hace de índice.',
      porQue: 'El índice de SIB también tiene tres bits.',
      sinElla: 'El índice solo podría ser uno de los ocho primeros registros.',
      ocupa: { regla: 'bits del byte', desde: 1, hasta: 1 },
      cita: intel('tabla 2-4'),
    },
    {
      id: 'b',
      padre: 'rex',
      nombre: 'B',
      categoria: 'norma',
      queEs: 'El cuarto bit del registro que hace de base.',
      porQue: 'La base tiene tres bits, como los otros dos.',
      sinElla: 'La base solo podría ser uno de los ocho primeros registros.',
      detalle: ['Cuando no hay SIB, amplía el último campo de ModR/M, que es el que nombra el registro.'],
      ocupa: { regla: 'bits del byte', desde: 0, hasta: 0 },
      cita: intel('tabla 2-4'),
    },
    {
      id: 'codigo',
      padre: 'x86',
      nombre: 'Código de operación',
      ingles: 'opcode',
      categoria: 'norma',
      termino: 'codigo-de-operacion',
      queEs:
        'El byte `03`, que es una suma. El destino es un registro y el otro sumando puede estar en la memoria.',
      porQue: 'De lo que valga depende cuántos bytes hay detrás y qué quieren decir.',
      sinElla: 'El procesador no sabría qué hacer con los operandos.',
      ocupa: { regla: 'bytes de la instrucción', desde: 2, hasta: 2 },
      cita: intel('ADD, pág. 3-14'),
    },
    {
      id: 'modrm',
      padre: 'x86',
      nombre: 'ModR/M',
      categoria: 'norma',
      queEs: 'Un byte con los dos operandos: un registro y la forma de llegar al otro.',
      porQue: 'La misma suma tiene que servir para cualquier registro y para casi cualquier dirección.',
      sinElla: 'Haría falta un código de operación distinto para cada pareja de operandos.',
      ocupa: { regla: 'bytes de la instrucción', desde: 3, hasta: 3 },
      cita: intel('tabla 2-2'),
    },
    {
      id: 'mod',
      padre: 'modrm',
      nombre: 'Modo',
      ingles: 'mod',
      categoria: 'norma',
      queEs: 'Dos bits. `00` quiere decir que el dato está en la memoria y que no hay desplazamiento.',
      porQue:
        'Hay que saber si el otro operando es un registro, y si detrás viene un desplazamiento de 1 o de 4 bytes.',
      sinElla: 'No se sabría dónde acaba la instrucción.',
      ocupa: { regla: 'bits del byte', desde: 6, hasta: 7 },
      cita: intel('tabla 2-2'),
    },
    {
      id: 'reg',
      padre: 'modrm',
      nombre: 'Registro',
      ingles: 'reg',
      categoria: 'norma',
      queEs: 'Tres bits que nombran el registro de destino. `000` es `rax`.',
      porQue: 'La suma tiene que dejar el resultado en algún sitio.',
      sinElla: 'No se sabría a qué registro sumar.',
      ocupa: { regla: 'bits del byte', desde: 3, hasta: 5 },
      cita: intel('tabla 2-2'),
    },
    {
      id: 'rm',
      padre: 'modrm',
      nombre: 'Registro o memoria',
      ingles: 'r/m',
      categoria: 'norma',
      queEs:
        'Tres bits. `100` no nombra aquí a ningún registro, sino que avisa de que la dirección la explica el byte siguiente.',
      porQue:
        'Con tres bits no caben una base, un índice y una escala. Se gastó una de las ocho combinaciones para decir que siguen en otro byte.',
      sinElla: 'El procesador tomaría el cuarto byte por el principio de la instrucción siguiente.',
      detalle: [
        'El 4 es el número de `rsp`. Por eso las direcciones que parten de `rsp` llevan un SIB aunque no tengan índice.',
      ],
      ocupa: { regla: 'bits del byte', desde: 0, hasta: 2 },
      cita: intel('tabla 2-2'),
    },
    {
      id: 'sib',
      padre: 'x86',
      nombre: 'SIB',
      ingles: 'scale, index, base',
      categoria: 'norma',
      queEs: 'Un byte con la cuenta de la dirección: la base más el índice por la escala.',
      porQue: 'El elemento `i` de un array de números de 8 bytes está en el principio más `8 · i`.',
      sinElla: 'Para leer `v[i]` harían falta antes una multiplicación y una suma.',
      ocupa: { regla: 'bytes de la instrucción', desde: 4, hasta: 4 },
      cita: intel('tabla 2-3'),
    },
    {
      id: 'escala',
      padre: 'sib',
      nombre: 'Escala',
      ingles: 'scale',
      categoria: 'norma',
      queEs: 'Dos bits que dicen por cuánto se multiplica el índice. `11` es por 8.',
      porQue:
        'Los elementos de un array suelen medir 1, 2, 4 u 8 bytes, y con dos bits caben los cuatro casos.',
      sinElla: 'El programa tendría que contar en bytes y no en elementos.',
      ocupa: { regla: 'bits del byte', desde: 6, hasta: 7 },
      cita: intel('tabla 2-3'),
    },
    {
      id: 'indice',
      padre: 'sib',
      nombre: 'Índice',
      ingles: 'index',
      categoria: 'norma',
      queEs: 'Tres bits que nombran el registro con la `i`. `001` es `rcx`.',
      porQue: 'La `i` cambia en cada vuelta del bucle, así que tiene que estar en un registro.',
      sinElla: 'La instrucción leería siempre el mismo elemento.',
      ocupa: { regla: 'bits del byte', desde: 3, hasta: 5 },
      cita: intel('tabla 2-3'),
    },
    {
      id: 'base',
      padre: 'sib',
      nombre: 'Base',
      ingles: 'base',
      categoria: 'norma',
      queEs: 'Tres bits que nombran el registro con la dirección de `v`. `111` es `rdi`.',
      porQue: 'El array puede estar en cualquier sitio de la memoria.',
      sinElla: 'La cuenta de la dirección no tendría de dónde partir.',
      ocupa: { regla: 'bits del byte', desde: 0, hasta: 2 },
      cita: intel('tabla 2-3'),
    },
    {
      id: 'registros',
      padre: null,
      nombre: 'Registros',
      ingles: 'registers',
      categoria: 'norma',
      termino: 'registro',
      queEs: 'Los que nombra la instrucción, con el número que guarda cada uno.',
      porQue:
        'En los bits no hay ni direcciones ni sumandos. Hay números de registro, y lo que valga la cuenta depende de lo que haya en ellos.',
      sinElla: 'Una instrucción haría siempre la misma suma con los mismos dos números.',
    },
    {
      id: 'memoria',
      padre: null,
      nombre: 'Memoria',
      ingles: 'memory',
      categoria: 'norma',
      queEs: 'Treinta y dos bytes seguidos, que son los cuatro números de la lista `v`.',
      porQue: 'Una lista no cabe en los registros, que son dieciséis en x86-64.',
      sinElla: 'La instrucción no tendría de dónde traer el sumando.',
      detalle: ['Cada número ocupa ocho bytes, con el de menos peso delante.'],
    },
    {
      id: 'direccion',
      padre: 'memoria',
      nombre: 'Dirección',
      ingles: 'effective address',
      categoria: 'norma',
      queEs: 'El número del primer byte que se toca, con la suma de la que sale.',
      porQue:
        'La memoria no sabe de listas ni de elementos. Hay que pedirle los bytes por el número del primero.',
      sinElla: 'No se sabría qué bytes traer.',
    },
    {
      id: 'aarch64',
      padre: null,
      nombre: 'AArch64',
      categoria: 'observacion',
      queEs: 'La palabra `f8408409`, que se lee `ldr x9, [x0], #8`.',
      porQue: 'Trae a `x9` los ocho bytes que hay en la dirección `x0` y después suma 8 a `x0`.',
      detalle: [
        'Los colores dicen lo mismo que en x86-64. El cobre es un registro, el oro es un número y el aluminio es la forma de leer el resto.',
      ],
      cifras: [{ nombre: 'Mide', valor: '4 bytes', categoria: 'norma', matiz: 'como todas las de AArch64' }],
    },
    {
      id: 'a-tamano',
      padre: 'aarch64',
      nombre: 'Tamaño',
      ingles: 'size',
      categoria: 'observacion',
      queEs: 'Dos bits. `11` es un dato de 8 bytes.',
      porQue: 'La misma carga sirve para números de 1, 2, 4 y 8 bytes.',
      sinElla: 'Harían falta cuatro códigos de operación.',
      ocupa: { regla: 'bits de la palabra', desde: 30, hasta: 31 },
    },
    {
      id: 'a-codigo',
      padre: 'aarch64',
      nombre: 'Código de operación',
      ingles: 'opcode',
      categoria: 'observacion',
      termino: 'codigo-de-operacion',
      queEs:
        'Seis bits y otro más suelto, el 21. Dicen que es un acceso a la memoria con el desplazamiento escrito dentro.',
      porQue:
        'Los campos de una carga y los de una suma no son los mismos. Con esto se sabe cuáles toca leer.',
      sinElla: 'Los demás bits no querrían decir nada.',
    },
    {
      id: 'a-opc',
      padre: 'aarch64',
      nombre: 'Carga o escribe',
      ingles: 'opc',
      categoria: 'observacion',
      queEs: 'Dos bits. `01` es traer un dato de la memoria.',
      porQue: 'Cargar y escribir se diferencian solo en hacia dónde va el dato.',
      sinElla: 'No se sabría si hay que leer la memoria o cambiarla.',
      ocupa: { regla: 'bits de la palabra', desde: 22, hasta: 23 },
    },
    {
      id: 'a-inmediato',
      padre: 'aarch64',
      nombre: 'Inmediato',
      ingles: 'immediate',
      categoria: 'observacion',
      queEs: 'Nueve bits con un 8, los bytes que avanza el puntero.',
      porQue: 'El siguiente número del array está 8 bytes más allá.',
      sinElla: 'Haría falta otra instrucción para mover el puntero.',
      detalle: ['Llevan signo, de modo que el puntero también puede retroceder.'],
      ocupa: { regla: 'bits de la palabra', desde: 12, hasta: 20 },
    },
    {
      id: 'a-modo',
      padre: 'aarch64',
      nombre: 'Modo',
      categoria: 'observacion',
      queEs: 'Dos bits. `01` es cargar primero y mover el puntero después.',
      porQue: 'También se puede mover antes de cargar, o dejarlo quieto.',
      sinElla: 'No se sabría si leer en `x0` o en `x0` más 8.',
      ocupa: { regla: 'bits de la palabra', desde: 10, hasta: 11 },
    },
    {
      id: 'a-rn',
      padre: 'aarch64',
      nombre: 'Puntero',
      ingles: 'Rn',
      categoria: 'observacion',
      queEs: 'Cinco bits que nombran el registro con la dirección. `00000` es `x0`.',
      porQue: 'El puntero puede estar en cualquiera de los registros, y con cinco bits se nombran todos.',
      sinElla: 'No se sabría de dónde leer.',
      ocupa: { regla: 'bits de la palabra', desde: 5, hasta: 9 },
    },
    {
      id: 'a-rd',
      padre: 'aarch64',
      nombre: 'Destino',
      ingles: 'Rt',
      categoria: 'observacion',
      queEs: 'Cinco bits que nombran el registro que recibe el dato. `01001` es `x9`.',
      porQue: 'El número leído hay que dejarlo en algún sitio hasta sumarlo.',
      sinElla: 'El dato no tendría a dónde ir.',
      ocupa: { regla: 'bits de la palabra', desde: 0, hasta: 4 },
    },
    {
      id: 'riscv',
      padre: null,
      nombre: 'RISC-V',
      categoria: 'norma',
      queEs: 'La media palabra `6114`, que se lee `ld a3, 0(a0)`.',
      porQue: 'Trae a `a3` los ocho bytes que hay en la dirección `a0`, y lo dice en la mitad de sitio.',
      detalle: [
        'Es la versión corta de `00053683`, que hace lo mismo con cuatro bytes.',
        'Los colores son los de las otras dos: cobre para los registros y oro para los números.',
      ],
      cifras: [
        {
          nombre: 'Mide',
          valor: '2 bytes',
          categoria: 'norma',
          matiz: 'por ser de la extensión C',
          cita: riscv('§1.5'),
        },
      ],
      cita: riscv('§7.1.2.2'),
    },
    {
      id: 'r-funct3',
      padre: 'riscv',
      nombre: 'funct3',
      categoria: 'norma',
      queEs: 'Tres bits que, con los dos del final, eligen la operación. `011` es cargar 8 bytes.',
      porQue:
        'Con dos bits solo se podrían nombrar cuatro operaciones, y una de las combinaciones está ocupada.',
      sinElla: 'No se sabría cuál de las instrucciones cortas es.',
      ocupa: { regla: 'bits de la media palabra', desde: 13, hasta: 15 },
      cita: riscv('§7.1.2.2'),
    },
    {
      id: 'r-inmediato',
      padre: 'riscv',
      nombre: 'Inmediato partido',
      ingles: 'immediate',
      categoria: 'norma',
      queEs: 'Cinco bits con el desplazamiento, que aquí es 0. Van en dos trozos, el 12 a 10 y el 6 a 5.',
      porQue:
        'Se parte para que los registros estén en el mismo sitio en todas las instrucciones cortas. Mover los bits de un número cuesta poco.',
      sinElla: 'Solo se podría leer justo en la dirección del puntero.',
      detalle: ['Cuenta de 8 en 8, así que llega a 248 bytes con solo cinco bits.'],
      cita: riscv('§7.1.1 y §7.1.2.2'),
    },
    {
      id: 'r-rs1',
      padre: 'riscv',
      nombre: 'Puntero',
      ingles: 'rs1′',
      categoria: 'norma',
      queEs: 'Tres bits que nombran el registro con la dirección. `010` es `a0`.',
      porQue:
        'En dos bytes no caben cinco bits por registro. Con tres se nombran los ocho más usados, de `s0` a `a5`.',
      sinElla: 'No se sabría de dónde leer.',
      ocupa: { regla: 'bits de la media palabra', desde: 7, hasta: 9 },
      cita: riscv('§7.1.1, tabla 33'),
    },
    {
      id: 'r-rd',
      padre: 'riscv',
      nombre: 'Destino',
      ingles: 'rd′',
      categoria: 'norma',
      queEs: 'Tres bits que nombran el registro que recibe el dato. `101` es `a3`.',
      porQue:
        'Tiene tres bits por lo mismo que el puntero. Quien quiera otro registro tiene que usar la versión larga.',
      sinElla: 'El dato no tendría a dónde ir.',
      ocupa: { regla: 'bits de la media palabra', desde: 2, hasta: 4 },
      cita: riscv('§7.1.1, tabla 33'),
    },
    {
      id: 'r-opcode',
      padre: 'riscv',
      nombre: 'Últimos dos bits',
      ingles: 'op',
      categoria: 'norma',
      queEs: 'Dos bits que dicen lo que mide la instrucción. Si no son `11`, son dos bytes.',
      porQue: 'El procesador puede saber dónde empieza la siguiente sin haber entendido esta.',
      sinElla: 'Habría que descifrar cada instrucción antes de buscar la que viene detrás.',
      ocupa: { regla: 'bits de la media palabra', desde: 0, hasta: 1 },
      cita: riscv('§1.5'),
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'marca',
      hacia: 'codigo',
      explicacion: 'REX solo cuenta si va pegado al código de operación.',
    },
    {
      tipo: 'controla',
      desde: 'w',
      hacia: 'codigo',
      explicacion: 'La suma es de 64 bits si vale 1 y de 32 si vale 0.',
    },
    { tipo: 'alimenta', desde: 'r', hacia: 'reg', explicacion: 'Pone el cuarto bit, el que vale 8.' },
    { tipo: 'alimenta', desde: 'x', hacia: 'indice', explicacion: 'Pone el cuarto bit, el que vale 8.' },
    { tipo: 'alimenta', desde: 'b', hacia: 'base', explicacion: 'Pone el cuarto bit, el que vale 8.' },
    {
      tipo: 'necesita',
      desde: 'codigo',
      hacia: 'modrm',
      explicacion: 'Dice que hay que sumar, y deja para el byte siguiente qué se suma.',
    },
    {
      tipo: 'controla',
      desde: 'mod',
      hacia: 'rm',
      explicacion: 'Con `11`, el último campo nombraría un registro. Con `00`, habla de una dirección.',
    },
    {
      tipo: 'necesita',
      desde: 'rm',
      hacia: 'sib',
      explicacion: 'El valor `100` manda leer un byte más.',
    },
    {
      tipo: 'controla',
      desde: 'escala',
      hacia: 'indice',
      explicacion: 'El índice se multiplica por 8 antes de sumarlo a la base.',
    },
    {
      tipo: 'alimenta',
      desde: 'registros',
      hacia: 'direccion',
      explicacion: 'Lo que se suma para dar la dirección es lo que guardan `rdi` y `rcx`.',
    },
    {
      tipo: 'controla',
      desde: 'sib',
      hacia: 'direccion',
      explicacion: 'Dice qué dos registros se suman, y por cuánto se multiplica uno de ellos.',
    },
    {
      tipo: 'alimenta',
      desde: 'memoria',
      hacia: 'registros',
      explicacion: 'El número leído se suma al que había en `rax`.',
    },
    {
      tipo: 'controla',
      desde: 'reg',
      hacia: 'registros',
      explicacion: 'Dice en cuál se queda el resultado.',
    },
    {
      tipo: 'alimenta',
      desde: 'a-rn',
      hacia: 'direccion',
      explicacion: 'Nombra el registro que ya trae la dirección hecha.',
    },
    {
      tipo: 'alimenta',
      desde: 'r-rs1',
      hacia: 'direccion',
      explicacion: 'Nombra el registro con la dirección, a la que se le suma el inmediato.',
    },
    {
      tipo: 'equivale',
      desde: 'reg',
      hacia: 'a-rd',
      explicacion: 'Es el registro que recibe el resultado, con tres bits en vez de cinco.',
    },
    {
      tipo: 'equivale',
      desde: 'a-rd',
      hacia: 'r-rd',
      explicacion: 'Es el registro que recibe el dato, con cinco bits en vez de tres.',
    },
    {
      tipo: 'equivale',
      desde: 'base',
      hacia: 'a-rn',
      explicacion: 'Es el registro con la dirección del array.',
    },
    {
      tipo: 'equivale',
      desde: 'a-rn',
      hacia: 'r-rs1',
      explicacion: 'Es el registro con la dirección del array.',
    },
    {
      tipo: 'controla',
      desde: 'a-modo',
      hacia: 'a-inmediato',
      explicacion: 'Dice cuándo se suma el 8 al puntero.',
    },
    {
      tipo: 'transforma',
      desde: 'a-inmediato',
      hacia: 'a-rn',
      explicacion: 'Después de la carga, `x0` vale 8 más.',
    },
    {
      tipo: 'controla',
      desde: 'a-codigo',
      hacia: 'a-opc',
      explicacion:
        'Estos dos bits son «cargar o escribir» porque la familia es la de los accesos a la memoria.',
    },
    {
      tipo: 'describe',
      desde: 'a-tamano',
      hacia: 'a-rd',
      explicacion: 'Un dato de 8 bytes llena el registro entero.',
    },
    {
      tipo: 'controla',
      desde: 'r-opcode',
      hacia: 'r-funct3',
      explicacion: 'Los tres bits de delante quieren decir una cosa u otra según estos dos.',
    },
    {
      tipo: 'alimenta',
      desde: 'r-inmediato',
      hacia: 'r-rs1',
      explicacion: 'Su valor se suma al puntero para dar la dirección.',
    },
  ],
  recorridos: [
    {
      id: 'leer',
      titulo: 'Leer los cuatro bytes y hacer lo que dicen',
      pasos: [
        {
          pieza: 'marca',
          texto:
            'El primer byte empieza por `0100`, así que es un prefijo. No ordena nada por su cuenta, y cambia lo que diga la orden que viene detrás.',
        },
        { pieza: 'w', texto: 'W vale 1, así que la cuenta va a ser de 64 bits.' },
        {
          pieza: 'codigo',
          texto:
            '`03` es una suma que deja el resultado en un registro. No dice en cuál, y por eso detrás tiene que venir un byte más, el ModR/M.',
        },
        {
          pieza: 'reg',
          texto: 'Sus tres bits de en medio son `000`, el número de `rax`, que ahora guarda un 12.',
        },
        {
          pieza: 'rm',
          texto:
            'El otro sumando está en la memoria, y el `100` del final avisa de que su dirección la explica el cuarto byte.',
        },
        { pieza: 'base', texto: 'La dirección parte de `rdi`, el registro 7, que guarda un 1000.' },
        { pieza: 'indice', texto: 'Se le suma `rcx`, el registro 1, que guarda un 2.' },
        {
          pieza: 'escala',
          texto:
            'Pero la escala dice que ese 2 se multiplica antes por 8. La dirección es 1016, y la instrucción ya está entera.',
        },
        { pieza: 'direccion', texto: 'En 1016 empiezan los ocho bytes del tercer número de la lista, un 9.' },
        { pieza: 'registros', texto: 'El 9 se suma al 12 que había en `rax`, y queda un 21.' },
      ],
    },
    {
      id: 'otra-operacion',
      titulo: 'Cambiar solo el segundo byte',
      pasos: [
        {
          pieza: 'codigo',
          texto: 'Con un `03` se suma. En `rax` había un 12, en la memoria hay un 9, y queda un 21.',
        },
        {
          pieza: 'codigo',
          texto: 'Con un `2b` se resta, y queda un 3. Lo demás de la instrucción no ha cambiado.',
        },
        { pieza: 'codigo', texto: 'Con un `8b` se copia el 9, y lo que hubiera en `rax` se pierde.' },
        {
          pieza: 'codigo',
          texto:
            'Con un `8d` se guarda la propia dirección, 1016. El procesador hace la cuenta y no va a la memoria a mirar.',
        },
        {
          pieza: 'memoria',
          texto:
            'Con un `01` se vuelve a sumar, pero en el otro sentido. El 21 se queda en la memoria, donde estaba el 9, y `rax` sigue valiendo 12.',
        },
      ],
    },
    {
      id: 'el-bucle',
      titulo: 'La misma instrucción, cuatro vueltas y una de más',
      pasos: [
        {
          pieza: 'indice',
          texto:
            'Para sumar la lista entera, el programa pone un 0 en `rcx` y otro en `rax`, y repite esta instrucción cuatro veces.',
        },
        { pieza: 'x86', texto: 'Con la `i` a 0 se lee en 1000. Llega el 5.' },
        {
          pieza: 'x86',
          texto:
            'Otra instrucción le ha sumado 1 a `rcx`. Estos cuatro bytes son los de antes, pero la cuenta da ahora 1008, y al 5 se le suma un 7.',
        },
        { pieza: 'x86', texto: 'Con un 2 se lee en 1016, y la suma va por 21.' },
        { pieza: 'x86', texto: 'Con un 3 llega el último número, un 4, y en `rax` queda un 25.' },
        {
          pieza: 'direccion',
          texto:
            'Quien escriba `i <= n` en vez de `i < n` da una vuelta más. Con un 4 en `rcx` se lee en 1032, detrás del último número, y al 25 se le suma lo que haya allí. Nadie avisa.',
        },
      ],
    },
    {
      id: 'otra-escala',
      titulo: 'Contar de 8 en 8, de 4 en 4 y de 2 en 2',
      pasos: [
        {
          pieza: 'escala',
          texto:
            'Con `11`, la `i` se multiplica por 8, que es lo que ocupa cada número de la lista. Un 2 lleva al tercero.',
        },
        {
          pieza: 'x86',
          texto: 'Con `10` se multiplica por 4. La dirección es 1008, donde está el 7, y la suma da 19.',
        },
        {
          pieza: 'direccion',
          texto:
            'Con `01` sale 1004, que no es el principio de ningún número. El procesador lee igual los ocho bytes que hay desde ahí, y de esos, cuatro son del 5 y cuatro del 7.',
        },
        {
          pieza: 'registros',
          texto:
            'Leídos juntos son 30 064 771 072. Con el 12 que ya había, en `rax` quedan 30 064 771 084, y no ha saltado ningún error.',
        },
      ],
    },
    {
      id: 'con-desplazamiento',
      titulo: 'Poner un número detrás',
      pasos: [
        { pieza: 'mod', texto: 'Con el modo `00` no viene nada detrás de SIB, y se lee en 1016.' },
        {
          pieza: 'mod',
          texto:
            'Con `01` viene un byte más, que se suma a la dirección. Este es un 8, así que se lee en 1024 y la suma da 16. En C sería `s += v[i + 1]`.',
        },
        {
          pieza: 'mod',
          texto: 'Ese byte lleva signo. Un `f8` es −8, y con él se lee el número de antes, el 7.',
        },
        {
          pieza: 'mod',
          texto:
            'Con `10`, el número ocupa cuatro bytes. Este vuelve a ser un 8, y la instrucción hace lo mismo que la de cinco bytes, pero mide ocho.',
        },
      ],
    },
    {
      id: 'dos-registros',
      titulo: 'Sumar sin ir a la memoria',
      pasos: [
        { pieza: 'mod', texto: 'Con el modo `00`, el otro sumando está en la memoria.' },
        {
          pieza: 'rm',
          texto:
            'Con `11` está en un registro, y `001` es `rcx`. La suma es 12 + 2, y el cuarto byte ya no hace falta.',
        },
        {
          pieza: 'direccion',
          texto:
            'Con el modo `00` y el mismo `001`, el 2 de `rcx` pasa a ser una dirección. Ahí no hay nada que leer, y el programa muere.',
        },
      ],
    },
    {
      id: 'quince',
      titulo: 'Llegar al registro 15',
      pasos: [
        {
          pieza: 'base',
          texto:
            'La base vale `111`, que es 7, y el registro 7 es `rdi`. Con tres bits no se puede contar más.',
        },
        { pieza: 'b', texto: 'Se pone a 1 el bit B, y el primer byte pasa de `48` a `49`.' },
        {
          pieza: 'base',
          texto:
            'Los cuatro bits juntos son `1111`, un 15. La dirección ya no parte de `rdi`. Parte de `r15`, que guarda un 1008.',
        },
        { pieza: 'x86', texto: 'Se lee en 1024. Al 12 se le suma un 4, y queda un 16.' },
      ],
    },
    {
      id: 'sin-w',
      titulo: 'Apagar la W',
      pasos: [
        {
          pieza: 'direccion',
          texto:
            'Con la W a 1 se leen ocho bytes. Aquí hacen falta, porque el tercer número de la lista es ahora 4 294 967 305 y en cuatro no cabe.',
        },
        { pieza: 'direccion', texto: 'Con la W a 0 solo se leen cuatro bytes. Son `09 00 00 00`, un 9.' },
        {
          pieza: 'registros',
          texto:
            'La suma da 21. Lo que faltaba del número estaba en el quinto byte y se ha quedado sin leer.',
        },
      ],
    },
    {
      id: 'un-byte-tarde',
      titulo: 'Empezar a leer un byte tarde',
      pasos: [
        { pieza: 'x86', texto: 'Leída desde el principio, suma a `rax` los ocho bytes que hay en 1016.' },
        {
          pieza: 'x86',
          texto:
            'Si el procesador empieza en el segundo byte, no ve ningún REX. Encuentra una suma de 32 bits, que lee cuatro bytes en vez de ocho.',
        },
        {
          pieza: 'x86',
          texto:
            'Si empieza en el tercero, `04` pasa a ser el código de operación, y `cf` es un número, −49. La cuenta se hace en un solo byte, y de 12 − 49 sale un 219.',
        },
        {
          pieza: 'x86',
          texto:
            'El cuarto, leído solo, es `iretl`, la instrucción con la que un sistema operativo vuelve de una interrupción.',
        },
      ],
    },
    {
      id: 'mas-largas',
      titulo: 'La misma suma, con un byte más',
      pasos: [
        {
          pieza: 'rm',
          texto:
            'Si la dirección está entera en un registro, no hace falta SIB. `111` es `rdi`, y la instrucción mide tres bytes.',
        },
        {
          pieza: 'rm',
          texto:
            'Con `rsp` no se puede, porque su número, `100`, es justo el que avisa de que detrás hay un SIB. Hay que ponerlo, aunque sea para decir en él que no hay índice.',
        },
        {
          pieza: 'mod',
          texto:
            'El número de `rbp`, `101`, también está ocupado cuando el modo es `00`. Se usa el modo `01` con un desplazamiento de 0. Las tres leen en 1016 y suman lo mismo.',
        },
      ],
    },
    {
      id: 'avanzar',
      titulo: 'Cargar y avanzar',
      pasos: [
        {
          pieza: 'a-rn',
          texto: '`x0` guarda un 1000, el principio de la lista. La instrucción va a repetirse cuatro veces.',
        },
        { pieza: 'aarch64', texto: 'Trae a `x9` el 5 que hay en 1000, y después le suma 8 al puntero.' },
        { pieza: 'aarch64', texto: '`x0` está ya en 1008, y la misma instrucción trae el 7.' },
        { pieza: 'aarch64', texto: 'La tercera vez llega el 9.' },
        {
          pieza: 'aarch64',
          texto:
            'La cuarta trae el 4 y deja `x0` en 1032, justo detrás de la lista. No ha hecho falta ninguna `i`.',
        },
      ],
    },
    {
      id: 'antes-o-despues',
      titulo: 'Mover el puntero antes, después o nunca',
      pasos: [
        {
          pieza: 'a-modo',
          texto: 'Con `01` se lee en 1008, donde apunta `x0`, y después el puntero pasa a 1016.',
        },
        {
          pieza: 'aarch64',
          texto:
            'Con `11` primero se mueve y luego se lee. El puntero acaba en el mismo sitio, pero llega el 9 en vez del 7.',
        },
        { pieza: 'aarch64', texto: 'Con `00` se lee también 8 bytes más allá, y `x0` se queda como estaba.' },
      ],
    },
    {
      id: 'tamanos',
      titulo: 'Del número entero a un solo byte',
      pasos: [
        {
          pieza: 'direccion',
          texto:
            'En la lista hay ahora un 66 051, que en la memoria empieza por los bytes `03`, `02` y `01`. Con `11` se leen los ocho.',
        },
        { pieza: 'direccion', texto: 'Con `10` se leen cuatro. El número cabe en ellos, y llega igual.' },
        { pieza: 'direccion', texto: 'Con `01` se leen dos, `03` y `02`. Llega 3 + 2 × 256, que son 515.' },
        {
          pieza: 'direccion',
          texto:
            'Con `00` se lee uno, y llega un 3. El puntero avanza 8 en los cuatro casos, porque eso lo dice otro campo.',
        },
      ],
    },
    {
      id: 'hacia-atras',
      titulo: 'Hasta dónde puede saltar el puntero',
      pasos: [
        { pieza: 'a-inmediato', texto: '`000001000` es un 8. El puntero pasa de 1016 a 1024.' },
        {
          pieza: 'a-inmediato',
          texto: '`111111000` es −8, y el puntero vuelve a 1008. Así se recorre una lista desde el final.',
        },
        { pieza: 'a-inmediato', texto: 'Lo más que cabe es 255, con el primer bit a 0 y los demás a 1.' },
        {
          pieza: 'a-inmediato',
          texto:
            'Hacia atrás se llega a −256, un 1 y ocho ceros. Para saltar más lejos hace falta otra instrucción.',
        },
      ],
    },
    {
      id: 'escribir',
      titulo: 'El mismo camino, al revés',
      pasos: [
        { pieza: 'a-opc', texto: 'Con `01`, el 9 viene de la memoria a `x9`.' },
        {
          pieza: 'registros',
          texto: 'Con `00` va al revés. Lo que hay ahora en `x9`, un 30, sale hacia la memoria.',
        },
        { pieza: 'memoria', texto: 'Se queda donde estaba el 9, y el puntero avanza 8, igual que al leer.' },
      ],
    },
    {
      id: 'corta-y-larga',
      titulo: 'Dos bytes o cuatro',
      pasos: [
        { pieza: 'riscv', texto: 'En dos bytes, `ld a3, 0(a0)` trae a `a3` el 9 que hay en 1016.' },
        {
          pieza: 'riscv',
          texto:
            'En cuatro hace exactamente lo mismo. Los registros tienen ahora cinco bits, y el desplazamiento, doce.',
        },
        {
          pieza: 'r-rd',
          texto:
            'Para dejar el dato en `t0` solo vale la larga, porque con tres bits se nombran ocho registros y `t0` no es de esos ocho.',
        },
        { pieza: 'r-rs1', texto: 'Lo mismo pasa si es el puntero el que está en `t0`.' },
      ],
    },
    {
      id: 'inmediato-partido',
      titulo: 'Un número en dos trozos',
      pasos: [
        { pieza: 'r-inmediato', texto: 'Con los cinco bits a 0 se lee en la dirección del puntero.' },
        { pieza: 'r-inmediato', texto: 'Para sumarle 8 se pone a 1 el último bit del primer trozo.' },
        { pieza: 'r-inmediato', texto: 'El que vale 16 está a su izquierda, como en cualquier número.' },
        {
          pieza: 'r-inmediato',
          texto:
            'Pero el que vale 64 no está a continuación del de 32. Está al otro lado de `a0`, en el segundo trozo.',
        },
        {
          pieza: 'r-inmediato',
          texto: 'Con los cinco a 1 se suman 248 bytes, y más lejos no llega la instrucción corta.',
        },
      ],
    },
    {
      id: 'tres-bits',
      titulo: 'Cambiar uno de los tres primeros bits',
      pasos: [
        {
          pieza: 'direccion',
          texto: 'Con `011` se cargan ocho bytes. En la lista hay ahora un 4 294 967 305, y llega entero.',
        },
        { pieza: 'riscv', texto: 'Con `010` se cargan cuatro, y llega un 9.' },
        {
          pieza: 'riscv',
          texto: 'Con `111` el dato va al revés. El 30 que había en `a3` sale hacia la memoria.',
        },
        { pieza: 'memoria', texto: 'Los ocho bytes del número grande ya no están. En su sitio hay un 30.' },
      ],
    },
    {
      id: 'mismo-papel',
      titulo: 'El puntero, en las tres',
      pasos: [
        {
          pieza: 'base',
          texto: 'En x86-64, la dirección de la lista está en `rdi`. Son tres bits aquí y otro en REX.',
        },
        { pieza: 'a-rn', texto: 'En AArch64 está en `x0`, con los cinco bits juntos.' },
        {
          pieza: 'r-rs1',
          texto: 'En RISC-V está en `a0`. Son tres bits, y no hay un cuarto en ningún sitio.',
        },
      ],
    },
    {
      id: 'cuanto-mide',
      titulo: 'Saber cuánto mide',
      pasos: [
        {
          pieza: 'r-opcode',
          texto: 'En RISC-V se miran los dos últimos bits. Como no son `11`, la instrucción mide dos bytes.',
        },
        { pieza: 'aarch64', texto: 'En AArch64 no hay nada que mirar. Todas miden cuatro.' },
        {
          pieza: 'marca',
          texto: 'En x86-64 el primer byte es un prefijo. Detrás viene algo más, y no dice cuánto.',
        },
        {
          pieza: 'codigo',
          texto: 'El segundo es una suma de las que llevan ModR/M, así que hay por lo menos un tercero.',
        },
        {
          pieza: 'rm',
          texto:
            'El tercero dice que hay un cuarto, y el cuarto no pide ninguno más. Son cuatro, y ya se sabe dónde empieza la siguiente.',
        },
      ],
    },
  ],
};

export default lamina;
