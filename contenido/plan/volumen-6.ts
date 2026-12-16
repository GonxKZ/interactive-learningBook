/**
 * Plan del volumen 6: Rendimiento.
 *
 * Cada estructura y cada algoritmo se explican dos veces: en el modelo teórico y sobre el silicio
 * real de la máquina del proyecto (Ryzen 9 8945HS, Zen 4), con mediciones propias que el libro
 * enseña enteras. Los expedientes de cada capítulo están en `.equipo/expedientes/v6/<id>.md`.
 */
import { planificar } from '#dominio/curriculo/capitulo.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';

export const volumen6: PlanDeVolumen = {
  numero: 6,
  nombre: 'Rendimiento',
  titulo: 'Estructuras de datos, concurrencia y optimización, medidas en un procesador de verdad',
  resumen:
    'Cada estructura de datos se estudia dos veces, en el papel y cronometrada en un Ryzen con núcleos Zen 4. Después vienen los hilos: desde dos hilos que se pisan un contador hasta las estructuras sin cerrojos, con el modelo de memoria de C++ traducido a instrucciones. El volumen acaba con el oficio de medir y acelerar un programa sin engañarse, y las partículas terminan corriendo en ocho núcleos y con AVX-512, dando los mismos bits que la versión escalar de un solo hilo.',
  carpetas: [
    '11_estructuras_de_datos_y_layout',
    '12_concurrencia_paralelismo_y_modelos_de_memoria',
    '13_optimizacion_verificable_y_simd',
  ],
  capitulos: [
    planificar({
      id: 'arrays-vectores-y-listas',
      titulo: 'Arrays, vectores y listas',
      pregunta:
        'Si recorrer un vector y recorrer una lista cuestan lo mismo en notación O, ¿por qué en este procesador uno tarda un ciclo por elemento y el otro más de cuatrocientos?',
      promesa:
        'Sabrás demostrar por qué un vector que dobla su capacidad inserta en tiempo constante amortizado y qué invalida cada operación según la norma. Y verás, medido en esta máquina, por qué la lista pierde: cada nodo espera a que llegue el anterior, y el procesador solo puede tener unos pocos fallos de caché en vuelo a la vez.',
      bloques: ['M'],
      temas: [
        {
          id: 'interfaz-de-secuencia',
          compromiso:
            'Distingue la interfaz de secuencia (orden extrínseco) de la de conjunto (orden intrínseco) y separa la interfaz de cada implementación.',
        },
        {
          id: 'array-estatico',
          compromiso:
            'Calcula la dirección de un elemento como base más índice por tamaño y explica qué trae a la caché cada acceso.',
        },
        {
          id: 'lista-enlazada',
          compromiso:
            'Implementa listas simple y doblemente enlazadas y dice cuánto cuesta cada operación en tiempo y en memoria, contando la cabecera que añade el asignador.',
        },
        {
          id: 'vector-dinamico',
          compromiso:
            'Explica por qué crecer en una constante da coste total cuadrático y crecer por un factor da coste lineal.',
        },
        {
          id: 'metodo-agregado',
          compromiso:
            'Aplica el método agregado a la duplicación de tabla sumando la serie geométrica de copias.',
        },
        {
          id: 'metodos-contable-y-potencial',
          compromiso:
            'Demuestra con el método contable y con la función potencial Φ = 2n − m que insertar y borrar cuestan O(1) amortizado.',
        },
        {
          id: 'encoger-sin-oscilar',
          compromiso:
            'Explica por qué hay que encoger al llegar a un cuarto de la capacidad y no a la mitad.',
        },
        {
          id: 'factor-de-crecimiento',
          compromiso:
            'Compara los factores 2 y 1,5 en copias y en memoria sin usar, y comprueba en el código de libstdc++ cuál usa.',
        },
        {
          id: 'invalidacion-de-iteradores',
          compromiso:
            'Lee en la norma qué invalida cada operación de vector, deque y list, y usa reserve sabiendo qué garantiza y qué no.',
        },
        {
          id: 'pila-cola-y-bufer-circular',
          compromiso:
            'Construye pila, cola y cola doble sobre un array circular con índices módulo una potencia de dos y prueba sus invariantes.',
        },
        {
          id: 'variantes-por-bloques',
          compromiso:
            'Explica RootishArrayStack, las listas por bloques y la deque de libstdc++, y qué espacio sin usar aceptan a cambio de localidad.',
        },
        {
          id: 'modelo-ram-frente-a-jerarquia',
          compromiso:
            'Explica por qué el modelo RAM asigna el mismo coste a dos recorridos que en el Zen 4 difieren en dos órdenes de magnitud.',
        },
        {
          id: 'persecucion-de-punteros',
          compromiso:
            'Mide la latencia de una cadena de cargas dependientes en cada nivel de la jerarquía y la relaciona con las cifras de la guía de AMD.',
        },
        {
          id: 'paralelismo-de-memoria',
          compromiso:
            'Demuestra con k cadenas independientes que los fallos de caché se solapan y relaciona el techo observado con el búfer de fallos del Zen 4.',
        },
        {
          id: 'el-asignador-decide-la-localidad',
          compromiso:
            'Explica por qué la misma lista tarda cinco ciclos por elemento creada en orden y más de cuatrocientos barajada.',
        },
        {
          id: 'indices-en-lugar-de-punteros',
          compromiso:
            'Explica por qué índices de 32 bits reducen la huella a la mitad frente a punteros de 64 y qué se pierde.',
        },
        {
          id: 'coste-de-cada-insercion',
          compromiso:
            'Mide la distribución de tiempos de push_back y explica sus picos, separando la petición de memoria nueva, la copia y los fallos de página.',
        },
        {
          id: 'algoritmos-para-el-hardware-real',
          compromiso:
            'Cuenta qué añadió Slotin, midiendo en procesadores concretos, a los libros de algoritmos de DPV, Morin y Erickson.',
        },
      ],
      prerrequisitos: ['coste-y-complejidad', 'jerarquia-de-caches', 'pedir-y-devolver-memoria'],
      dialogaCon: ['objetos-y-valores', 'iteradores-y-rangos', 'datos-y-cache', 'medir'],
      hitos: ['ms-2022-erickson-morin-slotin-algorithms-modern-hw'],
      hiperaristas: ['he-dsa-and-cache-conscious-layouts'],
      laboratorios: ['lab08', 'lab02'],
      laminas: ['lam-vector-y-lista-en-memoria'],
      instrumentos: ['ins-crecimiento-del-vector', 'ins-bufer-circular'],
      rayosx: ['rx-push-back-camino-rapido'],
      terminos: [
        'analisis-amortizado',
        'vector-dinamico',
        'lista-enlazada',
        'invalidacion-de-iteradores',
        'bufer-circular',
      ],
      fuentes: [
        'mit-6006-2020-lec02',
        'mit-6046j-2015-lec05',
        'morin-ods-2015',
        '07-spec-2026-wg21-cpp26-n5050',
        'slotin-2022-alg-05_pointer_chasing',
        'amd-2023-sog-zen4-57647',
      ],
      lecturas: [
        'dpv-2006-ch00',
        'erickson-algorithms-2019',
        'mehlhorn-sanders-2007-toolbox',
        'wirth-2012-ad',
        'shaffer-2013-dsa-cpp-3ed',
        'slotin-2022-alg-00_index',
        'slotin-2022-alg-01_cpu_cache',
        'clrs-2022-4ed-ref',
        'knuth-2022-taocp-vols-1-4b-ref',
      ],
    }),
    planificar({
      id: 'tablas-hash',
      titulo: 'Tablas hash',
      pregunta:
        '¿Cómo puede una tabla encontrar una clave entre millones mirando una o dos casillas, y qué pasa el día que muchas claves quieren la misma?',
      promesa:
        'Sabrás qué promete de verdad una tabla hash (un valor esperado, con una función elegida al azar) y medirás en esta máquina lo que cuesta cada forma de resolver colisiones: encadenamiento, sondeo lineal, Robin Hood y cuco.',
      bloques: ['M'],
      temas: [
        {
          id: 'acceso-directo',
          compromiso:
            'Explica por qué un array indexado por la clave es la tabla perfecta y por qué casi nunca cabe en memoria.',
        },
        {
          id: 'funcion-hash',
          compromiso:
            'Construye funciones hash por división y por multiplicación y dice qué parte de la clave aprovecha cada una.',
        },
        {
          id: 'encadenamiento',
          compromiso:
            'Calcula la longitud esperada de una cadena, α = n/m, y lo que cuesta una búsqueda con acierto y sin él.',
        },
        {
          id: 'hashing-universal',
          compromiso:
            'Demuestra que la familia ((ak + b) mod p) mod m hace que dos claves cualesquiera colisionen con probabilidad 1/m como mucho, sea cual sea la entrada.',
        },
        {
          id: 'independencia-de-la-funcion',
          compromiso:
            'Explica qué es una familia k-independiente y por qué el sondeo lineal necesita 5-independencia para tener coste esperado constante.',
        },
        {
          id: 'direccionamiento-abierto',
          compromiso:
            'Compara sondeo lineal, cuadrático y doble hash, y explica el agrupamiento que sufre el lineal y por qué aun así gana en la caché.',
        },
        {
          id: 'borrar-en-una-tabla-abierta',
          compromiso:
            'Explica por qué vaciar una casilla rompe búsquedas y compara las lápidas con el desplazamiento hacia atrás.',
        },
        {
          id: 'robin-hood',
          compromiso:
            'Inserta con la regla de Celis (se queda la clave que más ha viajado) y explica por qué reduce la varianza y permite cortar antes las búsquedas fallidas.',
        },
        {
          id: 'cuco',
          compromiso:
            'Inserta en dos tablas con expulsiones, detecta un ciclo y explica por qué la búsqueda mira dos casillas en el peor caso.',
        },
        {
          id: 'crecer-y-rehacer',
          compromiso:
            'Decide cuándo crecer según el esquema y calcula el coste amortizado de rehacer la tabla.',
        },
        {
          id: 'hashing-perfecto',
          compromiso:
            'Construye una tabla FKS de dos niveles para un conjunto fijo y calcula su espacio esperado.',
        },
        {
          id: 'la-tabla-de-la-biblioteca',
          compromiso:
            'Explica por qué la norma obliga a std::unordered_map a usar nodos y cubetas, y qué hace libstdc++: hash identidad y número primo de cubetas.',
        },
        {
          id: 'precio-de-elegir-cubeta',
          compromiso:
            'Mide lo que cuesta la división por un primo frente a una máscara de potencia de dos y lo contrasta con las tablas de Agner Fog.',
        },
        {
          id: 'lineas-por-busqueda',
          compromiso:
            'Cuenta cuántas líneas de caché toca una búsqueda en cada esquema y lo relaciona con los ciclos medidos con tablas de 1 MiB y de 64 MiB.',
        },
        {
          id: 'fallos-baratos-en-robin-hood',
          compromiso:
            'Explica la medición más llamativa del capítulo: al 90 % de carga, Robin Hood falla el doble de rápido que el sondeo lineal sin acertar más rápido.',
        },
      ],
      prerrequisitos: ['arrays-vectores-y-listas'],
      dialogaCon: ['swisstables', 'estructuras-aproximadas', 'enteros'],
      laboratorios: ['lab08'],
      laminas: ['lam-tabla-hash-encadenada-y-abierta'],
      instrumentos: ['ins-hash-universal', 'ins-cuco-expulsiones'],
      rayosx: ['rx-division-que-elige-cubeta'],
      terminos: [
        'funcion-hash',
        'colision',
        'factor-de-carga',
        'encadenamiento',
        'direccionamiento-abierto',
        'sondeo-lineal',
        'hashing-universal',
        'lapida',
        'hashing-robin-hood',
        'hashing-cuco',
        'hashing-perfecto',
      ],
      fuentes: [
        'mit-6006-2020-lec04',
        'mit-6046j-2015-lec08',
        'mit-6851-lec10',
        'celis-1986-robin-hood',
        'pagh-rodler-2004-cuckoo',
        'morin-ods-2015',
        'dpv-2006-ch01',
        '06-2021-nystrom-crafting-interpreters-20-hash-tables',
        'agner-fog-2025-instruction-tables',
      ],
      lecturas: [
        'clrs-2022-4ed-ref',
        'knuth-2022-taocp-vols-1-4b-ref',
        'sedgewick-wayne-2011-algorithms-4ed-ref',
      ],
    }),
    planificar({
      id: 'swisstables',
      titulo: 'SwissTables',
      pregunta:
        '¿Cómo consigue una tabla hash llenarse hasta siete octavos sin que buscar se vuelva lento, y por qué tres instrucciones SSE bastan para mirar dieciséis casillas?',
      promesa:
        'Sabrás construir una SwissTable byte a byte (H1, H2, bytes de control y grupos de dieciséis), leerás las instrucciones que comparan un grupo entero y verás, medido, qué se gana frente a std::unordered_map y qué se pierde por el camino.',
      bloques: ['M'],
      temas: [
        {
          id: 'lo-que-cuestan-los-nodos',
          compromiso:
            'Explica qué obliga a std::unordered_map a guardar nodos y cuántos fallos de caché paga por eso una búsqueda en una tabla grande.',
        },
        {
          id: 'h1-y-h2',
          compromiso:
            'Parte un hash de 64 bits en H1 (57 bits, dónde buscar) y H2 (7 bits, qué guardar) y dice para qué sirve cada trozo.',
        },
        {
          id: 'bytes-de-control',
          compromiso:
            'Interpreta un byte de control (vacío, borrado o presente con su H2) y calcula la memoria que añade: un byte por casilla.',
        },
        {
          id: 'grupo-de-dieciseis',
          compromiso:
            'Sigue una búsqueda que compara dieciséis bytes de control con H2 de una vez y recorre la máscara resultante bit a bit.',
        },
        {
          id: 'sondeo-entre-grupos',
          compromiso:
            'Explica cómo salta la búsqueda de un grupo al siguiente y por qué un vacío la termina y un borrado no.',
        },
        {
          id: 'borrar-en-una-swisstable',
          compromiso:
            'Decide cuándo un borrado puede dejar la casilla vacía y cuándo tiene que dejar una lápida.',
        },
        {
          id: 'carga-de-siete-octavos',
          compromiso:
            'Calcula cuántos grupos recorre en media una búsqueda fallida con la tabla al 7/8 y explica por qué la tabla vive entre 0,4375 y 0,875 de carga.',
        },
        {
          id: 'estabilidad-de-punteros',
          compromiso:
            'Explica qué deja de garantizar flat_hash_map frente a std::unordered_map y cuándo hay que elegir node_hash_map.',
        },
        {
          id: 'orden-de-iteracion',
          compromiso:
            'Explica por qué el orden de iteración cambia y cómo eso hace que sumar float de una tabla dé resultados distintos.',
        },
        {
          id: 'un-hash-que-reparta-todos-los-bits',
          compromiso:
            'Demuestra con un ejemplo qué pasa en H1 y en H2 si la función hash deja casi fijos los bits altos o los bajos.',
        },
        {
          id: 'ataque-de-colisiones',
          compromiso:
            'Provoca que todas las claves caigan en la misma cubeta de std::unordered_map y mide cómo cada inserción pasa a costar O(n).',
        },
        {
          id: 'semilla-aleatoria',
          compromiso:
            'Explica por qué una función con semilla elegida al arrancar, como la de HashMap en Rust, deja sin efecto ese ataque.',
        },
        {
          id: 'swisstable-en-rust',
          compromiso:
            'Mide la HashMap de Rust, que es un port de SwissTable, con el mismo hash que el resto de tablas del capítulo.',
        },
        {
          id: 'de-robin-hood-a-los-grupos',
          compromiso:
            'Cuenta qué problema dejó cada paso, de Robin Hood en 1986 y el hashing de cuco a los grupos de metadatos de Abseil.',
        },
      ],
      prerrequisitos: ['tablas-hash'],
      dialogaCon: ['simd', 'error-numerico', 'rasgos-en-rust'],
      hitos: ['ms-1986-modern-hashing-swisstable'],
      laboratorios: ['lab08'],
      laminas: ['lam-swisstable-grupo-de-control'],
      instrumentos: ['ins-sonda-por-grupos'],
      rayosx: ['rx-swisstable-coincidencia-h2'],
      terminos: ['swisstable', 'byte-de-control', 'ataque-de-colisiones', 'estabilidad-de-punteros'],
      fuentes: [
        'abseil-2026-swisstables',
        'abseil-2026-containers',
        'mit-6046j-2015-lec08',
        'celis-1986-robin-hood',
      ],
      lecturas: ['pagh-rodler-2004-cuckoo'],
    }),
    planificar({
      id: 'arboles-equilibrados',
      titulo: 'Árboles que se equilibran',
      pregunta:
        'Si un árbol equilibrado encuentra una clave entre un millón en unos veinte pasos, ¿por qué std::map tarda en esta máquina más de dos mil ciclos en hacerlo?',
      promesa:
        'Sabrás mantener equilibrado un árbol de búsqueda de seis maneras distintas (AVL, rojinegro, LLRB, splay, treap y skip list), aumentarlo para contestar preguntas de orden y hacerlo persistente, y verás con mediciones que cada nivel del árbol puede costar un viaje a la memoria.',
      bloques: ['M'],
      temas: [
        {
          id: 'arbol-binario-de-busqueda',
          compromiso:
            'Busca, inserta y borra en un árbol binario de búsqueda y explica por qué el recorrido en orden devuelve las claves ordenadas.',
        },
        {
          id: 'cuando-el-arbol-es-una-lista',
          compromiso:
            'Demuestra que insertar claves ordenadas da altura n y calcula lo que cuesta entonces cada búsqueda.',
        },
        {
          id: 'rotaciones',
          compromiso: 'Aplica rotaciones simples y dobles y demuestra que conservan el recorrido en orden.',
        },
        {
          id: 'avl',
          compromiso:
            'Mantiene el factor de equilibrio de un AVL tras cada inserción y acota su altura en torno a 1,44·log₂ n.',
        },
        {
          id: 'arboles-2-3-y-2-3-4',
          compromiso:
            'Inserta en árboles 2-3 y 2-3-4 partiendo nodos llenos y explica por qué todas sus hojas quedan a la misma profundidad.',
        },
        {
          id: 'rojinegro',
          compromiso:
            'Traduce un árbol 2-3-4 a un rojinegro, mantiene sus invariantes al insertar y demuestra que su altura no pasa de 2·log₂(n + 1).',
        },
        {
          id: 'llrb',
          compromiso:
            'Implementa el rojinegro inclinado a la izquierda de Sedgewick y explica por qué su inserción cabe en unas pocas líneas.',
        },
        {
          id: 'splay',
          compromiso:
            'Lleva a la raíz la clave consultada con los pasos zig, zig-zig y zig-zag y explica por qué favorece a las claves que se consultan a menudo.',
        },
        {
          id: 'analisis-del-splay',
          compromiso:
            'Sigue el argumento de Sleator y Tarjan con una función potencial y explica qué significa su cota O(log n) amortizada.',
        },
        {
          id: 'treaps',
          compromiso:
            'Construye un treap con prioridades aleatorias y explica por qué su forma es la de un árbol con las claves insertadas en orden aleatorio.',
        },
        {
          id: 'skip-lists',
          compromiso:
            'Construye una skip list con niveles echados a suertes y calcula los pasos esperados de una búsqueda.',
        },
        {
          id: 'aumentar-un-arbol',
          compromiso:
            'Guarda en cada nodo el tamaño de su subárbol y responde «¿cuál es la k-ésima clave?» y «¿cuántas hay menores que x?» en O(log n).',
        },
        {
          id: 'copia-de-caminos',
          compromiso:
            'Hace persistente un árbol copiando solo el camino modificado y calcula cuántos nodos nuevos crea cada actualización.',
        },
        {
          id: 'std-map-por-dentro',
          compromiso:
            'Describe el nodo de 48 B del rojinegro de libstdc++ y el nodo cabecera que hace de extremo del recorrido.',
        },
        {
          id: 'cada-nivel-un-fallo',
          compromiso:
            'Mide std::map con mil y con ocho millones de claves y explica el salto de 150 a más de 4 000 ciclos por búsqueda.',
        },
        {
          id: 'la-busqueda-binaria-tambien-tropieza',
          compromiso:
            'Explica por qué la búsqueda binaria en un vector de solo mil claves ya cuesta 160 ciclos, casi todos en saltos mal predichos.',
        },
        {
          id: 'splay-con-accesos-sesgados',
          compromiso:
            'Mide un splay frente a std::map con consultas sesgadas y uniformes y explica cuándo compensa escribir en el árbol al leer.',
        },
      ],
      prerrequisitos: ['arrays-vectores-y-listas', 'prediccion-de-saltos'],
      dialogaCon: ['inmutabilidad', 'arboles-para-la-cache', 'consultas-de-intervalo'],
      hitos: ['ms-1985-splay-trees-amortized', 'ms-1990-pugh-skiplists-fenwick'],
      laboratorios: ['lab08'],
      laminas: ['lam-nodo-rojinegro'],
      instrumentos: ['ins-rotaciones-y-colores', 'ins-skip-list'],
      rayosx: ['rx-rotacion-a-la-izquierda'],
      terminos: [
        'arbol-binario-de-busqueda',
        'rotacion',
        'arbol-avl',
        'arbol-rojinegro',
        'arbol-splay',
        'treap',
        'skip-list',
        'arbol-aumentado',
        'copia-de-caminos',
      ],
      fuentes: [
        'mit-6006-2020-lec06',
        'mit-6006-2020-lec07',
        'guibas-sedgewick-1978-rbtree',
        'sedgewick-2008-llrb',
        'sleator-tarjan-1985-splay',
        'seidel-aragon-1996-treaps',
        'pugh-1990-skiplists',
        'mit-6046j-2015-lec09',
        'mit-6851-lec1',
      ],
      lecturas: [
        'morin-ods-2015',
        'sedgewick-wayne-2011-algorithms-4ed-ref',
        '09-1996-okasaki-purely-functional-data-structures-thesis',
      ],
    }),
    planificar({
      id: 'arboles-para-la-cache',
      titulo: 'Árboles para la caché',
      pregunta:
        'Si cada nivel de un árbol binario puede costar un viaje a la memoria, ¿cuántas claves conviene meter en cada nodo, y cómo se ordena un array para que buscar en él no espere a la memoria?',
      promesa:
        'Sabrás construir un B-Tree y sus variantes para memoria, cambiar la disposición de un array ordenado para que la búsqueda pida las líneas antes de necesitarlas, y explicar con mediciones por qué quitar los saltos acelera tres veces un array pequeño y frena uno grande.',
      bloques: ['M'],
      temas: [
        {
          id: 'modelo-de-memoria-externa',
          compromiso:
            'Cuenta el coste de un algoritmo en bloques transferidos (M y B) y calcula con ese modelo cuánto cuesta buscar en un árbol binario y en un B-Tree.',
        },
        {
          id: 'arbol-b',
          compromiso:
            'Inserta y borra en un B-Tree partiendo y fusionando nodos, y demuestra que la ocupación no baja del 50 %.',
        },
        {
          id: 'arbol-b-mas',
          compromiso:
            'Explica por qué el B+-Tree deja todas las claves en las hojas enlazadas y qué gana al recorrer intervalos.',
        },
        {
          id: 'tamano-de-nodo-en-memoria',
          compromiso:
            'Elige el tamaño de nodo de un B-Tree en memoria según la línea de 64 B y mide en qué tamaño se hace mínimo el tiempo de búsqueda.',
        },
        {
          id: 'csb-mas',
          compromiso:
            'Explica cómo el CSB+ de Rao y Ross guarda juntos a los hijos para tener un solo puntero por nodo y qué paga al dividir.',
        },
        {
          id: 'busqueda-sin-saltos',
          compromiso:
            'Escribe la búsqueda binaria que el compilador traduce a cmov y explica por qué gana con arrays que caben en caché.',
        },
        {
          id: 'la-especulacion-como-prebusqueda',
          compromiso:
            'Explica por qué la versión con saltos gana con arrays grandes: al especular, el procesador pide la siguiente línea antes de saber si la necesita.',
        },
        {
          id: 'disposicion-de-eytzinger',
          compromiso:
            'Reordena un array ordenado en disposición de Eytzinger, busca en él y recupera el resultado con operaciones de bits.',
        },
        {
          id: 'prebusqueda-por-software',
          compromiso:
            'Usa __builtin_prefetch para pedir las líneas de cuatro niveles más abajo y explica qué pasa si se pide tarde o de más.',
        },
        {
          id: 's-tree',
          compromiso:
            'Construye un B-Tree implícito en un array con nodos de 16 claves y compara las 16 de una vez con instrucciones vectoriales.',
        },
        {
          id: 'tlb-en-busquedas-grandes',
          compromiso:
            'Explica por qué con arrays de decenas de MiB cada nivel también falla en la TLB y mide qué cambia con páginas enormes.',
        },
        {
          id: 'arbol-radix-adaptativo',
          compromiso:
            'Describe los cuatro tipos de nodo del ART (4, 16, 48 y 256 hijos), la compresión de caminos y la expansión perezosa.',
        },
        {
          id: 'btree-map-de-abseil',
          compromiso:
            'Explica qué cambia al sustituir std::map por un B-Tree en memoria y qué garantía de punteros se pierde.',
        },
        {
          id: 'nueve-transacciones-por-segundo',
          compromiso:
            'Cuenta el problema de Bayer y McCreight en 1970, un índice en un disco IBM 2311, y por qué su solución sirve igual para una caché de 64 B.',
        },
      ],
      prerrequisitos: ['arboles-equilibrados', 'jerarquia-de-caches'],
      dialogaCon: ['sin-conocer-la-cache', 'motor-de-almacenamiento', 'simd', 'traducir-direcciones'],
      hitos: ['ms-1970-dijkstra-graphs-btrees'],
      hiperaristas: ['he-dsa-and-cache-conscious-layouts'],
      laboratorios: ['lab08'],
      laminas: ['lam-nodo-arbol-b-en-lineas', 'lam-eytzinger'],
      instrumentos: ['ins-arbol-b-division'],
      rayosx: ['rx-busqueda-sin-saltos'],
      terminos: [
        'arbol-b',
        'arbol-b-mas',
        'disposicion-de-eytzinger',
        'prebusqueda-por-software',
        'arbol-radix',
      ],
      fuentes: [
        'bayer-mccreight-1970-btrees',
        'rao-ross-2000-csb',
        'slotin-2022-alg-08_external_memory_model',
        'slotin-2022-alg-10_binary_search_eytzinger',
        'slotin-2022-alg-11_static_btrees',
        'slotin-2022-alg-06_prefetching',
        'leis-2013-art',
        'abseil-2026-containers',
      ],
      lecturas: ['16_pap_1979_comer_the_ubiquitous_b_tree', 'ross-2005-arch-sensitive-db', 'morin-ods-2015'],
    }),
    planificar({
      id: 'colas-de-prioridad',
      titulo: 'Colas de prioridad',
      pregunta:
        '¿Cómo se saca siempre el menor de entre muchos elementos que no paran de llegar, sin ordenarlos todos, y por qué con ocho millones conviene que cada nodo tenga cuatro hijos y no dos?',
      promesa:
        'Sabrás guardar un montículo en un array sin punteros, construirlo en tiempo lineal, elegir su aridad según el tamaño, y entender qué compra y qué cuesta el montículo de Fibonacci que piden los algoritmos de grafos.',
      bloques: ['M'],
      temas: [
        {
          id: 'interfaz-de-cola-de-prioridad',
          compromiso:
            'Describe las operaciones de una cola de prioridad y convierte cualquier cola de prioridad en un algoritmo de ordenación.',
        },
        {
          id: 'monticulo-en-un-array',
          compromiso:
            'Guarda un árbol binario completo en un array con los hijos de i en 2i + 1 y 2i + 2 y comprueba la propiedad de montículo.',
        },
        {
          id: 'subir-y-bajar',
          compromiso:
            'Implementa insertar y extraer el mínimo subiendo y bajando un elemento y cuenta comparaciones y movimientos.',
        },
        {
          id: 'construir-en-tiempo-lineal',
          compromiso:
            'Demuestra que construir el montículo de abajo arriba cuesta O(n) sumando el trabajo de cada nivel.',
        },
        {
          id: 'heapsort',
          compromiso:
            'Ordena en el sitio con un montículo y explica por qué no es estable y por qué salta por todo el array.',
        },
        {
          id: 'monticulo-d-ario',
          compromiso:
            'Generaliza el montículo a d hijos, calcula niveles y comparaciones, y usa la regla d ≈ |E|/|V| de DPV para Dijkstra.',
        },
        {
          id: 'bajar-la-clave',
          compromiso:
            'Añade decrease-key manteniendo un array con la posición de cada elemento y explica por qué Dijkstra lo necesita.',
        },
        {
          id: 'monticulos-binomiales-perezosos',
          compromiso:
            'Explica cómo un montículo binomial perezoso aplaza el trabajo hasta extract-min y lo analiza con el número de árboles como potencial.',
        },
        {
          id: 'monticulo-de-fibonacci',
          compromiso:
            'Sigue los cortes en cascada y las marcas de un montículo de Fibonacci y explica por qué decrease-key cuesta O(1) amortizado.',
        },
        {
          id: 'fibonacci-en-la-practica',
          compromiso:
            'Cuenta los punteros y campos de cada nodo de Fibonacci y explica, con la propia advertencia de Stanford, por qué pierde frente a montículos más simples.',
        },
        {
          id: 'priority-queue-por-dentro',
          compromiso:
            'Lee el __adjust_heap de libstdc++, que baja el hueco hasta una hoja y luego sube el valor, y explica qué ahorra en comparaciones.',
        },
        {
          id: 'aridad-y-cache',
          compromiso:
            'Mide montículos de aridad 2, 4 y 8 con mil y con ocho millones de elementos y explica por qué el ganador cambia.',
        },
      ],
      prerrequisitos: ['arrays-vectores-y-listas', 'arboles-equilibrados'],
      dialogaCon: ['caminos-y-flujos', 'ordenar'],
      laboratorios: ['lab08'],
      laminas: ['lam-monticulo-en-array'],
      instrumentos: ['ins-monticulo-paso-a-paso', 'ins-fibonacci-cortes'],
      rayosx: ['rx-bajar-sin-comparar'],
      terminos: ['cola-de-prioridad', 'monticulo', 'heapsort', 'monticulo-de-fibonacci', 'decrease-key'],
      fuentes: ['mit-6006-2020-lec08', 'dpv-2006-ch04', 'stanford-cs166-2014-fib', 'morin-ods-2015'],
      lecturas: ['fredman-tarjan-1987-fibheaps-ref', 'clrs-2022-4ed-ref'],
    }),
    planificar({
      id: 'ordenar',
      titulo: 'Ordenar',
      pregunta:
        '¿Por qué std::sort tarda en esta máquina más de un segundo en ordenar dieciséis millones de enteros, si un radix sort de cuatro pasadas lo hace en un cuarto de segundo?',
      promesa:
        'Sabrás por qué comparando no se puede bajar de n log n, cómo ordenan de verdad las bibliotecas de C++ y de Rust, cuándo un algoritmo que mira los bits de la clave rompe esa cota, y qué hacer cuando los datos no caben en memoria.',
      bloques: ['M'],
      temas: [
        {
          id: 'cota-inferior-por-comparaciones',
          compromiso:
            'Demuestra con un árbol de decisión que ordenar comparando exige al menos log₂(n!) comparaciones.',
        },
        {
          id: 'divide-y-venceras',
          compromiso:
            'Plantea y resuelve recurrencias con el teorema maestro y las aplica a mergesort y a quicksort.',
        },
        {
          id: 'mergesort',
          compromiso:
            'Implementa mergesort, explica por qué es estable y por qué recorre la memoria en secuencia.',
        },
        {
          id: 'quicksort-y-particion',
          compromiso:
            'Compara las particiones de Lomuto y de Hoare en intercambios y en comportamiento con claves repetidas.',
        },
        {
          id: 'quicksort-aleatorio',
          compromiso:
            'Calcula el tiempo esperado de quicksort con pivote aleatorio y explica de dónde sale su peor caso cuadrático.',
        },
        {
          id: 'introsort',
          compromiso:
            'Lee el introsort de libstdc++ y explica sus dos cambios de algoritmo: a heapsort si la recursión se alarga y a inserción por debajo de 16 elementos.',
        },
        {
          id: 'particion-sin-saltos',
          compromiso:
            'Escribe una partición sin saltos y mide cuánto del tiempo de quicksort se va en saltos mal predichos.',
        },
        {
          id: 'ordenar-mirando-los-datos',
          compromiso:
            'Explica cómo los algoritmos de la familia de pdqsort detectan entradas ordenadas o con pocos valores distintos y lo comprueba midiendo los de Rust.',
        },
        {
          id: 'tramos-y-estabilidad',
          compromiso:
            'Explica cómo una ordenación estable aprovecha los tramos ya ordenados y por qué la estabilidad importa al ordenar por varias claves.',
        },
        {
          id: 'ordenacion-por-recuento',
          compromiso:
            'Ordena por recuento con histograma, suma de prefijos y reparto estable, y explica por qué no compara nada.',
        },
        {
          id: 'radix-sort',
          compromiso:
            'Implementa radix LSD con pasadas de 8 bits y mide por qué ordena dieciséis millones de enteros cuatro veces más rápido que std::sort.',
        },
        {
          id: 'orden-debil-estricto',
          compromiso:
            'Lee en la norma qué debe cumplir un comparador y explica por qué ordenar float con NaN usando < es comportamiento indefinido.',
        },
        {
          id: 'seleccion',
          compromiso:
            'Encuentra el k-ésimo sin ordenar todo con quickselect y explica qué hace std::nth_element.',
        },
        {
          id: 'ordenacion-externa',
          compromiso:
            'Ordena datos que no caben en memoria formando tramos y mezclándolos de k en k, y cuenta los bytes que pasan por el disco.',
        },
        {
          id: 'patrones-de-entrada',
          compromiso:
            'Mide std::sort, stable_sort, radix y los de Rust con entradas aleatorias, ordenadas, al revés y con pocos valores, y explica cada diferencia.',
        },
      ],
      prerrequisitos: ['colas-de-prioridad', 'prediccion-de-saltos'],
      dialogaCon: ['consultas-de-intervalo', 'sin-conocer-la-cache', 'scan-e-histograma', 'coma-flotante'],
      laminas: ['lam-arbol-de-decision'],
      instrumentos: ['ins-particion-sin-saltos', 'ins-radix-por-pasadas'],
      rayosx: ['rx-particion-sin-saltos'],
      terminos: [
        'ordenacion-estable',
        'quicksort',
        'mergesort',
        'introsort',
        'radix-sort',
        'orden-debil-estricto',
        'ordenacion-externa',
        'codigo-sin-saltos',
      ],
      fuentes: [
        'dpv-2006-ch02',
        'mit-6046j-2015-lec06',
        'mehlhorn-sanders-2007-toolbox',
        '08-spec-2026-eel-alg-sorting',
        'slotin-2022-alg13-branchless_programming',
        'slotin-2022-alg-08_external_memory_model',
      ],
      lecturas: [
        'hoare-1962-quicksort-ref',
        'knuth-2022-taocp-vols-1-4b-ref',
        'wirth-2012-ad',
        'shaffer-2013-dsa-cpp-3ed',
      ],
    }),
    planificar({
      id: 'grafos',
      titulo: 'Recorrer un grafo',
      pregunta:
        '¿Cómo se recorre un grafo de millones de vértices, y por qué el mismo recorrido va diez veces más rápido solo con cambiar el número de cada vértice?',
      promesa:
        'Sabrás guardar un grafo en dos arrays, recorrerlo en anchura y en profundidad, sacar de esos recorridos el orden topológico, las componentes fuertemente conexas y el árbol de expansión mínima, y contar los fallos de caché de un BFS para decidir cómo numerar los vértices.',
      bloques: ['M'],
      temas: [
        {
          id: 'grafos-como-modelo',
          compromiso:
            'Traduce problemas reales (dependencias de compilación, enlaces, calles) a grafos dirigidos o no dirigidos, con o sin pesos.',
        },
        {
          id: 'representar-un-grafo',
          compromiso:
            'Compara matriz, listas de adyacencia y CSR en memoria ocupada, coste de recorrer los vecinos y coste de añadir una arista.',
        },
        {
          id: 'csr',
          compromiso:
            'Construye un CSR a partir de una lista de aristas con recuento, suma de prefijos y reparto, y explica por qué cuesta tanto modificarlo.',
        },
        {
          id: 'recorrido-en-anchura',
          compromiso:
            'Implementa BFS con una cola en un array y demuestra que da las distancias en número de aristas.',
        },
        {
          id: 'recorrido-en-profundidad',
          compromiso:
            'Implementa DFS con una pila explícita, anota los números pre y post y clasifica las aristas.',
        },
        {
          id: 'orden-topologico',
          compromiso:
            'Ordena un grafo sin ciclos por números post decrecientes y demuestra por qué cada arista queda hacia delante.',
        },
        {
          id: 'componentes-fuertemente-conexas',
          compromiso:
            'Encuentra las componentes fuertemente conexas con dos DFS, una sobre el grafo invertido, y explica por qué funciona.',
        },
        {
          id: 'arbol-de-expansion-minima',
          compromiso:
            'Demuestra la propiedad del corte y deriva de ella Kruskal y Prim, con su coste según la estructura que usen.',
        },
        {
          id: 'union-find',
          compromiso:
            'Implementa conjuntos disjuntos con unión por rango y compresión de caminos y comprueba la altura de los árboles.',
        },
        {
          id: 'inversa-de-ackermann',
          compromiso:
            'Explica qué dice la cota O(α(n)) de union-find y por qué α(n) no pasa de 4 en la práctica.',
        },
        {
          id: 'fallos-de-un-bfs',
          compromiso:
            'Cuenta línea a línea los fallos de caché de un BFS sobre CSR con caché fría, como hace Shun, y el ahorro de un vector de bits de visitados.',
        },
        {
          id: 'renumerar-vertices',
          compromiso:
            'Renumera los vértices por niveles de BFS y mide por qué el mismo recorrido pasa de unos 60 ciclos por arista a unos 4.',
        },
        {
          id: 'bfs-de-abajo-arriba',
          compromiso:
            'Explica cuándo conviene que cada vértice no visitado busque un padre en la frontera en lugar de expandir la frontera, y cómo Ligra elige entre las dos.',
        },
      ],
      prerrequisitos: ['arrays-vectores-y-listas', 'ordenar'],
      dialogaCon: ['caminos-y-flujos', 'enlazador', 'robo-de-trabajo', 'scan-e-histograma'],
      laminas: ['lam-grafo-en-csr'],
      instrumentos: ['ins-recorridos', 'ins-union-find'],
      rayosx: ['rx-bfs-en-csr'],
      terminos: [
        'grafo',
        'lista-de-adyacencia',
        'csr',
        'recorrido-en-anchura',
        'recorrido-en-profundidad',
        'orden-topologico',
        'componente-fuertemente-conexa',
        'arbol-de-expansion-minima',
        'union-find',
      ],
      fuentes: [
        'mit-6006-2020-lec10',
        'dpv-2006-ch03',
        'dpv-2006-ch05',
        'dijkstra-1959-graphs',
        'mit-6046j-2015-lec12',
        'stanford-cs166-2014-uf',
        'cpalg-2026-disjoint_set_union_dsu',
        'mit-6172-2018-lec22',
        'shun-2013-ligra',
      ],
      lecturas: [
        'tarjan-1972-dfs-ref',
        'tarjan-1975-union-find-ref',
        'laaksonen-2018-cph',
        'erickson-algorithms-2019',
        'skiena-2020-algorithm-design-manual-3ed-ref',
      ],
    }),
    planificar({
      id: 'caminos-y-flujos',
      titulo: 'Caminos mínimos y flujos',
      pregunta:
        '¿Cómo encuentra un navegador el camino más corto sin mirar todo el mapa, y cuánto cabe como mucho por una red de tuberías?',
      promesa:
        'Sabrás calcular caminos mínimos con pesos positivos y negativos, guiar la búsqueda hacia el destino con A* sin perder la garantía, y calcular el flujo máximo de una red con un corte que demuestra que no se puede pasar más.',
      bloques: ['M'],
      temas: [
        {
          id: 'caminos-minimos-y-relajacion',
          compromiso:
            'Define el problema de caminos mínimos y explica la relajación de una arista y la desigualdad triangular que la justifica.',
        },
        {
          id: 'algoritmo-de-dijkstra',
          compromiso:
            'Demuestra por qué Dijkstra acierta con pesos no negativos y calcula su coste con cada cola de prioridad.',
        },
        {
          id: 'la-nota-de-1959',
          compromiso:
            'Lee la nota de Dijkstra de 1959, con sus dos problemas, y explica su argumento de memoria frente al método de Kruskal.',
        },
        {
          id: 'bellman-ford',
          compromiso:
            'Calcula caminos mínimos con pesos negativos con Bellman-Ford y detecta un ciclo negativo.',
        },
        {
          id: 'caminos-en-un-dag',
          compromiso:
            'Calcula caminos mínimos en un grafo sin ciclos en tiempo lineal relajando en orden topológico.',
        },
        {
          id: 'potenciales-y-costes-reducidos',
          compromiso:
            'Demuestra que con costes reducidos c(u, v) + f(v) − f(u) los caminos mínimos no cambian y úsalo para calcular todos los pares con Dijkstra.',
        },
        {
          id: 'parada-temprana-y-bidireccional',
          compromiso:
            'Explica cuándo se puede parar Dijkstra al llegar al destino y cuánto ahorra buscar desde los dos extremos.',
        },
        {
          id: 'busqueda-a-estrella',
          compromiso:
            'Deriva A* como Dijkstra con costes reducidos, exige una cota que no sobrestime y mide en una rejilla cuántos vértices se ahorra.',
        },
        {
          id: 'redes-de-flujo',
          compromiso: 'Define flujo, capacidad, red residual y camino de aumento sobre una red pequeña.',
        },
        {
          id: 'flujo-maximo-y-corte-minimo',
          compromiso:
            'Demuestra que el flujo máximo es igual al corte mínimo y saca el corte de la red residual final.',
        },
        {
          id: 'ford-fulkerson-y-edmonds-karp',
          compromiso:
            'Explica por qué Ford-Fulkerson puede tardar según las capacidades y cómo los caminos más cortos de Edmonds-Karp lo acotan.',
        },
        {
          id: 'algoritmo-de-dinic',
          compromiso:
            'Construye la red por niveles, encuentra un flujo bloqueante y justifica la cota de menos de V fases.',
        },
        {
          id: 'emparejamientos-bipartitos',
          compromiso:
            'Reduce el emparejamiento bipartito a flujo máximo y explica por qué Dinic baja a O(E√V) en redes unitarias.',
        },
        {
          id: 'programacion-lineal-y-dualidad',
          compromiso:
            'Escribe el flujo máximo como programa lineal y explica la dualidad como el mismo certificado que da el corte mínimo.',
        },
        {
          id: 'dijkstra-en-el-silicio',
          compromiso:
            'Mide los ciclos por vértice fijado de Dijkstra y de A* y explica por qué A* hace menos trabajo y cada paso le sale más caro.',
        },
      ],
      prerrequisitos: ['grafos', 'colas-de-prioridad'],
      dialogaCon: ['programacion-dinamica'],
      laminas: ['lam-red-residual'],
      instrumentos: ['ins-dijkstra-y-a-estrella', 'ins-flujo-y-corte'],
      rayosx: ['rx-relajar-arista'],
      terminos: [
        'camino-minimo',
        'relajacion',
        'algoritmo-de-dijkstra',
        'bellman-ford',
        'busqueda-a-estrella',
        'flujo-maximo',
        'corte-minimo',
        'red-residual',
        'emparejamiento',
        'programacion-lineal',
      ],
      fuentes: [
        'dijkstra-1959-graphs',
        'mit-6006-2020-lec13',
        'dpv-2006-ch04',
        'mehlhorn-sanders-2007-toolbox',
        'mit-6046j-2015-lec13',
        'cpalg-2026-dinic_max_flow',
        'dpv-2006-ch07',
        'erickson-algorithms-2019',
      ],
      lecturas: ['laaksonen-2018-cph'],
    }),
    planificar({
      id: 'programacion-dinamica',
      titulo: 'Programación dinámica',
      pregunta:
        '¿Cómo se resuelve un problema que se repite dentro de sí mismo sin calcular mil veces lo mismo, y qué hacer cuando ni así se puede?',
      promesa:
        'Sabrás plantear un problema como subproblemas ordenados en un DAG, elegir entre memoizar y rellenar una tabla según lo que cuesta cada una en la máquina, y reconocer los problemas NP-completos y las salidas que quedan con ellos.',
      bloques: ['M'],
      temas: [
        {
          id: 'subproblemas-en-un-dag',
          compromiso:
            'Plantea un problema de programación dinámica como camino mínimo o máximo en el DAG de sus subproblemas.',
        },
        {
          id: 'receta-srtbot',
          compromiso:
            'Aplica los seis pasos del MIT (subproblema, relación, orden topológico, casos base, solución original, tiempo) a un problema nuevo.',
        },
        {
          id: 'por-que-se-llama-asi',
          compromiso:
            'Cuenta de dónde viene el nombre que eligió Bellman y por qué «programación» significaba planificar.',
        },
        {
          id: 'subsecuencia-creciente',
          compromiso: 'Calcula la subsecuencia creciente más larga en O(n²) y reconstruye la secuencia.',
        },
        {
          id: 'distancia-de-edicion',
          compromiso: 'Calcula la distancia de edición entre dos cadenas y las operaciones que la consiguen.',
        },
        {
          id: 'mochila',
          compromiso: 'Resuelve la mochila con y sin repetición y explica por qué O(nW) es pseudopolinómico.',
        },
        {
          id: 'cadenas-de-matrices',
          compromiso:
            'Elige el orden de multiplicación de una cadena de matrices con una tabla sobre intervalos.',
        },
        {
          id: 'floyd-warshall',
          compromiso:
            'Calcula caminos mínimos entre todos los pares con Floyd-Warshall y explica por qué k debe ser el bucle exterior.',
        },
        {
          id: 'viajante-en-tiempo-exponencial',
          compromiso:
            'Resuelve el viajante en O(n²2ⁿ) con subconjuntos y compara con probar todas las permutaciones.',
        },
        {
          id: 'dinamica-en-arboles',
          compromiso:
            'Calcula el mayor conjunto independiente de un árbol con una recurrencia sobre los hijos.',
        },
        {
          id: 'memoizar-o-tabular',
          compromiso:
            'Mide la misma distancia de edición memoizada con una tabla hash y rellenando dos filas, y explica la diferencia de más de veinte veces.',
        },
        {
          id: 'orden-de-recorrido-y-vectores',
          compromiso:
            'Explica por qué Floyd-Warshall se vectoriza y la distancia de edición por filas no, y cómo las antidiagonales rompen la dependencia.',
        },
        {
          id: 'problemas-np-completos',
          compromiso:
            'Define problema de búsqueda, reducción y NP-completitud, y reduce un problema conocido a otro.',
        },
        {
          id: 'convivir-con-np',
          compromiso:
            'Aplica vuelta atrás, ramificación y poda, un algoritmo de aproximación con garantía y búsqueda local a un problema NP-completo.',
        },
      ],
      prerrequisitos: ['caminos-y-flujos'],
      dialogaCon: ['algoritmos-de-cadenas', 'error-numerico', 'simd'],
      laminas: ['lam-dag-de-subproblemas'],
      instrumentos: ['ins-tabla-dinamica'],
      rayosx: ['rx-bucle-de-floyd'],
      terminos: [
        'programacion-dinamica',
        'memoizacion',
        'distancia-de-edicion',
        'pseudopolinomico',
        'np-completo',
        'reduccion-polinomica',
        'algoritmo-de-aproximacion',
      ],
      fuentes: ['dpv-2006-ch06', 'mit-6006-2020-lec15', 'dpv-2006-ch08', 'dpv-2006-ch09'],
      lecturas: ['dpv-2006-ch10', 'erickson-algorithms-2019'],
    }),
    planificar({
      id: 'consultas-de-intervalo',
      titulo: 'Consultas sobre intervalos',
      pregunta:
        '¿Cómo se responden millones de preguntas del tipo «cuánto suman los elementos del 300 al 9 000» mientras los datos no paran de cambiar?',
      promesa:
        'Sabrás elegir entre suma de prefijos, árbol de Fenwick, árbol de segmentos y tabla dispersa según haya cambios o no, programar cada uno sin punteros y explicar con mediciones por qué el más corto de escribir no siempre es el más rápido.',
      bloques: ['M'],
      temas: [
        {
          id: 'suma-de-prefijos',
          compromiso:
            'Responde sumas de intervalo en O(1) con una suma de prefijos y explica por qué cada cambio cuesta O(n).',
        },
        {
          id: 'arbol-de-fenwick',
          compromiso: 'Programa el árbol de Fenwick con k & -k y demuestra qué intervalo cubre cada casilla.',
        },
        {
          id: 'buscar-por-frecuencia',
          compromiso:
            'Encuentra la posición cuya suma de prefijo alcanza un valor bajando por el árbol de Fenwick, el problema que corrigió el informe de 1995.',
        },
        {
          id: 'fenwick-con-intervalos',
          compromiso:
            'Suma a un intervalo y consulta intervalos con dos árboles de Fenwick y explica la identidad que lo permite.',
        },
        {
          id: 'arbol-de-segmentos',
          compromiso:
            'Construye un árbol de segmentos para cualquier operación asociativa y demuestra que una consulta toca como mucho dos nodos por nivel.',
        },
        {
          id: 'segmentos-de-abajo-arriba',
          compromiso:
            'Programa el árbol de segmentos iterativo sobre un array de 2n casillas y explica qué pasa cuando n no es potencia de dos.',
        },
        {
          id: 'propagacion-perezosa',
          compromiso:
            'Aplica cambios a intervalos enteros aplazándolos en los nodos y compone correctamente dos tipos de cambio.',
        },
        {
          id: 'tabla-dispersa',
          compromiso:
            'Responde mínimos de intervalo en O(1) con una tabla dispersa y explica por qué solo vale para operaciones idempotentes.',
        },
        {
          id: 'ancestro-comun-mas-bajo',
          compromiso:
            'Reduce el ancestro común más bajo de un árbol a un mínimo de intervalo con el recorrido de Euler.',
        },
        {
          id: 'segmentos-en-disposicion-de-eytzinger',
          compromiso:
            'Guarda el árbol de segmentos en un array con la raíz en 1 y los hijos en 2v y 2v + 1, sin punteros.',
        },
        {
          id: 'arbol-de-segmentos-ancho',
          compromiso:
            'Explica cómo el árbol ancho de Slotin llena cada línea de caché y usa instrucciones vectoriales para cada nodo.',
        },
        {
          id: 'potencias-de-dos-y-conjuntos-de-cache',
          compromiso:
            'Explica por qué las casillas más usadas de un Fenwick grande caen en los mismos conjuntos de la caché y cómo evitarlo.',
        },
        {
          id: 'medir-fenwick-y-segmentos',
          compromiso:
            'Mide actualizaciones y consultas de Fenwick y del árbol de segmentos en tres tamaños y explica cada diferencia o di que no se sabe.',
        },
      ],
      prerrequisitos: ['arboles-para-la-cache'],
      dialogaCon: ['scan-e-histograma', 'enteros', 'arboles-equilibrados'],
      laboratorios: ['lab08'],
      laminas: ['lam-fenwick-por-bits'],
      instrumentos: ['ins-intervalos'],
      rayosx: ['rx-bit-mas-bajo'],
      terminos: [
        'suma-de-prefijos',
        'arbol-de-fenwick',
        'arbol-de-segmentos',
        'propagacion-perezosa',
        'tabla-dispersa',
        'ancestro-comun-mas-bajo',
      ],
      fuentes: [
        'fenwick-1993-bit-tr88',
        'fenwick-1995-bit-tr110',
        'cpalg-2026-fenwick_tree_bit',
        'cpalg-2026-segment_tree',
        'cpalg-2026-lowest_common_ancestor_lca',
        'slotin-2022-alg-12_segment_trees',
      ],
      lecturas: ['laaksonen-2018-cph'],
    }),
    planificar({
      id: 'algoritmos-de-cadenas',
      titulo: 'Buscar dentro de un texto',
      pregunta:
        '¿Cómo se encuentra una palabra dentro de un texto enorme, y por qué el algoritmo con la mejor garantía es el más lento de todos en un texto normal?',
      promesa:
        'Sabrás buscar un patrón con KMP, Boyer-Moore, Rabin-Karp, el algoritmo Z y Aho-Corasick, entender qué garantiza cada uno, y escribir un filtro vectorial que lee más de veinte gigabytes por segundo y deja la verificación exacta para el final.',
      bloques: ['M'],
      temas: [
        {
          id: 'busqueda-ingenua',
          compromiso:
            'Calcula el coste de la búsqueda ingenua en el peor caso y en un texto aleatorio, y explica por qué son tan distintos.',
        },
        {
          id: 'funcion-de-fallo',
          compromiso:
            'Calcula la función de fallo de un patrón y úsala para buscar sin retroceder nunca en el texto.',
        },
        {
          id: 'kmp-como-automata',
          compromiso:
            'Construye el autómata finito de un patrón y demuestra que KMP hace como mucho 2n comparaciones.',
        },
        {
          id: 'la-historia-de-kmp',
          compromiso:
            'Cuenta cómo Morris, Knuth y Pratt llegaron al mismo algoritmo por caminos distintos entre 1969 y 1970.',
        },
        {
          id: 'boyer-moore-y-horspool',
          compromiso:
            'Busca comparando desde el final del patrón, calcula la tabla de saltos y explica cuándo salta mucho y cuándo poco.',
        },
        {
          id: 'rabin-karp',
          compromiso:
            'Calcula el hash de cada ventana en O(1) con un hash rodante y explica por qué hay que verificar cada coincidencia.',
        },
        {
          id: 'colisiones-fabricadas',
          compromiso:
            'Explica por qué un hash polinómico módulo 2⁶⁴ admite entradas que siempre colisionan y qué módulo usar.',
        },
        {
          id: 'algoritmo-z',
          compromiso: 'Calcula el array Z de una cadena en tiempo lineal y úsalo para buscar un patrón.',
        },
        {
          id: 'aho-corasick',
          compromiso:
            'Busca muchos patrones a la vez con un trie y enlaces de fallo, la extensión que KMP atribuye a Aho y Corasick.',
        },
        {
          id: 'buscar-un-byte-en-una-palabra',
          compromiso:
            'Detecta si una palabra de 64 bits contiene un byte dado con unas pocas operaciones aritméticas, sin vectores.',
        },
        {
          id: 'filtro-de-primera-y-ultima-letra',
          compromiso:
            'Escribe un filtro con AVX2 que compara la primera y la última letra del patrón en 32 posiciones a la vez y verifica solo los candidatos.',
        },
        {
          id: 'instrucciones-de-cadenas',
          compromiso:
            'Explica qué hacen las instrucciones de cadenas de SSE4.2 y cómo las usa el manual de Intel para strstr.',
        },
        {
          id: 'garantia-frente-a-caso-medio',
          compromiso:
            'Mide seis métodos en texto aleatorio y en texto patológico y explica por qué el orden cambia por completo entre los dos.',
        },
        {
          id: 'buscar-en-cpp',
          compromiso:
            'Usa string_view::find, std::search con buscadores y memmem, y explica qué promete y qué no promete cada uno.',
        },
      ],
      prerrequisitos: ['tablas-hash', 'programacion-dinamica'],
      dialogaCon: ['indices-de-texto', 'simd-a-mano'],
      hitos: ['ms-1977-kmp-linear-string-matching'],
      laminas: ['lam-funcion-de-fallo'],
      instrumentos: ['ins-kmp-paso-a-paso', 'ins-hash-rodante'],
      rayosx: ['rx-filtro-primera-y-ultima'],
      terminos: [
        'busqueda-de-patrones',
        'funcion-de-fallo',
        'hash-rodante',
        'algoritmo-z',
        'aho-corasick',
        'swar',
      ],
      fuentes: [
        'knuth-morris-pratt-1977-kmp',
        'laaksonen-2018-cph',
        'intel-2026-optimization-manual-vol1',
        'agner-2025-optimizing-asm',
        'mit-6851-lec16',
      ],
      lecturas: ['wirth-2012-ad'],
    }),
    planificar({
      id: 'indices-de-texto',
      titulo: 'Índices de texto',
      pregunta:
        '¿Cómo se prepara un texto de tres mil millones de letras para encontrar cualquier fragmento en microsegundos, y cómo cabe ese índice en menos memoria que el propio texto?',
      promesa:
        'Sabrás construir un array de sufijos y su array LCP, buscar en ellos, reconocer el autómata de sufijos, y montar un FM-index sobre la transformada de Burrows-Wheeler que cuenta apariciones con unas pocas operaciones de rango.',
      bloques: ['M'],
      temas: [
        {
          id: 'preparar-el-texto',
          compromiso:
            'Explica cuándo compensa construir un índice en lugar de buscar cada vez, con el número de consultas y el tamaño del texto.',
        },
        {
          id: 'arbol-de-sufijos',
          compromiso:
            'Describe el árbol de sufijos, qué consultas responde y por qué su tamaño lineal es aun así enorme.',
        },
        {
          id: 'array-de-sufijos',
          compromiso:
            'Define el array de sufijos y busca un patrón con dos búsquedas binarias en O(m log n).',
        },
        {
          id: 'duplicacion-de-prefijos',
          compromiso:
            'Construye el array de sufijos duplicando la longitud comparada en cada ronda con dos pasadas de recuento.',
        },
        {
          id: 'construccion-lineal',
          compromiso:
            'Explica la idea de DC3: ordenar dos tercios de los sufijos por recursión y mezclar con el tercio restante.',
        },
        {
          id: 'array-lcp',
          compromiso: 'Calcula el array LCP y explica cómo con él se recupera la forma del árbol de sufijos.',
        },
        {
          id: 'automata-de-sufijos',
          compromiso:
            'Construye el autómata mínimo que acepta todos los sufijos y justifica que tiene como mucho 2n − 1 estados y 3n − 4 transiciones.',
        },
        {
          id: 'transformada-de-burrows-wheeler',
          compromiso: 'Calcula la BWT ordenando rotaciones y explica por qué agrupa letras iguales.',
        },
        {
          id: 'mapeo-lf',
          compromiso:
            'Demuestra que la i-ésima aparición de una letra en L y en F es la misma del texto y úsalo para invertir la BWT.',
        },
        {
          id: 'busqueda-hacia-atras',
          compromiso:
            'Cuenta las apariciones de un patrón recorriéndolo del final al principio con la tabla C y la función de rango.',
        },
        {
          id: 'puntos-de-control',
          compromiso:
            'Calcula el rango de una letra con recuentos guardados cada pocos cientos de posiciones y popcount sobre el resto.',
        },
        {
          id: 'muestra-del-array-de-sufijos',
          compromiso:
            'Localiza cada aparición guardando solo una parte del array de sufijos y calcula la memoria para el genoma humano.',
        },
        {
          id: 'indice-oportunista',
          compromiso:
            'Explica por qué Ferragina y Manzini llamaron oportunista a su índice y qué relación tiene su tamaño con la entropía del texto.',
        },
        {
          id: 'indices-en-el-silicio',
          compromiso:
            'Mide el array de sufijos y el FM-index contando patrones y separa qué parte de la diferencia viene del algoritmo y qué parte del tamaño.',
        },
      ],
      prerrequisitos: ['algoritmos-de-cadenas', 'ordenar'],
      dialogaCon: ['estructuras-aproximadas', 'arboles-para-la-cache'],
      hitos: ['ms-2000-ferragina-manzini-succinct-fmindex'],
      laminas: ['lam-matriz-de-burrows-wheeler'],
      instrumentos: ['ins-busqueda-hacia-atras', 'ins-array-de-sufijos'],
      rayosx: ['rx-rango-con-popcount'],
      terminos: [
        'array-de-sufijos',
        'array-lcp',
        'automata-de-sufijos',
        'transformada-de-burrows-wheeler',
        'fm-index',
        'busqueda-hacia-atras',
      ],
      fuentes: [
        'mit-6851-lec16',
        'jhu-langmead-2015-sa',
        'jhu-langmead-2015-bwt',
        'ferragina-manzini-2000-fmindex',
        'cpalg-2026-suffix_automaton',
      ],
      lecturas: ['manber-myers-1993-suffix-arrays-ref', 'burrows-wheeler-1994-bwt-ref'],
    }),
    planificar({
      id: 'estructuras-aproximadas',
      titulo: 'Responder «quizá»',
      pregunta:
        'Si me basta con saber que algo seguro no está, o con una cuenta aproximada, ¿cuánta memoria me ahorro, y cuánto me puedo equivocar?',
      promesa:
        'Sabrás usar filtros de Bloom, de cuco, xor y binary fuse, mapas de bits Roaring, Count-Min y HyperLogLog, calcular cuánto se equivoca cada uno con la memoria que le des, y construir el vector de bits con rango y selección en que se apoyan los índices comprimidos.',
      bloques: ['M'],
      temas: [
        {
          id: 'pertenencia-aproximada',
          compromiso:
            'Distingue falsos positivos de falsos negativos y explica cuándo un «quizá» basta, con el principio de Broder y Mitzenmacher.',
        },
        {
          id: 'filtro-de-bloom',
          compromiso:
            'Calcula la tasa de falsos positivos de un filtro de Bloom y el número óptimo de funciones hash.',
        },
        {
          id: 'partir-palabras-en-1970',
          compromiso:
            'Cuenta el problema de partición silábica para el que Bloom inventó su filtro y por qué un diccionario no cabía.',
        },
        {
          id: 'bloom-por-bloques',
          compromiso:
            'Mete los k bits de cada clave en una línea de caché y mide cuántos fallos ahorra y cuántos falsos positivos cuesta.',
        },
        {
          id: 'filtro-de-cuco',
          compromiso:
            'Guarda huellas en una tabla de cuco con dos posiciones posibles, borra sin errores y explica el límite del 3 %.',
        },
        {
          id: 'filtros-xor-y-binary-fuse',
          compromiso:
            'Construye un filtro xor para un conjunto fijo y explica cómo binary fuse se acerca más a la cota inferior.',
        },
        {
          id: 'cota-inferior-de-un-filtro',
          compromiso:
            'Demuestra que un filtro con tasa ε necesita al menos log₂(1/ε) bits por clave y compara cada filtro con esa cota.',
        },
        {
          id: 'mapas-de-bits-roaring',
          compromiso:
            'Explica cómo Roaring parte los enteros en trozos de 2¹⁶ y por qué cambia de array a mapa de bits en 4 096 elementos.',
        },
        {
          id: 'operaciones-entre-conjuntos',
          compromiso:
            'Calcula uniones e intersecciones de mapas Roaring contenedor a contenedor y explica dónde entra el popcount.',
        },
        {
          id: 'count-min-sketch',
          compromiso:
            'Estima frecuencias con una matriz de contadores, demuestra que nunca subestima y elige su anchura y su profundidad.',
        },
        {
          id: 'hyperloglog',
          compromiso:
            'Estima el número de elementos distintos con registros de ceros iniciales, une dos estimaciones y calcula el error típico.',
        },
        {
          id: 'rango-y-seleccion',
          compromiso:
            'Construye un vector de bits con rango en O(1) y selección con poca memoria extra, como en las estructuras sucintas.',
        },
        {
          id: 'aproximado-en-el-silicio',
          compromiso:
            'Mide filtros de Bloom y una tabla exacta con las mismas claves y explica la diferencia de memoria y de ciclos.',
        },
        {
          id: 'elegir-una-estructura-aproximada',
          compromiso:
            'Elige entre conjunto exacto, filtro y resumen según la pregunta, el presupuesto de memoria y si el conjunto cambia.',
        },
      ],
      prerrequisitos: ['tablas-hash', 'indices-de-texto'],
      dialogaCon: ['datos-y-cache', 'motor-de-almacenamiento', 'error-numerico'],
      hitos: ['ms-2008-sparse-sets-and-compact-filters'],
      hiperaristas: ['he-distributed-systems-and-system-design'],
      laminas: ['lam-filtro-de-bloom'],
      instrumentos: ['ins-falsos-positivos', 'ins-hyperloglog'],
      rayosx: ['rx-bloom-por-bloques'],
      terminos: [
        'filtro-de-bloom',
        'tasa-de-falsos-positivos',
        'filtro-de-cuco',
        'filtro-xor',
        'roaring-bitmap',
        'count-min-sketch',
        'hyperloglog',
        'estructura-sucinta',
        'rango-y-seleccion',
      ],
      fuentes: [
        'broder-mitzenmacher-2005-bloom',
        'fan-2014-cuckoo-filter',
        'graf-lemire-2020-xor-filters',
        'graf-lemire-2022-binary-fuse',
        'chambi-lemire-2016-roaring',
        'lemire-2018-roaring-impl',
        'cormode-muthukrishnan-2005-cms',
        'flajolet-2007-hyperloglog',
      ],
      lecturas: ['bloom-1970-bloom-filters-ref', 'jacobson-1989-succinct-ref'],
    }),
    planificar({
      id: 'datos-y-cache',
      titulo: 'Datos a la medida de la caché',
      pregunta:
        'Con el mismo algoritmo y los mismos datos, ¿por qué mover cuatro millones de partículas cuesta cinco veces menos solo con cambiar cómo se colocan sus campos en memoria?',
      promesa:
        'Sabrás medir qué parte de cada línea de caché usa tu programa, reorganizar los datos en SoA, AoSoA o caliente y frío sin cambiar un solo bit del resultado, y usar conjuntos dispersos y handles con generación en lugar de punteros.',
      bloques: ['M'],
      temas: [
        {
          id: 'bytes-usados-por-linea',
          compromiso:
            'Calcula qué fracción de cada línea de 64 B usa un recorrido y predice con ella el tráfico de memoria.',
        },
        {
          id: 'relleno-y-alineacion',
          compromiso:
            'Reordena los campos de un struct para quitar relleno y alinea arrays con alignas y aligned_alloc.',
        },
        {
          id: 'aos-y-soa',
          compromiso:
            'Explica cuándo conviene un array de structs y cuándo un struct de arrays según qué campos usa cada recorrido.',
        },
        {
          id: 'aosoa',
          compromiso:
            'Agrupa los datos en bloques de 16 elementos en SoA dentro de un array de bloques y explica qué gana con vectores.',
        },
        {
          id: 'caliente-y-frio',
          compromiso:
            'Separa los campos que se usan en cada paso de los que casi nunca se usan y mide la diferencia.',
        },
        {
          id: 'agrupar-y-colorear',
          compromiso:
            'Explica las técnicas de Chilimbi, Hill y Larus para estructuras con punteros: agrupar, comprimir y colorear.',
        },
        {
          id: 'potencias-de-dos-en-soa',
          compromiso:
            'Explica por qué un SoA con dimensiones que son potencias de dos grandes provoca conflictos de asociatividad.',
        },
        {
          id: 'prebusqueda-por-hardware',
          compromiso:
            'Explica qué patrones de acceso detecta la prebúsqueda por hardware y cuándo hace falta pedir las líneas a mano.',
        },
        {
          id: 'paginas-enormes-en-la-practica',
          compromiso:
            'Pide páginas enormes con madvise en esta máquina y mide cuándo dejan de faltar entradas de la TLB.',
        },
        {
          id: 'conjunto-disperso',
          compromiso:
            'Implementa el conjunto disperso de Briggs y Torczon, vacíalo en O(1) y explica por qué en C++ hay que inicializarlo una vez.',
        },
        {
          id: 'handles-con-generacion',
          compromiso:
            'Sustituye punteros por handles de índice y generación y detecta el uso de un objeto ya liberado.',
        },
        {
          id: 'referencias-que-sobreviven',
          compromiso: 'Explica por qué un handle sigue siendo válido cuando el array crece y un puntero no.',
        },
        {
          id: 'particulas-caliente-frio-y-soa',
          compromiso:
            'Lleva las partículas de AoS a caliente y frío y a SoA, comprueba que dan los mismos bits y mide cada versión.',
        },
        {
          id: 'contar-bytes-movidos',
          compromiso:
            'Convierte los ciclos por partícula en gigabytes por segundo y comprueba si un bucle está limitado por la memoria.',
        },
      ],
      prerrequisitos: ['arrays-vectores-y-listas', 'structs-por-dentro', 'traducir-direcciones'],
      dialogaCon: ['ecs', 'particulas-en-cpu', 'objetos-y-valores', 'simd'],
      hiperaristas: [
        'he-dsa-and-cache-conscious-layouts',
        'he-full-stack-memory-and-ownership',
        'he-game-engines-graphics-and-dod-ecs',
      ],
      laboratorios: ['lab08'],
      laminas: ['lam-aos-soa-aosoa'],
      instrumentos: ['ins-relleno-de-structs', 'ins-conjunto-disperso'],
      rayosx: ['rx-integrar-en-soa'],
      terminos: ['aos', 'soa', 'aosoa', 'caliente-y-frio', 'conjunto-disperso', 'prebusqueda-por-hardware'],
      fuentes: [
        'slotin-2022-alg-02_aos_soa',
        'slotin-2022-alg-07_alignment',
        'slotin-2022-alg-06_prefetching',
        'slotin-2022-alg-04_paging_tlb',
        'chilimbi-2000-cache-conscious',
        'cox-2008-sparse-sets',
        '04-guia_curso-2018-floooh-handles',
        '07-spec-2026-wg21-cpp26-n5050',
      ],
      lecturas: [
        'briggs-torczon-1993-sparse-sets-ref',
        'chilimbi-1999-pldi-layout-ref',
        '15_lib_2018_fabian_dodbook_01_data_oriented_design',
      ],
      hilos: ['particulas'],
    }),
    planificar({
      id: 'bloques-y-teselas',
      titulo: 'Trabajar por teselas',
      pregunta:
        '¿Por qué transponer una matriz de 4 096 columnas es cuatro veces más lento que una de 4 097, y cuándo sirve de verdad partir el trabajo en teselas que quepan en la caché?',
      promesa:
        'Sabrás contar los fallos de caché de un algoritmo con el modelo de caché ideal, reordenar bucles y partirlos en teselas, distinguir un fallo de capacidad de uno de conflicto con una medición, y explicar cómo empaqueta los datos una biblioteca de álgebra lineal.',
      bloques: ['M', 'O'],
      temas: [
        {
          id: 'reutilizar-antes-de-expulsar',
          compromiso:
            'Explica cuándo un dato traído a la caché se vuelve a usar antes de salir y cómo cambiarlo reordenando el cálculo.',
        },
        {
          id: 'modelo-de-cache-ideal',
          compromiso:
            'Cuenta fallos con el modelo de caché ideal (M, B, reemplazo óptimo) y justifica con el lema LRU que es una buena aproximación.',
        },
        {
          id: 'tres-tipos-de-fallo',
          compromiso:
            'Clasifica un fallo como obligatorio, de capacidad o de conflicto y diseña un experimento que los separe.',
        },
        {
          id: 'pasos-que-chocan',
          compromiso:
            'Calcula cuántos conjuntos de la L1 y la L2 usa un recorrido con un paso dado y mide la diferencia entre 256 y 257.',
        },
        {
          id: 'transponer-una-matriz',
          compromiso:
            'Transpone de forma directa, por teselas y con una columna de relleno, y explica por qué gana la tercera.',
        },
        {
          id: 'orden-de-los-bucles',
          compromiso:
            'Compara los seis órdenes de bucles de la multiplicación de matrices por fallos de caché y comprueba que en esta máquina i-k-j va más de veinte veces más rápido que i-j-k.',
        },
        {
          id: 'multiplicar-por-teselas',
          compromiso:
            'Demuestra que las teselas de lado √M bajan los fallos a Θ(n³/(B√M)) y por qué esa cota es óptima.',
        },
        {
          id: 'elegir-el-tamano-de-tesela',
          compromiso:
            'Elige el tamaño de tesela para L1 y L2 de esta máquina y explica por qué dos niveles dan dos parámetros difíciles de ajustar.',
        },
        {
          id: 'de-python-a-avx',
          compromiso: 'Recorre la tabla del MIT de 21 042 segundos a 0,39 y explica qué aporta cada paso.',
        },
        {
          id: 'empaquetar-como-gotoblas',
          compromiso:
            'Explica por qué GotoBLAS copia trozos de las matrices a memoria contigua y por qué el límite suele ser la TLB.',
        },
        {
          id: 'micronucleo-en-registros',
          compromiso:
            'Escribe un micronúcleo que mantiene un bloque de C en registros vectoriales y cuenta cargas por operación.',
        },
        {
          id: 'el-precio-de-las-teselas',
          compromiso:
            'Explica por qué las teselas hacen el código difícil de leer y cuándo compensa dejárselas a una biblioteca o a un lenguaje como Halide.',
        },
        {
          id: 'teselas-mas-alla-de-matrices',
          compromiso:
            'Aplica teselas a un filtro sobre una imagen y reconoce la misma idea en la memoria compartida de una GPU.',
        },
      ],
      prerrequisitos: ['datos-y-cache', 'jerarquia-de-caches'],
      dialogaCon: ['sin-conocer-la-cache', 'ocupacion-y-techos', 'simd-a-mano', 'leyes-del-rendimiento'],
      hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels'],
      laboratorios: ['lab02'],
      laminas: ['lam-transponer-por-teselas'],
      instrumentos: ['ins-cache-ideal'],
      rayosx: ['rx-microbloque-en-registros'],
      terminos: ['teselado', 'modelo-de-cache-ideal', 'empaquetado-de-matrices', 'micronucleo-de-gemm'],
      fuentes: [
        'mit-6172-2018-lec14',
        'mit-6172-2018-lec01',
        'goto-vandegeijn-2008-gemm',
        'slotin-2022-alg-03_associativity',
        'csapp3e-2015-waside-cache-blocking',
        'mit-6172-2018-lec18',
      ],
      lecturas: ['vanzee-vandegeijn-2015-blis'],
    }),
    planificar({
      id: 'sin-conocer-la-cache',
      titulo: 'Algoritmos que no conocen la caché',
      pregunta:
        '¿Se puede escribir un algoritmo que aproveche la L1, la L2, la L3 y la TLB a la vez sin saber el tamaño de ninguna?',
      promesa:
        'Sabrás diseñar algoritmos y estructuras que dividen el problema de forma recursiva hasta que cabe en la caché, sin conocer su tamaño, analizarlos con el modelo de memoria externa, y usar la misma división en raíces cuadradas para buscar entre enteros en O(log log u).',
      bloques: ['M'],
      temas: [
        {
          id: 'conocer-o-no-conocer-la-cache',
          compromiso:
            'Distingue un algoritmo que necesita conocer M y B de uno que no, y explica por qué el segundo vale para todos los niveles a la vez.',
        },
        {
          id: 'cotas-de-memoria-externa',
          compromiso:
            'Calcula cuántas transferencias cuesta recorrer, buscar y ordenar en el modelo de Aggarwal y Vitter, con la cota inferior de la búsqueda.',
        },
        {
          id: 'hipotesis-de-cache-alta',
          compromiso:
            'Explica qué supone M = Ω(B²), qué algoritmos la necesitan y si la cumplen las cachés de esta máquina.',
        },
        {
          id: 'disposicion-de-van-emde-boas',
          compromiso:
            'Construye la disposición de van Emde Boas de un árbol completo y demuestra que una búsqueda toca O(log_B N) bloques.',
        },
        {
          id: 'mismo-arbol-cuatro-ordenes',
          compromiso:
            'Mide el mismo árbol guardado por niveles, en van Emde Boas, en orden y al azar, y explica el orden de los resultados.',
        },
        {
          id: 'archivo-ordenado-con-huecos',
          compromiso:
            'Mantén un array ordenado con huecos redistribuyendo ventanas por umbrales de densidad y demuestra los O(log² N) movimientos amortizados.',
        },
        {
          id: 'arbol-b-que-no-conoce-la-cache',
          compromiso:
            'Explica cómo el B-Tree de Bender, Demaine y Farach-Colton combina la disposición de van Emde Boas con el archivo con huecos.',
        },
        {
          id: 'matrices-por-recursion',
          compromiso:
            'Transpone y multiplica matrices partiéndolas en cuatro de forma recursiva y explica por qué hace falta un caso base.',
        },
        {
          id: 'plantillas-en-trapecios',
          compromiso:
            'Recorre una plantilla de calor por trapecios del espacio-tiempo y cuenta los fallos frente al recorrido por pasos.',
        },
        {
          id: 'funnelsort',
          compromiso:
            'Describe cómo mezcla un embudo y por qué lazy funnelsort ordena con el número óptimo de transferencias.',
        },
        {
          id: 'arbol-de-van-emde-boas',
          compromiso:
            'Implementa el árbol de van Emde Boas con clústeres y resumen, y demuestra que el sucesor cuesta O(log log u).',
        },
        {
          id: 'tries-x-fast-e-y-fast',
          compromiso:
            'Explica cómo los tries x-fast usan tablas hash por nivel y cómo y-fast baja el espacio a O(n).',
        },
        {
          id: 'arboles-de-fusion',
          compromiso:
            'Explica cómo un árbol de fusión resume claves en bocetos y compara varias a la vez dentro de una palabra.',
        },
        {
          id: 'el-precio-de-no-saber',
          compromiso:
            'Compara la disposición de van Emde Boas con la de Eytzinger y con el S-tree, y explica dónde gana conocer la caché.',
        },
      ],
      prerrequisitos: ['bloques-y-teselas', 'arboles-para-la-cache'],
      dialogaCon: ['ordenar', 'consultas-de-intervalo', 'motor-de-almacenamiento'],
      hitos: ['ms-2002-cache-conscious-and-oblivious'],
      laboratorios: ['lab08'],
      laminas: ['lam-disposicion-van-emde-boas'],
      instrumentos: ['ins-archivo-ordenado', 'ins-arbol-van-emde-boas'],
      rayosx: ['rx-busqueda-en-veb'],
      terminos: [
        'algoritmo-que-no-conoce-la-cache',
        'disposicion-de-van-emde-boas',
        'archivo-ordenado-con-huecos',
        'arbol-de-van-emde-boas',
        'arbol-de-fusion',
      ],
      fuentes: [
        'demaine-2002-cache-oblivious',
        'mit-6851-l07',
        'mit-6851-lec7',
        'mit-6851-lec8',
        'mit-6851-lec9',
        'bender-demaine-2005-cobtree',
        'mit-6172-2018-lec15',
        'slotin-2022-alg-09_cache_oblivious',
        'mit-6046j-2015-lec04',
        'stanford-cs166-2014-xfast',
        'mit-6851-lec12',
      ],
      lecturas: ['frigo-leiserson-prokop-1999-cache-oblivious-ref'],
    }),
  ],
};
