import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const texto = `mov    0x8(%rdi),%rcx
mov    (%rdi),%rdx
movss  (%rcx,%rax,4),%xmm0
mulss  0x1c(%rdi),%xmm0
addss  (%rdx,%rax,4),%xmm0
movss  %xmm0,(%rdx,%rax,4)
movss  0x20(%rdi),%xmm1
mov    0x10(%rdi),%rdx
comiss %xmm0,%xmm1
seta   (%rdx,%rax,1)
add    $0x1,%rax
cmp    %eax,0x18(%rdi)
jg     al principio
`;

const diseccion: Diseccion = {
  id: 'dis-bucle-con-lecturas-fantasma',
  titulo: 'Una vuelta del bucle, con seis lecturas de más',
  pregunta: '¿Qué hay aquí que no cambia nunca y se lee cada vez?',
  gramatica: 'asm',
  texto,
  seLee:
    'Lee del objeto dónde están las velocidades y las posiciones. Coge la velocidad de esta chispa, la multiplica por el paso, que también lee del objeto, le suma la posición y la guarda. Lee el borde y dónde está la columna de las visibles, compara y apunta el resultado. Suma uno, lee cuántas chispas hay y, si faltan, vuelve al principio.',
  tramos: {
    columnas: [
      { linea: 1, columna: 1, lineaFinal: 2, columnaFinal: 19 },
      { linea: 8, columna: 1, lineaFinal: 8, columnaFinal: 23 },
    ],
    'columnas/vx': [{ linea: 1, columna: 8, lineaFinal: 1, columnaFinal: 17 }],
    'columnas/x': [{ linea: 2, columna: 8, lineaFinal: 2, columnaFinal: 14 }],
    'columnas/visible': [{ linea: 8, columna: 8, lineaFinal: 8, columnaFinal: 18 }],
    mueve: [{ linea: 3, columna: 1, lineaFinal: 5, columnaFinal: 27 }],
    'mueve/dt': [{ linea: 4, columna: 8, lineaFinal: 4, columnaFinal: 18 }],
    guarda: [{ linea: 6, columna: 1, lineaFinal: 6, columnaFinal: 27 }],
    compara: [
      { linea: 7, columna: 1, lineaFinal: 7, columnaFinal: 24 },
      { linea: 9, columna: 1, lineaFinal: 9, columnaFinal: 19 },
    ],
    'compara/borde': [{ linea: 7, columna: 8, lineaFinal: 7, columnaFinal: 18 }],
    marca: [{ linea: 10, columna: 1, lineaFinal: 10, columnaFinal: 21 }],
    vuelta: [{ linea: 11, columna: 1, lineaFinal: 13, columnaFinal: 20 }],
    'vuelta/cuantas': [{ linea: 12, columna: 13, lineaFinal: 12, columnaFinal: 23 }],
  },
  piezas: [
    {
      id: 'columnas',
      padre: null,
      nombre: 'Dónde empieza cada columna',
      categoria: 'observacion',
      queEs:
        'Los tres punteros del objeto, `x`, `vx` y `visible`. `this` está en `%rdi`, y se leen de allí otra vez en cada vuelta.',
      porQue: 'El compilador cree que lo que se escribió en la vuelta anterior podría haberlos cambiado.',
      sinElla: 'Con los tres en registros desde antes del bucle, quedarían diez instrucciones.',
    },
    {
      id: 'columnas/vx',
      padre: 'columnas',
      nombre: '`0x8(%rdi)`, que es `vx`',
      categoria: 'abi',
      queEs: 'El segundo miembro del objeto, a 8 bytes del principio.',
      porQue: 'Está detrás de `x`, que es otro puntero de 8 bytes.',
      sinElla: 'No se sabría dónde están las velocidades.',
    },
    {
      id: 'columnas/x',
      padre: 'columnas',
      nombre: '`(%rdi)`, que es `x`',
      categoria: 'abi',
      queEs: 'El primer miembro, justo donde empieza el objeto.',
      porQue: 'No hay tabla virtual delante, porque la clase no tiene ninguna función virtual.',
      sinElla: 'No se sabría dónde están las posiciones.',
    },
    {
      id: 'columnas/visible',
      padre: 'columnas',
      nombre: '`0x10(%rdi)`, que es `visible`',
      categoria: 'abi',
      queEs: 'El tercer miembro, a 16 bytes.',
      porQue: 'Se lee después de guardar `x[i]`, y usa el mismo registro en el que estaba `x`.',
      sinElla: 'No se sabría dónde apuntar si la chispa se ve.',
    },
    {
      id: 'mueve',
      padre: null,
      nombre: 'La cuenta',
      categoria: 'observacion',
      queEs: '`vx[i] * dt + x[i]`, con `i` en `%rax`.',
      porQue: 'Es para lo que se ha escrito el bucle. Dos de sus tres lecturas hacen falta.',
      sinElla: 'Las chispas no se moverían.',
    },
    {
      id: 'mueve/dt',
      padre: 'mueve',
      nombre: '`0x1c(%rdi)`, que es `dt`',
      categoria: 'observacion',
      queEs: 'Lo que dura un paso. Vale lo mismo en todas las vueltas.',
      porQue:
        'Se acaba de escribir un `float` en `x[i - 1]`, y `dt` es un `float`. Por el tipo no se pueden distinguir.',
      sinElla: 'Con `dt` en un registro habría una lectura menos.',
    },
    {
      id: 'guarda',
      padre: null,
      nombre: 'Guardar `x[i]`',
      categoria: 'observacion',
      queEs: 'La primera escritura. Cuatro bytes, de tipo `float`.',
      porQue:
        'A partir de aquí, el compilador deja de fiarse de los `float` que tenía leídos. Los punteros y los enteros no los toca.',
      sinElla: 'No habría que releer `dt` ni `borde`.',
    },
    {
      id: 'compara',
      padre: null,
      nombre: '¿Sigue dentro?',
      categoria: 'observacion',
      queEs: 'Compara la posición nueva con el borde.',
      porQue: 'La posición ya estaba en `%xmm0`, y no se vuelve a leer.',
      sinElla: 'No se sabría qué escribir en `visible`.',
    },
    {
      id: 'compara/borde',
      padre: 'compara',
      nombre: '`0x20(%rdi)`, que es `borde`',
      categoria: 'observacion',
      queEs: 'Hasta dónde llega la pantalla. Tampoco cambia.',
      porQue: 'Es otro `float`, y se acaba de escribir uno.',
      sinElla: 'Con `borde` en un registro habría una lectura menos.',
    },
    {
      id: 'marca',
      padre: null,
      nombre: 'Guardar `visible[i]`',
      categoria: 'observacion',
      queEs: 'La segunda escritura. Un solo byte.',
      porQue:
        'Un `std::uint8_t` es para GCC un `unsigned char`, y con ese tipo se puede llegar a cualquier objeto. Después de esta línea, los seis miembros podrían haber cambiado.',
      sinElla: 'Solo se releerían los `float`.',
      termino: 'aliasing-estricto',
    },
    {
      id: 'vuelta',
      padre: null,
      nombre: 'Otra vuelta',
      categoria: 'observacion',
      queEs: 'Suma uno a `i`, lo compara con `cuantas` y vuelve al principio.',
      porQue: 'Es lo que cuesta cualquier bucle.',
      sinElla: 'Se movería una sola chispa.',
    },
    {
      id: 'vuelta/cuantas',
      padre: 'vuelta',
      nombre: '`0x18(%rdi)`, que es `cuantas`',
      categoria: 'observacion',
      queEs: 'Cuántas chispas hay, leído otra vez antes de decidir si se sigue.',
      porQue: 'Un byte escrito en `visible` podría haber caído aquí.',
      sinElla:
        'Con el número en un registro, el compilador sabría cuántas vueltas faltan y podría hacer varias a la vez.',
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'columnas/vx',
      hacia: 'mueve',
      explicacion: 'De aquí sale dónde leer la velocidad.',
    },
    {
      tipo: 'apunta',
      desde: 'columnas/x',
      hacia: 'mueve',
      explicacion: 'De aquí sale dónde leer la posición.',
    },
    { tipo: 'alimenta', desde: 'mueve/dt', hacia: 'mueve', explicacion: 'Multiplica la velocidad.' },
    { tipo: 'alimenta', desde: 'mueve', hacia: 'guarda', explicacion: 'La posición nueva está en `%xmm0`.' },
    {
      tipo: 'invalida',
      desde: 'guarda',
      hacia: 'compara/borde',
      explicacion: 'Los dos son `float`, y hay que volver a leer el segundo.',
    },
    {
      tipo: 'invalida',
      desde: 'guarda',
      hacia: 'mueve/dt',
      explicacion: 'Lo mismo, en la vuelta siguiente.',
    },
    {
      tipo: 'alimenta',
      desde: 'compara',
      hacia: 'marca',
      explicacion: 'Lo que sale de comparar es el byte que se escribe.',
    },
    {
      tipo: 'apunta',
      desde: 'columnas/visible',
      hacia: 'marca',
      explicacion: 'De aquí sale dónde escribirlo.',
    },
    {
      tipo: 'invalida',
      desde: 'marca',
      hacia: 'columnas',
      explicacion: 'Un byte puede ser un trozo de cualquier cosa, también de un puntero.',
    },
    {
      tipo: 'invalida',
      desde: 'marca',
      hacia: 'vuelta/cuantas',
      explicacion: 'Y también del número de chispas.',
    },
    {
      tipo: 'precede',
      desde: 'vuelta',
      hacia: 'columnas',
      explicacion: 'Se vuelve a empezar, y se vuelve a leer todo.',
    },
  ],
  recorridos: [
    {
      id: 'una-vuelta',
      titulo: 'Por qué no se fía',
      pasos: [
        {
          pieza: 'columnas/vx',
          texto:
            'La vuelta empieza leyendo del objeto dónde están las velocidades. Estaba leído en la anterior.',
        },
        {
          pieza: 'mueve',
          texto: 'Aquí se hace el trabajo. Dos lecturas de verdad, una multiplicación y una suma.',
        },
        { pieza: 'guarda', texto: 'Se escribe un `float` en un sitio que el compilador no conoce.' },
        {
          pieza: 'compara/borde',
          texto: '`borde` también es un `float`. Podría ser ese sitio, y se vuelve a leer.',
        },
        { pieza: 'marca', texto: 'Se escribe un byte. Un byte puede estar dentro de cualquier cosa.' },
        {
          pieza: 'vuelta/cuantas',
          texto: 'Así que ni el número de chispas es ya de fiar. Seis lecturas de ocho no traen nada nuevo.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: '15_pap_2014_acton_data_oriented_design_cppcon', lugar: 'diap. 132 a 138' }],
};

export default diseccion;
