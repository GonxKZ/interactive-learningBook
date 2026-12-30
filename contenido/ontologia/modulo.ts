import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'modulo',
  nombre: 'módulo',
  ingles: 'module',
  variantes: ['módulos', 'módulo de C++', 'named module', 'módulo con nombre'],
  necesidad:
    'Una [[cabecera]] es texto. Se vuelve a leer en cada archivo, sus macros se cuelan en lo que venga detrás y quien la incluye ve todo lo que lleva, también lo que era para uso interno.',
  definicion:
    'En C++20, un conjunto de [[unidad-de-traduccion|unidades de traducción]] que llevan el mismo nombre. Una de ellas, la interfaz, dice con `export` qué ofrece. Las demás partes del programa lo piden con `import`, y el compilador lee la interfaz ya traducida.',
  frontera:
    'Dice qué se puede nombrar desde fuera, y nada más. No es un espacio de nombres, así que no añade un prefijo a lo que exporta. Tampoco evita compilar ni enlazar, porque sus archivos también dan objetos.',
  falsosAmigos: [
    {
      palabra: 'Clang module',
      idioma: 'en',
      aclaracion:
        'Es un invento anterior de Clang para no releer cabeceras, con sus propios archivos `module.modulemap`. Comparten el nombre y parte del código del compilador.',
    },
    {
      palabra: 'módulo del núcleo',
      idioma: 'es',
      aclaracion: 'En Linux es un trozo del sistema operativo que se carga cuando hace falta.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se imita con una cabecera y con `static` en lo que no debe salir del `.c`.' },
    cpp: {
      como: 'La interfaz empieza por `export module`, y las unidades de implementación, por `module`.',
      codigo: 'export module fisica;\nexport void avanza(Particula &p, float dt);',
    },
    java: {
      como: 'Desde Java 9, un módulo es un grupo de paquetes. Un archivo `module-info.java` dice cuáles se exportan.',
    },
    python: {
      como: 'Es un archivo `.py`. Todo lo que define se puede usar desde fuera, y los nombres que empiezan por `_` son los que se pide no tocar.',
    },
    rust: {
      como: 'Se declara con `mod` y puede ser un archivo o un trozo de uno. Lo que no lleva `pub` solo lo ven él y los que tiene dentro.',
    },
    cuda: { noExiste: 'El código para la GPU se reparte con cabeceras, como en C++17.' },
  },
  vecinos: [
    {
      termino: 'cabecera',
      vinculo: 'alternativa-a',
      explicacion: 'Hacen el mismo papel. La cabecera se pega como texto y el módulo se traduce una vez.',
    },
    {
      termino: 'encapsulacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una clase guarda su estado y decide quién lo toca. El módulo decide qué nombres salen de un grupo de archivos.',
    },
    {
      termino: 'enlace',
      vinculo: 'presupone',
      explicacion:
        'Lo que no exporta tiene *enlace de módulo*. Lo ven todos sus archivos y ninguno de los demás.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§10.1 y §10.2' },
    { recurso: '06-2026-clang-standard-cpp-modules', lugar: '«Module and module unit»' },
  ],
});
