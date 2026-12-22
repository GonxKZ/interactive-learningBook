import type { FichaDeMesa } from '../../nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'lab06/llamar-sin-saber-a-quien',
  titulo: 'Llamar sin saber a quién',
  resumen:
    'La misma línea, `figura.area()`, en C, C++, Java y Rust. Se ve la memoria de cada uno palabra por palabra y las lecturas que hacen falta para averiguar a qué función hay que saltar.',
  representa: [
    'Los objetos, las listas y las tablas tienen los bytes que ponen GCC 15.2, `rustc` 1.98.1 y el JDK 21 en Linux de 64 bits, comparados palabra por palabra con programas de verdad.',
    'Cada paso ejecuta instrucciones que salen de esos compiladores con las optimizaciones puestas. El motor lee la dirección que haya en el registro y salta a lo que encuentre.',
    'En C++, los objetos y sus tablas siguen la ABI de Itanium: la distancia al principio, la descripción del tipo, los dos destructores y, con dos bases, el código que corrige `this`.',
    'En Java, la cabecera de doce bytes, las referencias de cuatro bytes, la tabla de métodos con los cinco de `Object`, la tabla de interfaces, que se busca en cada llamada, y el trozo de código de la JVM que hace esa búsqueda.',
    'En Rust, el puntero de dos palabras y una tabla con cómo destruir el valor, su tamaño, su alineación y los métodos del rasgo.',
    'Una `std::function` de la biblioteca de GCC: treinta y dos bytes, con sitio para dieciséis dentro y dos direcciones de función.',
    'Lo que `malloc` añade a cada trozo en glibc 2.43: ocho bytes delante y tamaños de dieciséis en dieciséis, con treinta y dos como mínimo. Está medido en programas de verdad; la documentación de `dlmalloc`, del que viene, da veinticuatro.',
  ],
  omite: [
    'Las direcciones son de ejemplo. El sistema las cambia en cada ejecución; las distancias entre las palabras de un mismo bloque no cambian.',
    '`call` lee la dirección y salta en una sola instrucción. Aquí son dos pasos para que se vean por separado.',
    'Un paso no es un tiempo. Una lectura que está en la caché L1 cuesta unos cuatro ciclos y otra que hay que traer de la RAM, cientos, y aquí las dos son un paso.',
    'El procesador no espera a leer la tabla: apuesta por la función que le parece más probable, según lo que ha pasado las veces anteriores, y empieza a ejecutarla. Si las figuras vienen mezcladas falla a menudo, y ese fallo suele costar más que las lecturas.',
    'La JVM no empieza así. Primero interpreta y cuenta, y si en una llamada solo ha visto una o dos clases, copia sus funciones en el sitio y se ahorra las tablas. Lo que se ve es una llamada por la que ya han pasado más de dos.',
    'HotSpot coloca los métodos nuevos de una clase según la dirección de su nombre, que cambia en cada ejecución. Aquí van en el orden en que se escriben.',
    'La tabla de interfaces solo tiene una. Si la clase implementa más, se comparan una a una, y cada comparación es otra lectura.',
    'Si el cuerpo de una función es muy corto, GCC y Clang lo copian dentro del código que corrige `this` y se ahorran el salto. Aquí se ve la versión larga, la que sale con funciones más grandes.',
    'No se cuenta la lectura de la constante π, que también está en la memoria, ni lo que hace el bucle para pasar a la figura siguiente.',
    'Las referencias de Java se multiplican por ocho con el montón de 8 GB de estas medidas. Con uno de 512 MB, los cuatro bytes son ya la dirección, y con uno de 40 GB cada referencia ocupa ocho.',
    'Las listas no tienen huecos. Con un puntero nulo, C y C++ intentan leer la tabla en la dirección 0 y el sistema suele parar el programa; Java lanza `NullPointerException`; en Rust un `Box` no puede ser nulo, y quien quiera un hueco escribe `Option`, que ocupa lo mismo.',
    'Las figuras ya están construidas. Mientras trabaja el constructor de la base, C++ llama a las funciones de la base. Java llama ya a las de la clase del objeto, que encuentran sus campos a cero.',
    'En C++ faltan la herencia virtual y las bases repetidas, vacías o sin funciones virtuales, que tienen sus propias reglas.',
  ],
  fuentes: [
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§2.4, §2.5, §2.6.1, §2.9.4 y §3.2' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.7.3 y §22.10.17.3' },
    {
      recurso: '10-2026-the-rust-reference-print',
      lugar: 'Trait objects, Trait object layout y Pointers and references layout',
    },
    { recurso: '09-2026-jvms27', lugar: '§2.7, §5.4.6 y §6.5, invokevirtual e invokeinterface' },
    { recurso: '09-2019-shipilev-quark-23-compressed-references', lugar: '«"Zero-Based" Mode»' },
    { recurso: '05-2001-paleczny-vick-click-hotspot-server-compiler', lugar: '§6, «Call Sites»' },
    { recurso: '04-especificacion-2000-dlmalloc-lea', lugar: 'Boundary Tags' },
  ],
};
