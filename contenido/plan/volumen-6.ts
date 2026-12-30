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
            'Construye funciones hash por división y por multiplicación y dice qué parte de la clave usa cada una.',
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
        'Sabrás mantener equilibrado un árbol de búsqueda de seis maneras distintas (AVL, rojinegro, LLRB, splay, treap y skip list), aumentarlo para contestar preguntas de orden y hacerlo persistente, y verás con mediciones que cada nivel del árbol puede costar un fallo de caché.',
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
            'Mide std::map con mil y con ocho millones de claves y explica el salto de 150 a más de 4000 ciclos por búsqueda.',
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
        'Si cada nivel de un árbol binario puede costar un fallo de caché, ¿cuántas claves conviene meter en cada nodo, y cómo se ordena un array para que buscar en él no espere a la memoria?',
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
            'Explica cómo una ordenación estable usa los tramos ya ordenados y por qué la estabilidad importa al ordenar por varias claves.',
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
            'Traduce problemas reales (dependencias de compilación, enlaces entre páginas web, calles) a grafos dirigidos o no dirigidos, con o sin pesos.',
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
        'Sabrás calcular caminos mínimos con pesos positivos y negativos, guiar la búsqueda hacia el destino con A\\* sin perder la garantía, y calcular el flujo máximo de una red con un corte que demuestra que no se puede pasar más.',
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
        '¿Cómo se responden millones de preguntas del tipo «cuánto suman los elementos del 300 al 9000» mientras los datos no paran de cambiar?',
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
            'Explica cómo Roaring parte los enteros en trozos de 2¹⁶ y por qué cambia de array a mapa de bits en 4096 elementos.',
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
        'Con el mismo algoritmo y los mismos datos, ¿por qué mover cuatro millones de partículas trae cuatro veces menos memoria solo con cambiar cómo se colocan sus campos?',
      promesa:
        'Sabrás contar qué parte de cada línea de caché usa tu programa, reorganizar los datos en SoA, AoSoA o caliente y frío sin cambiar un solo bit del resultado, y usar conjuntos dispersos y handles con generación en lugar de punteros.',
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
            'Separa los campos que se usan en cada paso de los que casi nunca se usan y cuenta la diferencia.',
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
            'Pide páginas enormes con madvise en esta máquina y cuenta cuándo dejan de faltar entradas de la TLB.',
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
            'Lleva las partículas de AoS a caliente y frío y a SoA, comprueba que dan los mismos bits y cuenta lo que mueve cada versión.',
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
      instrumentos: ['ins-lineas-por-disposicion'],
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
        '04-especificacion-2024-wg14-c23-n3220',
        'intel-2026-optimization-manual-vol1',
        'amd-2023-sog-zen4-57647',
        'williams-waterman-patterson-2008-roofline',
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
        '¿Por qué se traen ocho veces menos líneas al transponer una matriz si a cada fila se le añaden dieciséis números que nadie usa, y cuándo sirve de verdad partir el trabajo en teselas que quepan en la caché?',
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
            'Clasifica un fallo como obligatorio, de capacidad o de conflicto y diseña un experimento con el reloj que los separe.',
        },
        {
          id: 'pasos-que-chocan',
          compromiso:
            'Calcula cuántos conjuntos de la L1 y la L2 usa un recorrido con un paso dado y cuenta la diferencia entre 256, 257 y 272.',
        },
        {
          id: 'transponer-una-matriz',
          compromiso:
            'Transpone de forma directa, por teselas y con relleno en cada fila, y explica qué fallos quita cada remedio.',
        },
        {
          id: 'orden-de-los-bucles',
          compromiso:
            'Compara los seis órdenes de bucles de la multiplicación de matrices por fallos de caché, y contrasta la cuenta con los tiempos que midió el MIT.',
        },
        {
          id: 'multiplicar-por-teselas',
          compromiso:
            'Demuestra que las teselas de lado √M bajan los fallos a Θ(n³/(B√M)) y por qué esa cota es óptima.',
        },
        {
          id: 'elegir-el-tamano-de-tesela',
          compromiso:
            'Elige el tamaño de tesela para la L1 y la L2 de esta máquina, comprueba la elección contando fallos y explica por qué dos niveles dan dos parámetros difíciles de ajustar.',
        },
        {
          id: 'de-python-a-avx',
          compromiso: 'Recorre la tabla del MIT de 21 042 segundos a 0,39 y explica qué aporta cada paso.',
        },
        {
          id: 'empaquetar-como-gotoblas',
          compromiso:
            'Explica por qué GotoBLAS copia trozos de las matrices a memoria contigua y cuándo el límite es la TLB.',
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
            'Explica qué significa M = Ω(B²), qué algoritmos la necesitan y si la cumplen las cachés de esta máquina.',
        },
        {
          id: 'disposicion-de-van-emde-boas',
          compromiso:
            'Construye la disposición de van Emde Boas de un árbol completo y demuestra que una búsqueda toca O(log_B N) bloques.',
        },
        {
          id: 'mismo-arbol-cuatro-ordenes',
          compromiso:
            'Cuenta los bloques y los fallos del mismo árbol guardado por niveles, en van Emde Boas, en orden y al azar, y explica los resultados.',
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
      laboratorios: [],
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
    planificar({
      id: 'concurrencia-y-paralelismo',
      titulo: 'Varias cosas a la vez',
      pregunta:
        '¿Qué diferencia hay entre hacer varias cosas a la vez y aparentar que se hacen, y por qué dos hilos que suman diez millones cada uno no llegan a veinte millones?',
      promesa:
        'Sabrás distinguir concurrencia, paralelismo, asincronía y no bloqueo, elegir entre procesos, hilos, tareas, fibras y corutinas sabiendo lo que cuesta cada uno en esta máquina, y reconocer cuándo dos hilos pueden pisarse el trabajo.',
      bloques: ['N'],
      temas: [
        {
          id: 'concurrencia-frente-a-paralelismo',
          compromiso:
            'Explica por qué la concurrencia es una propiedad del problema y el paralelismo de la solución, con ejemplos de las cuatro combinaciones.',
        },
        {
          id: 'asincronia-y-no-bloqueo',
          compromiso:
            'Distingue una llamada asíncrona de una que no bloquea y explica qué hace el programa mientras espera en cada caso.',
        },
        {
          id: 'por-que-hay-varios-nucleos',
          compromiso:
            'Explica con la curva de frecuencia y transistores por qué los procesadores dejaron de acelerar un solo hilo y pasaron a tener varios núcleos.',
        },
        {
          id: 'hilos-hardware',
          compromiso:
            'Explica qué comparten dos hilos hardware del mismo núcleo en esta máquina y mide cómo afecta a la comunicación entre ellos.',
        },
        {
          id: 'sumas-perdidas',
          compromiso:
            'Reproduce sin carrera de datos el contador que pierde sumas y explica con los entrelazados por qué se pierde casi la mitad.',
        },
        {
          id: 'crear-un-hilo',
          compromiso: 'Mide cuánto cuesta crear y esperar un hilo y explica por qué se reutilizan en grupos.',
        },
        {
          id: 'thread-y-jthread',
          compromiso:
            'Usa std::thread y std::jthread, explica qué pasa si no se espera a un hilo y cómo pide parar un stop_token.',
        },
        {
          id: 'tareas-y-futuros',
          compromiso:
            'Lanza tareas con std::async y recoge su resultado con futuros, y explica cuándo una tarea no es un hilo nuevo.',
        },
        {
          id: 'fibras',
          compromiso:
            'Explica cómo un motor de videojuegos reparte su trabajo en fibras con pila propia que se ceden el turno sin pasar por el núcleo del sistema operativo.',
        },
        {
          id: 'corutinas-sin-pila',
          compromiso:
            'Explica qué guarda una corutina de C++ al suspenderse y mide cuánto cuesta reanudarla frente a un hilo.',
        },
        {
          id: 'bucle-de-eventos',
          compromiso:
            'Escribe un servidor con un bucle de eventos y explica qué pasa si un manejador bloquea.',
        },
        {
          id: 'procesos-que-se-comunican',
          compromiso:
            'Explica la propuesta de Hoare de componer procesos que solo se comunican por mensajes y su herencia en los canales.',
        },
        {
          id: 'plataformas-de-concurrencia',
          compromiso:
            'Compara pthreads, OpenMP, TBB y Cilk por cómo expresan el trabajo paralelo y quién reparte las tareas.',
        },
        {
          id: 'cambiar-de-hilo',
          compromiso:
            'Mide una ida y vuelta entre dos hilos en el mismo núcleo, en dos núcleos y en dos hilos hardware, y explica las tres cifras.',
        },
      ],
      prerrequisitos: ['hilos', 'coherencia'],
      dialogaCon: [
        'corutinas-en-cpp',
        'corutinas',
        'planificacion',
        'robo-de-trabajo',
        'patrones-de-concurrencia',
      ],
      laboratorios: ['lab09'],
      laminas: ['lam-unidades-de-ejecucion'],
      rayosx: ['rx-contador-sin-proteger'],
      terminos: ['concurrencia', 'paralelismo', 'asincronia-y-no-bloqueo', 'hilo-hardware', 'tarea', 'fibra'],
      fuentes: [
        'acar-blelloch-2022-cmu15210',
        '03-libro-2023-ostep-26-threads-intro',
        '03-libro-2023-ostep-27-threads-api',
        'ostep-2023-ch33',
        'mit-6172-2018-lec06',
        'hoare-1978-csp',
        'wg21-2019-p0660r10-jthread',
        'wg21-2018-n4775-coroutines',
        '10-2023-bos-basics',
        '15_pap_2015_gyrling_parallelizing_naughty_dog_engine_fibers',
      ],
      lecturas: ['williams-2019-cpp-concurrency-ref'],
    }),
    planificar({
      id: 'exclusion-mutua',
      titulo: 'Uno cada vez',
      pregunta:
        '¿Cómo consiguen dos hilos no estar a la vez en la misma sección crítica si solo pueden leer y escribir variables compartidas, y por qué la solución de libro falla en este procesador?',
      promesa:
        'Sabrás plantear el problema de la exclusión mutua con sus tres exigencias, razonar por qué fallan los intentos sencillos, demostrar Dekker, Peterson y la panadería de Lamport, ver fallar a Peterson en esta máquina y arreglarlo, y usar las instrucciones indivisibles que de verdad sostienen los cerrojos.',
      bloques: ['N'],
      temas: [
        {
          id: 'el-problema-de-la-seccion-critica',
          compromiso:
            'Plantea el problema de Dijkstra con dos procesos cíclicos, variables comunes y lecturas y escrituras indivisibles.',
        },
        {
          id: 'tres-exigencias',
          compromiso:
            'Explica exclusión, progreso y espera acotada como propiedades de seguridad y de vivacidad, y por qué un proceso parado fuera de su sección no puede bloquear al otro.',
        },
        {
          id: 'turno-estricto',
          compromiso: 'Demuestra que el turno alternado da exclusión y explica por qué Dijkstra lo rechaza.',
        },
        {
          id: 'dos-banderas',
          compromiso:
            'Encuentra los entrelazados que meten a los dos dentro o los dejan esperando para siempre según el orden de las banderas.',
        },
        {
          id: 'algoritmo-de-dekker',
          compromiso:
            'Explica cómo Dekker combina banderas y turno, y demuestra que cumple las tres exigencias.',
        },
        {
          id: 'algoritmo-de-peterson',
          compromiso:
            'Demuestra Peterson con un invariante y señala qué orden de lecturas y escrituras da por hecho la demostración.',
        },
        {
          id: 'panaderia-de-lamport',
          compromiso:
            'Explica cómo la panadería reparte números entre N procesos y por qué sigue siendo correcta con lecturas que se solapan con escrituras.',
        },
        {
          id: 'exclusion-rapida',
          compromiso:
            'Explica la idea del algoritmo rápido de Lamport, que entra con siete accesos a memoria cuando nadie compite.',
        },
        {
          id: 'peterson-en-esta-maquina',
          compromiso:
            'Mide cuántas sumas se pierden con Peterson en release y acquire y comprueba que con seq_cst o una valla no se pierde ninguna.',
        },
        {
          id: 'el-bufer-de-escritura',
          compromiso:
            'Explica cómo el búfer de escritura deja que la lectura de una bandera adelante a la escritura de la propia.',
        },
        {
          id: 'una-prueba-que-pasa',
          compromiso:
            'Calcula cuántas iteraciones hacen falta para ver un fallo tan raro como el medido y explica por qué se comprueban los algoritmos enumerando entrelazados.',
        },
        {
          id: 'lo-minimo-que-cuesta',
          compromiso:
            'Explica las dos cotas inferiores, espacio proporcional al número de hilos con solo cargas y almacenamientos, y una operación cara en una máquina moderna, y por qué justifican las instrucciones especiales.',
        },
        {
          id: 'instrucciones-indivisibles',
          compromiso:
            'Describe intercambio, comparar e intercambiar, LL/SC y sumar y devolver, y lo que hace el procesador para que sean indivisibles.',
        },
        {
          id: 'el-primer-cerrojo',
          compromiso:
            'Escribe un cerrojo giratorio con un intercambio atómico y compáralo con Peterson y la panadería en código y en coste.',
        },
      ],
      prerrequisitos: ['concurrencia-y-paralelismo', 'orden-de-la-memoria'],
      dialogaCon: ['cerrojos', 'modelos-de-memoria-reales', 'interrupciones'],
      hitos: ['ms-1965-dijkstra-lamport-mutual-exclusion'],
      laboratorios: ['lab09'],
      laminas: ['lam-intentos-de-exclusion'],
      instrumentos: ['ins-panaderia'],
      rayosx: ['rx-peterson-xchg'],
      terminos: [
        'exclusion-mutua',
        'condicion-de-carrera',
        'espera-acotada',
        'algoritmo-de-peterson',
        'algoritmo-de-la-panaderia',
        'lectura-modificacion-escritura',
        'comparar-e-intercambiar',
      ],
      fuentes: [
        'dijkstra-1965-ewd123',
        'lamport-1977-proving',
        'lamport-1974-bakery',
        'lamport-1987-fast-mutex',
        '03-libro-2023-ostep-28-threads-locks',
        'mit-6172-2018-lec17',
      ],
      lecturas: ['herlihy-2020-art-multiprocessor-ref'],
    }),
    planificar({
      id: 'cerrojos',
      titulo: 'Cerrojos de verdad',
      pregunta:
        '¿Por qué hay tantos cerrojos distintos si todos hacen lo mismo, y cuál conviene cuando compiten dos hilos, ocho o más hilos que núcleos?',
      promesa:
        'Sabrás construir cerrojos giratorios de intercambio, de tiquetes y MCS, un mutex sobre futex como el de Drepper, medir lo que cuesta cada uno con y sin competencia en esta máquina, y decidir cuánto girar antes de dormir.',
      bloques: ['N'],
      temas: [
        {
          id: 'lo-que-se-pide-a-un-cerrojo',
          compromiso:
            'Enumera lo que se mide en un cerrojo: coste sin competencia, rendimiento con competencia, reparto entre hilos y espacio, y mide los seis cerrojos sin competencia.',
        },
        {
          id: 'cerrojo-de-intercambio',
          compromiso:
            'Escribe el cerrojo de intercambio atómico y explica con la coherencia de caché por qué se degrada al sumar hilos.',
        },
        {
          id: 'leer-antes-de-intercambiar',
          compromiso:
            'Explica por qué girar solo leyendo y usar pause reduce el tráfico de coherencia, y mide la mejora.',
        },
        {
          id: 'esperar-con-retroceso',
          compromiso: 'Añade espera exponencial a un cerrojo giratorio y explica qué gana y qué pierde.',
        },
        {
          id: 'cerrojo-de-tiquetes',
          compromiso:
            'Construye un cerrojo de tiquetes con sumar y devolver, comprueba que reparte por orden de llegada y explica por qué se hunde si el sistema duerme a un hilo de la cola.',
        },
        {
          id: 'cerrojo-mcs',
          compromiso:
            'Construye el cerrojo MCS con un nodo por hilo y explica por qué cada hilo gira sobre su propia variable.',
        },
        {
          id: 'girar-o-dormir',
          compromiso:
            'Compara cerrojos que giran y que ceden el procesador y mide qué pasa con más hilos que núcleos.',
        },
        {
          id: 'cuanto-girar',
          compromiso:
            'Demuestra que girar lo que cuesta un cambio de contexto y luego dormir nunca tarda más del doble de lo óptimo.',
        },
        {
          id: 'futex',
          compromiso:
            'Explica qué hacen FUTEX_WAIT y FUTEX_WAKE y por qué la espera solo duerme si la palabra sigue teniendo el valor esperado.',
        },
        {
          id: 'el-mutex-de-drepper',
          compromiso:
            'Sigue las tres versiones del mutex de Drepper y explica qué problema arregla el estado «ocupado con esperas».',
        },
        {
          id: 'std-mutex-por-dentro',
          compromiso:
            'Explica qué hace std::mutex en glibc al entrar, al competir y al salir, y compáralo con el mutex de Drepper en las mediciones.',
        },
        {
          id: 'justicia-frente-a-rendimiento',
          compromiso:
            'Mide cuánto entra el hilo que menos entra con cada cerrojo y explica por qué los más justos no son los más rápidos.',
        },
        {
          id: 'cerrojos-en-rust',
          compromiso:
            'Construye en Rust un cerrojo giratorio que guarda el dato y lo entrega con un guardián, y explica qué garantiza el tipo.',
        },
        {
          id: 'cuanto-proteger',
          compromiso:
            'Compara un cerrojo para toda una estructura con un cerrojo por trozo, el contador aproximado y el cerrojo de nodo en nodo, y explica cuándo partir compensa.',
        },
      ],
      prerrequisitos: ['exclusion-mutua'],
      dialogaCon: ['planificacion', 'llamadas-al-sistema', 'mutabilidad-interior'],
      hitos: ['ms-2011-futexes-tricky'],
      laboratorios: ['lab09'],
      laminas: ['lam-cola-mcs'],
      instrumentos: ['ins-estados-del-futex'],
      rayosx: ['rx-cerrojo-de-intercambio'],
      terminos: [
        'cerrojo',
        'mutex',
        'cerrojo-giratorio',
        'cerrojo-de-tiquetes',
        'cerrojo-mcs',
        'futex',
        'cerrojo-en-dos-fases',
      ],
      fuentes: [
        '03-libro-2023-ostep-28-threads-locks',
        'mellor-crummey-scott-1991-mcs',
        '03-paper-2011-drepper-futex-2011',
        'linux-2026-man7-futex',
        '10-2023-bos-building-spinlock',
        '10-2023-bos-building-locks',
        '10-2023-bos-os-primitives',
        'mit-6172-2018-lec16',
        'ostep-2023-ch29',
      ],
    }),
    planificar({
      id: 'esperar-y-avisar',
      titulo: 'Esperar y avisar',
      pregunta:
        '¿Cómo espera un hilo a que otro termine algo sin gastar un núcleo dando vueltas, y por qué un aviso puede perderse?',
      promesa:
        'Sabrás usar variables de condición sin despertares perdidos, semáforos, monitores, barreras y esperas sobre un atómico, contar cuándo se duerme un hilo y cuánto procesador gasta quien espera, y elegir entre un mutex, un cerrojo de lectores y escritores y un seqlock para datos que casi solo se leen.',
      bloques: ['N'],
      temas: [
        {
          id: 'cuatro-formas-de-esperar',
          compromiso:
            'Compara esperar girando, con un semáforo, sobre un atómico y con una variable de condición, y cuenta cuánto procesador gasta quien espera y cuántas veces se duerme.',
        },
        {
          id: 'variables-de-condicion',
          compromiso:
            'Explica qué hace wait con el cerrojo al dormir y al despertar, y por qué la variable de condición no guarda el aviso.',
        },
        {
          id: 'mientras-y-no-si',
          compromiso:
            'Explica la semántica de Mesa y los despertares espurios, y por qué la espera se escribe siempre en un bucle con predicado.',
        },
        {
          id: 'despertar-perdido',
          compromiso:
            'Encuentra el entrelazado que deja a un hilo dormido para siempre cuando se avisa sin cerrojo o sin predicado.',
        },
        {
          id: 'productor-y-consumidor',
          compromiso:
            'Construye un búfer acotado con dos variables de condición y explica por qué con una sola puede bloquearse.',
        },
        {
          id: 'semaforos',
          compromiso:
            'Define P y V como Dijkstra, explica por qué V tiene que ser indivisible y usa un semáforo como cerrojo y como contador de huecos.',
        },
        {
          id: 'patrones-con-semaforos',
          compromiso: 'Resuelve con semáforos la cita entre dos hilos, el multiplex y el torniquete.',
        },
        {
          id: 'monitores',
          compromiso:
            'Explica el monitor como objeto cuyos métodos se ejecutan de uno en uno y compara las semánticas de Hoare y de Mesa.',
        },
        {
          id: 'barreras-y-latches',
          compromiso:
            'Usa latch y barrier de C++20 y construye una barrera reutilizable con un mutex y una variable de condición.',
        },
        {
          id: 'esperar-sobre-un-atomico',
          compromiso:
            'Explica atomic::wait y notify, su relación con el futex y por qué la espera puede volver sin aviso.',
        },
        {
          id: 'lectores-y-escritores',
          compromiso:
            'Construye un cerrojo de lectores y escritores, explica cómo puede dejar sin turno al escritor y cuándo no gana nada frente a un mutex.',
        },
        {
          id: 'seqlock',
          compromiso:
            'Construye un seqlock correcto en C++, comprueba que no da por buena ninguna lectura a medias y compara lo que cuesta leer con él y con un cerrojo.',
        },
        {
          id: 'lo-que-cuesta-despertar',
          compromiso:
            'Explica con las mediciones por qué las bibliotecas giran un rato antes de dormir y cuándo eso sale caro.',
        },
      ],
      prerrequisitos: ['cerrojos'],
      dialogaCon: ['planificacion', 'patrones-de-concurrencia', 'robo-de-trabajo'],
      laboratorios: ['lab09'],
      laminas: ['lam-cuatro-formas-de-esperar'],
      instrumentos: ['ins-bufer-acotado', 'ins-seqlock'],
      rayosx: ['rx-seqlock-lector'],
      terminos: [
        'variable-de-condicion',
        'despertar-espurio',
        'despertar-perdido',
        'semaforo',
        'monitor',
        'barrera-de-hilos',
        'cerrojo-de-lectores-y-escritores',
        'seqlock',
      ],
      fuentes: [
        '03-libro-2023-ostep-30-threads-cv',
        '03-libro-2023-ostep-31-threads-sema',
        'dijkstra-1965-ewd123',
        'downey-2016-semaphores',
        'wg21-2019-p1135r6-sync',
        '10-2023-bos-building-locks',
        'mckenney-2026-perfbook',
        '16_pap_1999_schmidt_monitor_object_pattern',
      ],
    }),
    planificar({
      id: 'ocurre-antes',
      titulo: 'El modelo de memoria I: ocurre antes',
      pregunta:
        '¿Qué valores puede leer un hilo de una variable que otro escribe, y por qué el compilador puede borrar un bucle que espera una bandera?',
      promesa:
        'Sabrás qué es la consistencia secuencial, por qué ni el compilador ni el procesador la dan gratis, construir la relación ocurre antes, reconocer una carrera de datos como la define el estándar, y usar el contrato «sin carreras, consistencia secuencial» para razonar sobre programas reales.',
      bloques: ['N'],
      temas: [
        {
          id: 'consistencia-secuencial',
          compromiso:
            'Define la consistencia secuencial como Lamport y razona con ella sobre el paso de mensaje y el patrón de búfer de escritura.',
        },
        {
          id: 'el-compilador-reordena',
          compromiso:
            'Muestra con el código de GCC cómo un bucle que espera una bandera normal desaparece y explica qué regla del estándar lo permite.',
        },
        {
          id: 'escrituras-inventadas',
          compromiso:
            'Muestra la escritura incondicional que introduce -fallow-store-data-races y explica por qué el estándar la prohíbe por defecto.',
        },
        {
          id: 'hilos-como-biblioteca',
          compromiso:
            'Explica el argumento de Boehm de que los hilos no se pueden añadir a un lenguaje solo con una biblioteca.',
        },
        {
          id: 'orden-parcial-de-lamport',
          compromiso:
            'Explica la relación ocurrió antes de Lamport entre eventos de procesos que se mandan mensajes y por qué es un orden parcial, que es lo que hereda el modelo de memoria.',
        },
        {
          id: 'secuenciado-y-sincroniza',
          compromiso:
            'Construye ocurre antes a partir de secuenciado antes y sincroniza con en un programa de dos hilos.',
        },
        {
          id: 'carrera-de-datos',
          compromiso:
            'Aplica la definición del estándar de carrera de datos a ejemplos y distingue carrera de datos de condición de carrera.',
        },
        {
          id: 'posiciones-de-memoria',
          compromiso:
            'Explica qué es una posición de memoria en C++ y por qué dos campos de bits contiguos pueden provocar una carrera.',
        },
        {
          id: 'sin-carreras-consistencia-secuencial',
          compromiso:
            'Explica el contrato DRF-SC desde DRF0 hasta Java y C++, y qué se compromete a dar el sistema a cambio.',
        },
        {
          id: 'no-hay-carreras-benignas',
          compromiso:
            'Explica con los ejemplos de Boehm por qué una carrera que parece inofensiva en código fuente puede romperse al compilar.',
        },
        {
          id: 'el-modelo-de-java',
          compromiso:
            'Explica las acciones de sincronización de Java, su orden total y qué garantiza volatile frente a C++.',
        },
        {
          id: 'un-modelo-con-matematicas',
          compromiso:
            'Explica qué aportó formalizar el modelo de C++ y cómo una herramienta enumera las ejecuciones permitidas de un programa pequeño.',
        },
        {
          id: 'detectar-carreras',
          compromiso:
            'Usa ThreadSanitizer para encontrar una carrera de paso de mensaje y explica qué relación comprueba y qué carreras no puede ver.',
        },
      ],
      prerrequisitos: ['exclusion-mutua'],
      dialogaCon: ['acquire-y-release', 'relojes-logicos', 'lo-que-hace-el-compilador'],
      hitos: ['ms-1979-lamport-happens-before-sc', 'ms-2008-memory-models-jmm-cpp11-arm-lkmm'],
      hiperaristas: ['he-concurrency-and-memory-models', 'he-causal-evolutionary-spine-1936-2026'],
      laboratorios: ['lab09'],
      laminas: ['lam-grafo-ocurre-antes'],
      rayosx: ['rx-bucle-que-desaparece'],
      terminos: ['ocurre-antes', 'sincroniza-con', 'carrera-de-datos', 'posicion-de-memoria', 'drf-sc'],
      fuentes: [
        'lamport-1979-sequential-consistency',
        'lamport-1978-time-clocks',
        'boehm-2005-slides',
        'boehm-2008-threadsintro',
        'adve-hill-1990-weak-ordering-drf0',
        'boehm-adve-2008-pldi',
        'adve-boehm-2010-cacm',
        'adve-boehm-2010-tutorial',
        'boehm-2011-benign-races',
        '09-2005-manson-pugh-adve-the-java-memory-model',
        'batty-2011-mathematizing',
        '07-spec-2026-wg21-cpp26-n5050',
        '04-especificacion-2025-gcc-optimize-strict-aliasing',
        '06-2026-clang-thread-sanitizer',
      ],
      lecturas: ['boehm-2005-threads-library-ref'],
    }),
    planificar({
      id: 'acquire-y-release',
      titulo: 'El modelo de memoria II: acquire, release y compañía',
      pregunta:
        '¿Qué garantiza cada orden de memoria de un atómico, cuánto cuesta en esta máquina y cuándo basta con uno más barato que seq_cst?',
      promesa:
        'Sabrás qué da cada orden de memoria de C++ y Rust, construir paso de mensaje con release y acquire, explicar por qué solo seq_cst prohíbe el resultado de la prueba de búfer de escritura, usar vallas y secuencias de liberación, y medir lo que cuesta cada orden en x86.',
      bloques: ['N'],
      temas: [
        {
          id: 'operaciones-atomicas',
          compromiso:
            'Usa load, store, exchange, fetch_add y compare_exchange y explica qué hace indivisible cada una.',
        },
        {
          id: 'orden-de-modificacion',
          compromiso:
            'Explica el orden de modificación de cada variable atómica y qué lecturas prohíbe aunque todo sea relaxed.',
        },
        {
          id: 'cuando-basta-relaxed',
          compromiso:
            'Identifica los usos en los que relaxed basta, como contadores y estadísticas, y el primer caso en el que deja de bastar.',
        },
        {
          id: 'release-y-acquire',
          compromiso:
            'Explica cómo una lectura acquire que lee de una escritura release crea la arista sincroniza con.',
        },
        {
          id: 'paso-de-mensaje',
          compromiso:
            'Construye el paso de un dato con una bandera release y acquire y demuestra que el lector que ve la bandera ve el dato.',
        },
        {
          id: 'secuencias-de-liberacion',
          compromiso:
            'Define una secuencia de liberación, explica por qué las operaciones de lectura, modificación y escritura la continúan y cómo cambió su definición desde C++11.',
        },
        {
          id: 'consume',
          compromiso:
            'Explica qué prometía consume, por qué los compiladores lo tratan como acquire y en qué estado está en C++26 y en Rust.',
        },
        {
          id: 'seq-cst-y-el-orden-total',
          compromiso:
            'Explica el orden total de las operaciones seq_cst y mide que solo él prohíbe el resultado de la prueba de búfer de escritura en esta máquina.',
        },
        {
          id: 'vallas',
          compromiso:
            'Explica cómo sincronizan las vallas con operaciones relaxed y cuándo una valla sale más barata que marcar cada operación.',
        },
        {
          id: 'valores-de-la-nada',
          compromiso:
            'Explica el problema de los valores que salen de la nada con relaxed y lo que dice el estándar sobre ellos.',
        },
        {
          id: 'reparar-seq-cst',
          compromiso:
            'Explica qué fallo encontró RC11 en la definición de seq_cst y por qué afectaba a la compilación para Power.',
        },
        {
          id: 'lo-que-cuesta-cada-orden',
          compromiso:
            'Mide en ciclos las cargas, almacenamientos y operaciones atómicas de cada orden en esta máquina y explica las cifras con las instrucciones generadas.',
        },
        {
          id: 'contar-referencias-con-atomicos',
          compromiso:
            'Construye un contador de referencias atómico con decremento release y valla acquire solo en el último, como el Arc de Rust.',
        },
        {
          id: 'elegir-un-orden',
          compromiso:
            'Aplica una regla práctica para elegir orden, empezando por seq_cst y bajando solo con una demostración y una medición.',
        },
      ],
      prerrequisitos: ['ocurre-antes'],
      dialogaCon: ['modelos-de-memoria-reales', 'sin-cerrojos', 'mutabilidad-interior'],
      hiperaristas: ['he-concurrency-and-memory-models'],
      laboratorios: ['lab09'],
      laminas: ['lam-ordenes-de-memoria'],
      instrumentos: ['ins-secuencia-de-liberacion'],
      rayosx: ['rx-orden-a-instruccion'],
      terminos: [
        'operacion-atomica',
        'orden-de-memoria',
        'orden-de-modificacion',
        'relaxed',
        'release-y-acquire',
        'secuencia-de-liberacion',
        'valla-de-memoria',
        'valor-de-la-nada',
      ],
      fuentes: [
        '10-2023-bos-atomics',
        '10-2023-bos-memory-ordering',
        '10-2023-bos-building-arc',
        '07-spec-2026-wg21-cpp26-n5050',
        'batty-2011-mathematizing',
        'lahav-2017-repairing-sc',
        'cambridge-2016-cpp11-mappings',
      ],
    }),
    planificar({
      id: 'modelos-de-memoria-reales',
      titulo: 'Del modelo al silicio',
      pregunta:
        '¿Qué reordenaciones hace de verdad este procesador, cuáles hacen ARM, POWER y RISC-V, y en qué instrucciones se convierte cada orden de memoria de C++?',
      promesa:
        'Sabrás describir x86-TSO como máquina abstracta, comprobar con pruebas litmus lo que esta máquina permite y lo que no, leer cómo se traduce cada orden de memoria a cuatro arquitecturas, y explicar qué cambió en ARMv8 y qué añaden el núcleo de Linux y las GPU.',
      bloques: ['N'],
      temas: [
        {
          id: 'de-la-norma-a-la-instruccion',
          compromiso:
            'Lee la tabla de traducción de cada operación atómica a x86 y AArch64 y explica por qué la mayoría no necesita ninguna instrucción especial en x86.',
        },
        {
          id: 'x86-tso',
          compromiso:
            'Describe la máquina abstracta de x86-TSO con un búfer FIFO por hilo y explica con ella qué pruebas litmus permite.',
        },
        {
          id: 'lo-que-x86-no-reordena',
          compromiso:
            'Comprueba en esta máquina que el paso de mensaje, la carga y almacenamiento cruzados e IRIW no fallan nunca, y que las pruebas no eran vacías.',
        },
        {
          id: 'vaciar-el-bufer',
          compromiso:
            'Mide MFENCE, XCHG y una operación con LOCK sobre la pila y explica por qué los compiladores usan la tercera para la valla seq_cst.',
        },
        {
          id: 'como-se-hace-una-prueba-litmus',
          compromiso:
            'Diseña una prueba litmus con variables nuevas por iteración, salida sincronizada y recuento de resultados parciales, y explica qué puede y qué no puede demostrar.',
        },
        {
          id: 'power-y-el-arm-antiguo',
          compromiso:
            'Explica por qué POWER permite que dos lectores vean dos escrituras independientes en órdenes opuestos.',
        },
        {
          id: 'multicopia-atomico',
          compromiso: 'Define la atomicidad multicopia y explica por qué ARMv8 se revisó para tenerla.',
        },
        {
          id: 'instrucciones-de-arm',
          compromiso:
            'Explica qué hacen LDAR, STLR, LDAXR, STLXR y DMB y cómo cubren los órdenes de C++ y Rust.',
        },
        {
          id: 'risc-v-y-power-en-instrucciones',
          compromiso:
            'Lee las vallas que emite el compilador para RISC-V y POWER en cada orden y compáralas con las de ARM.',
        },
        {
          id: 'dependencias',
          compromiso:
            'Explica qué son las dependencias de dirección, de datos y de control y por qué algunos procesadores las usan para ordenar.',
        },
        {
          id: 'el-modelo-del-nucleo-de-linux',
          compromiso:
            'Explica READ_ONCE, WRITE_ONCE y las barreras del núcleo de Linux y en qué difieren de los atómicos de C11.',
        },
        {
          id: 'memoria-de-las-gpu',
          compromiso:
            'Explica la sincronización por ámbitos de las GPU y en qué se aparta el modelo de PTX de los de CPU (desarrollado a fondo en modelo-de-memoria-de-gpu).',
        },
        {
          id: 'atomicos-de-rust-en-el-silicio',
          compromiso: 'Sigue un programa de Rust con atómicos hasta las instrucciones de x86-64 y de ARM64.',
        },
      ],
      prerrequisitos: ['acquire-y-release'],
      dialogaCon: ['orden-de-la-memoria', 'coherencia', 'sin-cerrojos', 'modelo-de-memoria-de-gpu'],
      hitos: ['ms-2023-rust-atomics-and-locks-concurrency'],
      hiperaristas: ['he-concurrency-and-memory-models'],
      laboratorios: ['lab09', 'lab02'],
      laminas: ['lam-maquina-x86-tso'],
      rayosx: ['rx-una-operacion-cuatro-procesadores'],
      terminos: ['x86-tso', 'atomicidad-multicopia', 'iriw', 'dependencia-de-direccion'],
      fuentes: [
        'sewell-2010-x86tso',
        'sarkar-sewell-2011-power',
        'pulte-sewell-2018-armv8',
        'cambridge-2016-cpp11-mappings',
        '10-2023-bos-hardware',
        'agner-fog-2025-instruction-tables',
        'linux-2026-lkmm-explanation',
        '12-linux-2026-memory-barriers',
        'wg21-2023-p0124r8',
        '17-2015-alglave-gpu-concurrency-weak-behaviours-asplos',
        '17-2019-lustig-formal-analysis-ptx-memory-model-asplos',
      ],
    }),
    planificar({
      id: 'patologias-concurrentes',
      titulo: 'Patologías',
      pregunta:
        '¿Por qué un programa concurrente correcto puede colgarse, no avanzar nunca o ir cien veces más despacio de lo esperado, y cómo se nota cada caso?',
      promesa:
        'Sabrás provocar, reconocer y curar el interbloqueo, el bloqueo vivo, la inanición, los convoyes, el falso compartir y el exceso de hilos, medir cada uno en esta máquina y clasificar los errores concurrentes que no bloquean.',
      bloques: ['N'],
      temas: [
        {
          id: 'interbloqueo',
          compromiso:
            'Provoca un interbloqueo con dos cerrojos en órdenes opuestos y explícalo con un grafo de espera.',
        },
        {
          id: 'cuatro-condiciones',
          compromiso:
            'Enuncia las cuatro condiciones de Coffman y cura un interbloqueo rompiendo cada una por separado.',
        },
        {
          id: 'orden-de-los-cerrojos',
          compromiso:
            'Aplica jerarquías de cerrojos y std::scoped_lock y explica qué hace scoped_lock para no bloquearse.',
        },
        {
          id: 'filosofos',
          compromiso:
            'Resuelve los filósofos de Dijkstra y Hoare con varias estrategias y comprueba cuáles evitan también la inanición.',
        },
        {
          id: 'detectar-el-orden-invertido',
          compromiso:
            'Usa ThreadSanitizer para encontrar una inversión del orden de los cerrojos en una ejecución que no llegó a bloquearse.',
        },
        {
          id: 'bloqueo-vivo',
          compromiso:
            'Provoca un bloqueo vivo con dos hilos que ceden a la vez y cúralo rompiendo la simetría.',
        },
        {
          id: 'inanicion',
          compromiso:
            'Explica cómo un cerrojo injusto deja a un hilo sin entrar y mídelo con el reparto de entradas por hilo.',
        },
        {
          id: 'convoyes',
          compromiso:
            'Explica cómo se forma un convoy de cerrojo con el caso del robo de trabajo de MIT-Cilk.',
        },
        {
          id: 'falso-compartir-en-la-practica',
          compromiso:
            'Mide contadores por hilo en la misma línea y en líneas separadas y cura el problema con alignas.',
        },
        {
          id: 'demasiados-hilos',
          compromiso:
            'Mide una barrera que gira con más hilos que CPU frente a una que duerme y explica la diferencia.',
        },
        {
          id: 'violaciones-de-atomicidad-y-de-orden',
          compromiso:
            'Reconoce los dos tipos de error concurrente sin bloqueo del estudio de Lu y propón la cura de cada uno.',
        },
        {
          id: 'numa',
          compromiso:
            'Explica qué cambia en una máquina con varios nodos de memoria y por qué en esta, con un solo nodo, no se puede medir.',
        },
        {
          id: 'como-se-diagnostica',
          compromiso:
            'Arma una lista de comprobación para un programa que se cuelga o se arrastra, usando volcados de pilas, ThreadSanitizer y mediciones sin contadores de rendimiento.',
        },
      ],
      prerrequisitos: ['esperar-y-avisar'],
      dialogaCon: ['coherencia', 'tiempo-real', 'mover-datos'],
      laboratorios: ['lab02'],
      laminas: ['lam-grafo-de-espera'],
      instrumentos: ['ins-filosofos'],
      rayosx: ['rx-contadores-en-una-linea'],
      terminos: [
        'interbloqueo',
        'bloqueo-vivo',
        'inanicion',
        'convoy-de-cerrojo',
        'grafo-de-espera',
        'exceso-de-hilos',
      ],
      fuentes: [
        '03-libro-2023-ostep-32-threads-bugs',
        'mit-6172-2018-lec16',
        'mckenney-2026-perfbook',
        '06-2026-clang-thread-sanitizer',
      ],
    }),
    planificar({
      id: 'robo-de-trabajo',
      titulo: 'Repartir tareas',
      pregunta:
        '¿Cómo se reparte entre ocho núcleos un trabajo que no se sabe dividir en partes iguales, y cuánto más rápido puede ir como mucho?',
      promesa:
        'Sabrás medir un programa paralelo por su trabajo y su profundidad, acotar su tiempo con el teorema del planificador voraz, construir un planificador de robo de trabajo con la cola de Chase y Lev, medir sus aceleraciones y robos en esta máquina, y reconocer lo mismo en std::execution.',
      bloques: ['N'],
      temas: [
        {
          id: 'trabajo-y-profundidad',
          compromiso:
            'Calcula el trabajo y la profundidad de un grafo de tareas y deduce de ellos las dos leyes y el paralelismo.',
        },
        {
          id: 'componer-trabajo-y-profundidad',
          compromiso:
            'Calcula trabajo y profundidad de composiciones en serie y en paralelo, de bucles paralelos y de algoritmos recursivos.',
        },
        {
          id: 'planificador-voraz',
          compromiso:
            'Demuestra que un planificador voraz tarda como mucho T₁/P + T∞ y que eso nunca es más del doble del óptimo.',
        },
        {
          id: 'repartir-a-mano',
          compromiso:
            'Reparte un trabajo desequilibrado en trozos fijos entre hilos y mide cuánto tiempo pasan esperando.',
        },
        {
          id: 'colas-de-dos-extremos',
          compromiso:
            'Explica por qué cada trabajador usa su cola como pila por abajo y deja robar por arriba.',
        },
        {
          id: 'la-cola-de-chase-y-lev',
          compromiso:
            'Implementa la cola de Chase y Lev en C++ con los órdenes de memoria de la versión C11 y explica la carrera por el último elemento.',
        },
        {
          id: 'cuanto-roba-el-que-roba',
          compromiso:
            'Explica por qué el tiempo esperado es T₁/P + O(T∞) y comprueba en esta máquina que los robos son pocos.',
        },
        {
          id: 'primero-el-trabajo',
          compromiso:
            'Aplica el principio de abaratar el camino sin robo a costa del robo y mide el coste de crear una tarea.',
        },
        {
          id: 'el-tamano-de-la-tarea',
          compromiso:
            'Mide cómo cambia la aceleración con el umbral por debajo del cual se trabaja en serie.',
        },
        {
          id: 'carreras-de-determinacion',
          compromiso:
            'Reconoce una carrera de determinación entre tareas hermanas y explica cómo la detecta una herramienta como Cilksan.',
        },
        {
          id: 'pila-de-cactus',
          compromiso:
            'Explica cómo se reparten las pilas entre tareas y por qué el espacio con P trabajadores está acotado por P veces el de la ejecución en serie.',
        },
        {
          id: 'std-execution',
          compromiso:
            'Describe los emisores y receptores de std::execution y cómo expresan el mismo reparto de tareas.',
        },
      ],
      prerrequisitos: ['concurrencia-y-paralelismo', 'acquire-y-release'],
      dialogaCon: ['grafos', 'ordenar', 'futuros-y-pin', 'corutinas-en-cpp'],
      hitos: ['ms-2005-work-stealing-deques'],
      laminas: ['lam-colas-de-robo'],
      instrumentos: ['ins-planificador-voraz'],
      rayosx: ['rx-sacar-de-la-cola'],
      terminos: [
        'trabajo-y-profundidad',
        'paralelismo-de-un-programa',
        'planificador-voraz',
        'robo-de-trabajo',
        'cola-de-dos-extremos',
        'carrera-de-determinacion',
      ],
      fuentes: [
        'mit-6172-2018-lec07',
        'mit-6172-2018-lec08',
        'mit-6172-2018-lec13',
        'chase-lev-2005-work-stealing',
        'le-2013-work-stealing-weak-mm',
        'acar-blelloch-2022-cmu15210',
        '08-paper-2024-dominiak-p2300r10-std-execution',
      ],
      lecturas: ['blumofe-leiserson-1999-work-stealing-ref'],
    }),
    planificar({
      id: 'sin-cerrojos',
      titulo: 'Sin cerrojos',
      pregunta:
        '¿Se puede compartir una estructura entre hilos sin cerrojos para que un hilo parado no pare a los demás, y es eso más rápido?',
      promesa:
        'Sabrás distinguir las garantías de progreso, comprobar si una estructura concurrente es linealizable, explicar por qué hace falta comparar e intercambiar, construir la pila de Treiber, la cola de Michael y Scott, la lista de Harris y una cola en anillo, provocar y curar el problema ABA, y medir cuándo una estructura sin cerrojos pierde contra un mutex.',
      bloques: ['N'],
      temas: [
        {
          id: 'garantias-de-progreso',
          compromiso:
            'Define con cerrojo, sin obstrucción, sin cerrojos y sin esperas, y di qué pasa en cada caso si un hilo se para.',
        },
        {
          id: 'linealizabilidad',
          compromiso: 'Decide si una historia concurrente es linealizable colocando puntos de linealización.',
        },
        {
          id: 'jerarquia-de-consenso',
          compromiso:
            'Explica por qué lecturas y escrituras no bastan para el consenso entre dos procesos y por qué comparar e intercambiar sí basta para cualquier número.',
        },
        {
          id: 'el-bucle-de-cas',
          compromiso:
            'Escribe el bucle de leer, calcular y comparar e intercambiar, y explica cuándo usar compare_exchange_weak y cuándo strong.',
        },
        {
          id: 'pila-de-treiber',
          compromiso:
            'Construye la pila de Treiber, localiza sus puntos de linealización y mide sus reintentos con varios hilos.',
        },
        {
          id: 'el-problema-aba',
          compromiso:
            'Provoca el problema ABA reutilizando nodos, explica por qué el CAS tiene éxito y cúralo con un contador junto al puntero.',
        },
        {
          id: 'cola-de-michael-y-scott',
          compromiso:
            'Construye la cola de Michael y Scott y explica cómo un hilo ayuda a avanzar el puntero de cola que otro dejó atrás.',
        },
        {
          id: 'lista-de-harris',
          compromiso:
            'Explica cómo la lista de Harris borra en dos pasos marcando un bit del puntero siguiente.',
        },
        {
          id: 'cola-en-anillo',
          compromiso:
            'Construye una cola en anillo de un productor y un consumidor con índices atómicos y mide su coste por elemento.',
        },
        {
          id: 'cuando-gana-el-mutex',
          compromiso:
            'Mide la pila de Treiber frente a una pila con mutex de 1 a 8 hilos y explica por qué el mutex gana con mucha competencia.',
        },
        {
          id: 'sin-cerrojos-no-es-sin-esperas',
          compromiso:
            'Mide el máximo de reintentos de una operación sin cerrojos y explica qué haría falta para acotarlo.',
        },
        {
          id: 'probar-una-estructura-sin-cerrojos',
          compromiso:
            'Combina pruebas de estrés, comprobación de linealizabilidad y exploración de entrelazados para probar una estructura sin cerrojos.',
        },
      ],
      prerrequisitos: ['acquire-y-release', 'cerrojos'],
      dialogaCon: [
        'reciclar-memoria-compartida',
        'robo-de-trabajo',
        'patologias-concurrentes',
        'errores-de-memoria',
      ],
      hitos: ['ms-1991-herlihy-linearizability-waitfree'],
      hiperaristas: ['he-concurrency-and-memory-models'],
      mitos: [17],
      laboratorios: ['lab09'],
      laminas: ['lam-garantias-de-progreso'],
      instrumentos: ['ins-linealizabilidad'],
      rayosx: ['rx-bucle-de-cas'],
      terminos: [
        'sin-esperas',
        'sin-cerrojos',
        'sin-obstruccion',
        'linealizabilidad',
        'numero-de-consenso',
        'puntero-con-contador',
      ],
      fuentes: [
        'herlihy-1991-wait-free',
        'herlihy-wing-1990-linearizability',
        'herlihy-2003-obstruction-free',
        'michael-scott-1996-queues',
        'harris-2001-lockfree-list',
        'mit-6172-2018-lec17',
        '16_gui_2011_thompson_lmax_disruptor_whitepaper',
      ],
      lecturas: ['herlihy-2020-art-multiprocessor-ref'],
    }),
    planificar({
      id: 'reciclar-memoria-compartida',
      titulo: 'Reciclar memoria compartida',
      pregunta:
        'Si otro hilo puede estar leyendo un nodo que acabo de desenganchar, ¿cuándo puedo liberarlo?',
      promesa:
        'Sabrás por qué una estructura compartida no puede liberar un nodo en cuanto lo desengancha, y podrás elegir entre contar referencias, punteros de peligro, épocas y RCU sabiendo lo que cuesta cada uno al lector, cuánta memoria deja sin liberar y qué pasa si un hilo se para.',
      bloques: ['N'],
      temas: [
        {
          id: 'el-problema-de-liberar',
          compromiso:
            'Provoca un uso después de liberar en una estructura compartida y explica por qué desenganchar un nodo no basta para poder liberarlo.',
        },
        {
          id: 'con-recolector-y-sin-el',
          compromiso:
            'Explica por qué un recolector de basura resuelve este problema y qué hace falta en C, C++ y Rust en su lugar.',
        },
        {
          id: 'contar-referencias-compartidas',
          compromiso:
            'Mide atomic<shared_ptr> con varios lectores y explica por qué cada lectura escribe en memoria compartida.',
        },
        {
          id: 'punteros-de-peligro',
          compromiso:
            'Implementa proteger, retirar y revisar con punteros de peligro, y explica por qué hay que volver a leer el puntero tras anunciarlo.',
        },
        {
          id: 'cuanto-queda-sin-liberar',
          compromiso:
            'Acota cuántos objetos retirados quedan sin liberar con punteros de peligro en función del número de hilos.',
        },
        {
          id: 'epocas',
          compromiso:
            'Implementa la recuperación por épocas de Fraser con tres listas de limbo y explica por qué basta con tres.',
        },
        {
          id: 'periodo-de-gracia',
          compromiso:
            'Define estado de reposo y periodo de gracia, y encuentra el periodo de gracia en un diagrama de secciones de lectura.',
        },
        {
          id: 'rcu',
          compromiso:
            'Explica las fases de eliminación y recuperación de RCU y por qué sus lectores no excluyen al escritor.',
        },
        {
          id: 'rcu-en-espacio-de-usuario',
          compromiso:
            'Distingue las variantes de RCU en espacio de usuario, de la de estados de reposo explícitos a la que usa barreras, y lo que cada una exige a la aplicación.',
        },
        {
          id: 'un-hilo-dormido',
          compromiso:
            'Mide cuánta memoria retirada se acumula con épocas y con punteros de peligro cuando un lector se duerme dentro de su lectura.',
        },
        {
          id: 'comparar-los-metodos',
          compromiso:
            'Compara los cuatro métodos por coste de lectura, memoria sin liberar, contención entre lectores y bloqueo, con mediciones de esta máquina.',
        },
        {
          id: 'reciclaje-en-cpp26',
          compromiso:
            'Usa hazard_pointer, rcu_obj_base, rcu_retire y rcu_synchronize de C++26 y explica qué garantiza la norma.',
        },
        {
          id: 'reciclar-cura-aba',
          compromiso:
            'Explica por qué un nodo protegido no puede reutilizarse y cómo eso elimina el problema ABA sin etiquetas.',
        },
      ],
      prerrequisitos: ['sin-cerrojos'],
      dialogaCon: ['errores-de-memoria', 'esperar-y-avisar', 'mutabilidad-interior'],
      hitos: ['ms-2012-reclamation-rcu-epochs-hazards'],
      hiperaristas: ['he-concurrency-and-memory-models', 'he-full-stack-memory-and-ownership'],
      laboratorios: ['lab09'],
      laminas: ['lam-tres-formas-de-reciclar'],
      instrumentos: ['ins-periodo-de-gracia'],
      rayosx: ['rx-proteger-con-peligro'],
      terminos: [
        'puntero-de-peligro',
        'reclamacion-por-epocas',
        'rcu',
        'periodo-de-gracia',
        'estado-de-reposo',
        'objeto-retirado',
      ],
      fuentes: [
        'fraser-2004-epoch',
        'wg21-2023-p2530r3',
        'wg21-2021-p1121r3',
        'desnoyers-mckenney-2012-urcu',
        'linux-2026-whatis-rcu',
        'wg21-2023-p2545r4',
        '07-spec-2026-wg21-cpp26-n5050',
        'mckenney-2026-perfbook',
      ],
      lecturas: ['michael-2004-hazard-pointers-ref'],
    }),
    planificar({
      id: 'medir',
      titulo: 'Medir de verdad',
      pregunta:
        'Si el mismo programa tarda un 5 % más o menos según la ejecución, ¿cómo sé que mi cambio lo ha hecho más rápido?',
      promesa:
        'Sabrás elegir qué medir y con qué reloj, escribir un banco de pruebas que el compilador no pueda vaciar, separar el ruido de la mejora con repeticiones e intervalos de confianza, buscar el sesgo que introduce la disposición en memoria y medir latencias sin caer en la omisión coordinada.',
      bloques: ['O'],
      temas: [
        {
          id: 'que-se-quiere-saber',
          compromiso:
            'Formula la pregunta de una medición: latencia o productividad, con qué carga, en qué percentil y comparada con qué línea base.',
        },
        {
          id: 'relojes',
          compromiso:
            'Mide lo que cuesta leer clock_gettime, rdtsc y APERF, y explica por qué dos lecturas seguidas de un contador pueden salir al revés y por qué rdtsc no cuenta ciclos.',
        },
        {
          id: 'el-compilador-vacia-el-banco',
          compromiso:
            'Reconoce en el desensamblado un bucle de prueba que el compilador ha eliminado y lo impide con una barrera.',
        },
        {
          id: 'calentar-y-repetir',
          compromiso:
            'Separa la primera pasada de las demás, cuenta los fallos de página y decide cuántas repeticiones hacen falta.',
        },
        {
          id: 'el-ruido-de-la-maquina',
          compromiso:
            'Enumera las fuentes de ruido de esta máquina (frecuencia, turbo, SMT, otros procesos) y cómo se controla o se registra cada una.',
        },
        {
          id: 'minimo-mediana-y-media',
          compromiso:
            'Elige entre mínimo, mediana, media y percentiles según sea un programa determinista o una distribución de latencias.',
        },
        {
          id: 'intervalos-de-confianza',
          compromiso:
            'Calcula un intervalo de confianza con la t de Student y decide si dos versiones se distinguen.',
        },
        {
          id: 'prueba-a-a',
          compromiso:
            'Mide el mismo código como si fueran dos versiones y usa el resultado para saber qué diferencias son ruido.',
        },
        {
          id: 'sesgo-por-disposicion',
          compromiso:
            'Explica cómo el tamaño del entorno y el orden de enlazado cambian la disposición en memoria y cómo buscar ese sesgo en un programa.',
        },
        {
          id: 'aleatorizar-la-disposicion',
          compromiso:
            'Explica cómo Stabilizer convierte el sesgo por disposición en ruido aleatorio y qué permite eso en el análisis estadístico.',
        },
        {
          id: 'latencias-y-percentiles',
          compromiso:
            'Describe una distribución de latencias con percentiles y explica por qué la cola manda cuando una petición toca muchos servidores.',
        },
        {
          id: 'omision-coordinada',
          compromiso:
            'Provoca la omisión coordinada con un cliente de bucle cerrado y corrige la medición contando desde la hora prevista de cada petición.',
        },
        {
          id: 'carga-abierta-y-cerrada',
          compromiso:
            'Distingue un generador de carga de ritmo fijo de uno de bucle cerrado y di qué pregunta responde cada uno.',
        },
        {
          id: 'un-informe-que-se-pueda-repetir',
          compromiso:
            'Escribe un informe de medición con máquina, compilador, opciones, carga, frecuencia y todas las repeticiones.',
        },
        {
          id: 'lo-que-no-demuestra-una-medicion',
          compromiso:
            'Explica por qué una medición o una salida del compilador no demuestran una garantía universal.',
        },
      ],
      prerrequisitos: ['medir-la-memoria'],
      dialogaCon: ['perfilar', 'leyes-del-rendimiento', 'particulas-en-cpu'],
      hitos: ['ms-2009-rigorous-benchmarking-coz'],
      hiperaristas: ['he-performance-microarch-simd-and-roofline'],
      mitos: [19],
      laminas: ['lam-distribucion-de-tiempos'],
      instrumentos: ['ins-omision-coordinada'],
      rayosx: ['rx-banco-que-se-borra'],
      terminos: [
        'sesgo-de-medida',
        'intervalo-de-confianza',
        'percentil',
        'omision-coordinada',
        'prueba-a-a',
        'carga-de-ritmo-fijo',
      ],
      fuentes: [
        'mytkowicz-2009-wrong-data',
        'georges-2007-statistical-eval',
        'curtsinger-berger-2013-stabilizer',
        'mit-6172-2018-lec10',
        'slotin-2022-alg13-benchmark_noise',
        'llvm-2026-benchmarking-tips',
        'google-2026-benchmark-guide',
        '16_pap_2013_dean_barroso_the_tail_at_scale_cacm',
      ],
    }),
    planificar({
      id: 'perfilar',
      titulo: 'Mirar por dentro',
      pregunta: '¿En qué parte de mi programa se va el tiempo, y es esa la parte que conviene acelerar?',
      promesa:
        'Sabrás construir un perfilador por muestreo, leer un gráfico de llamas, saber qué se pierde con gprof, callgrind o un perfil sin pilas, explicar el análisis de arriba abajo con contadores del procesador y comprobar con un perfil causal qué aceleración cambia de verdad el tiempo total.',
      bloques: ['O'],
      temas: [
        {
          id: 'tres-formas-de-perfilar',
          compromiso:
            'Distingue instrumentar, muestrear y simular, y di qué precisión y qué coste tiene cada una.',
        },
        {
          id: 'un-perfilador-por-muestreo',
          compromiso:
            'Construye un perfilador con una señal periódica de tiempo de CPU y la pila del hilo interrumpido, y comprueba su reparto en un programa conocido.',
        },
        {
          id: 'pilas-que-se-pierden',
          compromiso:
            'Explica cómo las llamadas de cola, el inlining y la falta de puntero de marco de llamada rompen las pilas del perfil, y cómo se evita.',
        },
        {
          id: 'gprof-y-sus-supuestos',
          compromiso:
            'Explica por qué gprof reparte el tiempo de una función entre sus llamadoras según el número de llamadas y cuándo eso engaña.',
        },
        {
          id: 'contar-instrucciones',
          compromiso:
            'Usa callgrind para contar instrucciones por función con sus llamadas y di por qué no sirve para hablar de ciclos.',
        },
        {
          id: 'graficos-de-llamas',
          compromiso:
            'Pliega pilas y lee un gráfico de llamas: anchura, altura, tiempo propio y tiempo incluido.',
        },
        {
          id: 'perf-y-sus-permisos',
          compromiso:
            'Explica qué hacen perf stat y perf record y qué permite cada nivel de perf_event_paranoid, con salidas tomadas de la documentación.',
        },
        {
          id: 'contadores-del-procesador',
          compromiso:
            'Explica cómo cuentan los contadores del procesador ciclos, instrucciones, fallos y saltos mal predichos, y qué es una muestra precisa.',
        },
        {
          id: 'de-arriba-abajo',
          compromiso:
            'Clasifica el tiempo de un programa en las cuatro categorías del análisis de arriba abajo y baja un nivel en una de ellas.',
        },
        {
          id: 'el-metodo-use',
          compromiso:
            'Aplica el método USE a la CPU, la memoria y el disco de una máquina para encontrar el recurso que limita.',
        },
        {
          id: 'perfil-causal',
          compromiso:
            'Explica cómo Coz estima el efecto de acelerar una línea frenando a las demás y compruébalo con una aceleración real.',
        },
        {
          id: 'fuera-de-la-cpu',
          compromiso:
            'Distingue el tiempo en CPU del tiempo esperando y explica qué herramientas, como eBPF, miden las esperas.',
        },
        {
          id: 'un-perfil-con-la-pregunta-correcta',
          compromiso: 'Encadena medir, perfilar, formular una hipótesis, cambiar una cosa y volver a medir.',
        },
      ],
      prerrequisitos: ['medir'],
      dialogaCon: ['lo-que-hace-el-compilador', 'llamadas-y-pila', 'fuera-de-orden'],
      laminas: ['lam-grafico-de-llamas'],
      instrumentos: ['ins-perfil-causal'],
      rayosx: ['rx-llamada-de-cola'],
      terminos: [
        'perfil-por-muestreo',
        'grafico-de-llamas',
        'pila-plegada',
        'contador-del-procesador',
        'analisis-de-arriba-abajo',
        'perfil-causal',
        'metodo-use',
      ],
      fuentes: [
        'slotin-2022-alg13-profiling',
        'curtsinger-berger-2015-coz',
        'gregg-2026-flamegraphs',
        'gregg-2026-cpu-flamegraphs',
        'gregg-2026-use-method',
        'gregg-2026-linux-perf',
        'perfwiki-2026-tutorial',
        '02-bakhvalov-2024-perf-book-2ed',
        '06-2026-gcc-instrumentation-options',
        '03-especificacion-2025-man-man7_signal',
      ],
      lecturas: ['gregg-2020-systems-perf-ref'],
    }),
    planificar({
      id: 'leyes-del-rendimiento',
      titulo: 'Leyes y techos',
      pregunta:
        'Antes de optimizar, ¿cuánto puedo ganar como mucho con más núcleos, con SIMD o con mejor memoria?',
      promesa:
        'Sabrás acotar una aceleración con Amdahl y con Gustafson, ajustar la ley universal de escalabilidad a medidas propias y prever cuántos hilos son demasiados, usar la ley de Little, medir los techos de cálculo y de memoria de esta máquina y colocar cualquier núcleo de cálculo en su modelo roofline, con la energía como tercera medida.',
      bloques: ['O'],
      temas: [
        {
          id: 'ley-de-amdahl',
          compromiso:
            'Calcula la aceleración máxima con una fracción en serie y compárala con una medida propia de 1 a 16 hilos.',
        },
        {
          id: 'ley-de-gustafson',
          compromiso:
            'Calcula la aceleración escalada cuando el problema crece con la máquina y explica en qué cambia la pregunta respecto a Amdahl.',
        },
        {
          id: 'amdahl-en-el-chip',
          compromiso:
            'Aplica el modelo de Hill y Marty a chips simétricos y asimétricos con un presupuesto de recursos y la hipótesis de rendimiento √r.',
        },
        {
          id: 'ley-universal-de-escalabilidad',
          compromiso:
            'Explica los términos de contención y de coherencia de la ley de Gunther y por qué el segundo hace que el rendimiento baje.',
        },
        {
          id: 'ajustar-la-ley-universal',
          compromiso:
            'Ajusta σ y κ por mínimos cuadrados a medidas de capacidad relativa y predice el número de hilos del máximo.',
        },
        {
          id: 'ley-de-little',
          compromiso:
            'Relaciona latencia, productividad y concurrencia con la ley de Little y aplícala a las cargas de memoria en vuelo.',
        },
        {
          id: 'techo-de-calculo',
          compromiso:
            'Mide los FLOP por ciclo de esta máquina en escalar, AVX2 y AVX-512 y explica por qué AVX-512 no duplica el pico en Zen 4.',
        },
        {
          id: 'techo-de-memoria',
          compromiso:
            'Mide el ancho de banda con la tríada de STREAM y explica cómo cuenta los bytes y qué se le escapa.',
        },
        {
          id: 'intensidad-aritmetica',
          compromiso:
            'Calcula la intensidad aritmética de un bucle de cálculo contando el tráfico entre la caché y la memoria.',
        },
        {
          id: 'el-modelo-roofline',
          compromiso:
            'Dibuja el roofline de esta máquina, coloca varios bucles de cálculo y decide si cada uno está limitado por la memoria o por el cálculo.',
        },
        {
          id: 'techos-intermedios',
          compromiso:
            'Añade al roofline techos sin SIMD, sin FMA y de cada nivel de caché, y explica qué optimización levanta cada uno.',
        },
        {
          id: 'energia',
          compromiso:
            'Mide la potencia del encapsulado durante una carga y compara la energía por operación en escalar y con SIMD.',
        },
        {
          id: 'mas-no-es-menos-tiempo',
          compromiso:
            'Explica con medidas por qué más hilos, más núcleos o más frecuencia no garantizan menos tiempo.',
        },
      ],
      prerrequisitos: ['medir'],
      dialogaCon: [
        'robo-de-trabajo',
        'patologias-concurrentes',
        'bloques-y-teselas',
        'ocupacion-y-techos',
        'mover-datos',
      ],
      hitos: ['ms-1988-amdahl-gustafson-usl', 'ms-2008-williams-roofline-gotoblas'],
      hiperaristas: ['he-performance-microarch-simd-and-roofline'],
      mitos: [16],
      laminas: ['lam-techo-de-esta-maquina'],
      instrumentos: ['ins-escalabilidad'],
      rayosx: ['rx-fma-partida'],
      terminos: [
        'ley-de-amdahl',
        'ley-de-gustafson',
        'ley-universal-de-escalabilidad',
        'ley-de-little',
        'intensidad-aritmetica',
        'modelo-roofline',
      ],
      fuentes: [
        'gustafson-1988-amdahl',
        'hill-marty-2008-amdahl-multicore',
        'gunther-2008-usl',
        'williams-waterman-patterson-2008-roofline',
        'mccalpin-2007-stream',
        '09-2023-jep-444-virtual-threads',
        'amd-2023-sog-zen4-57647',
      ],
      lecturas: ['amdahl-1967-ref'],
    }),
    planificar({
      id: 'lo-que-hace-el-compilador',
      titulo: 'Lo que el compilador hace por ti',
      pregunta:
        '¿Qué optimiza el compilador sin que se lo pidas, qué no puede optimizar aunque quiera y qué cambia si le das el programa entero o un perfil de ejecución?',
      promesa:
        'Sabrás leer qué ha hecho el compilador con tu código, reconocer las barreras que le impiden optimizar (otra unidad de traducción, alias, llamadas virtuales, la convención de llamada) y medir lo que ganan LTO, ThinLTO y la optimización guiada por perfil, con lo que prometen AutoFDO y BOLT.',
      bloques: ['O'],
      temas: [
        {
          id: 'lo-que-puede-demostrar',
          compromiso:
            'Explica que el compilador solo aplica una optimización cuando puede demostrar que no cambia lo observable, y repasa las más comunes.',
        },
        {
          id: 'reglas-de-bentley',
          compromiso:
            'Aplica las reglas de Bentley para reducir trabajo y explica por qué menos trabajo no siempre es menos tiempo.',
        },
        {
          id: 'insertar-funciones',
          compromiso:
            'Mide el coste de una llamada que no se puede insertar y explica qué gana y qué pierde el inlining.',
        },
        {
          id: 'el-precio-de-la-convencion-de-llamada',
          compromiso:
            'Explica con la convención de Linux de 64 bits por qué un bucle con una llamada guarda y recupera sus registros vectoriales en cada vuelta.',
        },
        {
          id: 'alias',
          compromiso:
            'Reconoce un bucle que el compilador no vectoriza porque dos punteros pueden coincidir y arréglalo con restrict o reestructurando los datos.',
        },
        {
          id: 'desvirtualizar',
          compromiso:
            'Mide una llamada virtual y explica cuándo el compilador la convierte en directa, con final, con el programa entero o especulando.',
        },
        {
          id: 'optimizar-con-el-programa-entero',
          compromiso:
            'Compila con LTO y explica qué optimizaciones nuevas permite ver todas las unidades de traducción a la vez.',
        },
        {
          id: 'thinlto',
          compromiso:
            'Explica cómo ThinLTO decide qué importar con resúmenes para que el enlazado no dispare la memoria ni el tiempo en programas grandes.',
        },
        {
          id: 'optimizacion-guiada-por-perfil',
          compromiso:
            'Compila con un perfil instrumentado en GCC y en Clang y explica qué cambia: orden de bloques, partes frías y promoción de llamadas indirectas.',
        },
        {
          id: 'perfiles-de-produccion',
          compromiso:
            'Explica cómo AutoFDO obtiene el perfil por muestreo en producción y qué problemas trae un perfil viejo.',
        },
        {
          id: 'optimizar-el-binario-enlazado',
          compromiso:
            'Explica qué reordena BOLT en un binario ya enlazado y por qué mejora la caché de instrucciones.',
        },
        {
          id: 'trucos-que-ya-sabe',
          compromiso:
            'Reconoce en el desensamblado divisiones entre constantes convertidas en multiplicaciones, reducción de fuerza y otras transformaciones que no hace falta escribir a mano.',
        },
        {
          id: 'preguntar-al-compilador',
          compromiso:
            'Usa los informes de optimización de GCC y Clang para saber qué se insertó, qué se vectorizó y por qué no.',
        },
      ],
      prerrequisitos: ['medir'],
      dialogaCon: ['optimizacion', 'enlazador', 'perfilar', 'simd', 'ocurre-antes'],
      hitos: ['ms-2019-thinlto-autofdo-bolt'],
      hiperaristas: ['he-compilation-lowering-linking-and-abi', 'he-performance-microarch-simd-and-roofline'],
      laminas: ['lam-capas-de-optimizacion'],
      instrumentos: ['ins-disposicion-por-perfil'],
      rayosx: ['rx-llamada-virtual-promovida'],
      terminos: [
        'thinlto',
        'optimizacion-guiada-por-perfil',
        'promocion-de-llamada-indirecta',
        'optimizador-de-binarios',
      ],
      fuentes: [
        'mit-6172-2018-lec09',
        'mit-6172-2018-lec02',
        'agner-2023-calling-conventions',
        'agner-2026-optimizing-cpp',
        'chen-2016-autofdo',
        'johnson-2017-thinlto',
        'clang-2026-thinlto',
        'llvm-2026-lto',
        'panchenko-2019-bolt',
        'llvm-2026-bolt-readme',
        '07-spec-2026-wg21-cpp26-n5050',
        '04-especificacion-2025-gcc-optimize-strict-aliasing',
        'agner-fog-2025-instruction-tables',
      ],
    }),
    planificar({
      id: 'simd',
      titulo: 'Una instrucción, muchos datos',
      pregunta:
        'Si una sola instrucción puede sumar dieciséis números a la vez, ¿por qué el compilador tantas veces no la usa, y qué hay que darle para que lo haga?',
      promesa:
        'Sabrás qué es un registro vectorial y sus carriles en SSE, AVX2, AVX-512, NEON, SVE y RVV, medirás lo que gana una suma al vectorizarse en esta máquina, leerás los informes del vectorizador y reconocerás lo que lo frena: alias, reducciones en coma flotante, el modelo de coste, la cola del bucle, las condiciones y las lecturas indirectas.',
      bloques: ['O'],
      temas: [
        {
          id: 'carriles',
          compromiso:
            'Explica qué es un registro vectorial, cómo se reparte en carriles según el tipo y cuántos caben en cada familia de instrucciones.',
        },
        {
          id: 'de-sse-a-avx-512',
          compromiso:
            'Repasa SSE, AVX, AVX2 y AVX-512 con los niveles x86-64-v2, v3 y v4, y explica cómo ejecuta Zen 4 las operaciones de 512 bits.',
        },
        {
          id: 'medir-el-ancho',
          compromiso:
            'Mide la misma suma en escalar, con AVX2, con AVX-512 y con varios acumuladores, y explica cada cifra con la latencia y el ancho.',
        },
        {
          id: 'lo-que-necesita-el-vectorizador',
          compromiso:
            'Enumera las condiciones para vectorizar un bucle: número de vueltas calculable, sin dependencias entre vueltas salvo reducciones y accesos que se puedan agrupar.',
        },
        {
          id: 'distancia-de-dependencia',
          compromiso:
            'Calcula la distancia de una dependencia entre vueltas y deduce qué anchos de vector son legales.',
        },
        {
          id: 'alias-y-versiones',
          compromiso:
            'Explica las comprobaciones de solapamiento en tiempo de ejecución que añade el compilador y cuándo las evita restrict.',
        },
        {
          id: 'reducciones-y-orden',
          compromiso:
            'Muestra con bits por qué una suma de coma flotante reordenada da otro resultado y qué permiten -fassociative-math y -ffast-math.',
        },
        {
          id: 'el-modelo-de-coste',
          compromiso:
            'Lee un informe del vectorizador que descarta un bucle por coste y explica por qué la decisión cambia con el nivel de instrucciones.',
        },
        {
          id: 'la-cola-del-bucle',
          compromiso:
            'Mide lo que cuesta la cola escalar de un bucle vectorizado con arrays cortos y compárala con una cola resuelta con máscaras.',
        },
        {
          id: 'condiciones-como-mascaras',
          compromiso:
            'Explica cómo una condición dentro del bucle se convierte en una máscara o en una mezcla y mide lo que gana.',
        },
        {
          id: 'recoger-y-dispersar',
          compromiso:
            'Explica las instrucciones gather y scatter y mide en esta máquina una lectura indirecta con y sin ellas.',
        },
        {
          id: 'neon',
          compromiso:
            'Lee el mismo bucle compilado para NEON y reconoce sus registros de 128 bits y su cola escalar.',
        },
        {
          id: 'vectores-sin-ancho-fijo',
          compromiso:
            'Explica cómo SVE y RVV escriben un bucle que no conoce el ancho del vector, con predicados o con vsetvli, y calcula VLMAX.',
        },
        {
          id: 'vectores-en-el-lenguaje',
          compromiso:
            'Usa los tipos vectoriales de GCC y Clang como punto medio entre esperar al vectorizador y escribir intrínsecos.',
        },
        {
          id: 'spmd-sobre-simd',
          compromiso:
            'Explica el modelo de ISPC, con un programa por carril y valores uniformes o variables, y por qué el flujo de control coherente es más rápido.',
        },
      ],
      prerrequisitos: ['lo-que-hace-el-compilador', 'leyes-del-rendimiento'],
      dialogaCon: ['datos-y-cache', 'fuera-de-orden', 'ocupacion-y-techos'],
      hiperaristas: ['he-performance-microarch-simd-and-roofline'],
      laminas: ['lam-carriles-y-mascaras'],
      instrumentos: ['ins-vectorizador'],
      rayosx: ['rx-suma-en-orden'],
      terminos: [
        'simd',
        'carril',
        'autovectorizacion',
        'mascara-vectorial',
        'recogida-y-dispersion',
        'vector-de-ancho-variable',
      ],
      fuentes: [
        'slotin-2022-alg13-simd_overview',
        'slotin-2022-alg13-simd_auto_vectorization',
        'llvm-2026-vectorizers',
        'gcc-2026-vector-extensions',
        'riscv-2021-rvv-spec',
        'intel-2026-ispc-perfguide',
        'amd-2023-sog-zen4-57647',
        'intel-2026-sdm-vol1',
        'arm-2026-aapcs64',
        'system-v-2025-amd64-psabi',
        'agner-fog-2025-instruction-tables',
        '04-especificacion-2025-gcc-optimize-strict-aliasing',
      ],
    }),
    planificar({
      id: 'simd-a-mano',
      titulo: 'SIMD a mano',
      pregunta:
        'Cuando el compilador no vectoriza lo que necesitas, ¿cómo se escribe SIMD a mano sin atarse a un procesador, y cómo se consigue que un analizador de JSON o un contador de bits vaya a gigabytes por segundo?',
      promesa:
        'Sabrás escribir el mismo bucle con intrínsecos, con Highway, con la biblioteca de Agner Fog y con std::simd, elegir la versión al arrancar según el procesador, usar los trucos de bits y SWAR, contar bits con Harley y Seal, clasificar bytes con tablas en un registro como simdjson y escribir el micronúcleo de una multiplicación de matrices que se acerque al pico medido de esta máquina, comprobando siempre cada versión contra la escalar.',
      bloques: ['O'],
      temas: [
        {
          id: 'intrinsecos',
          compromiso:
            'Escribe un bucle con intrínsecos de AVX-512, explica cómo cada uno corresponde a una instrucción y qué cabeceras y atributos hacen falta.',
        },
        {
          id: 'elegir-al-arrancar',
          compromiso:
            'Compila varias versiones de una función y elige la buena al arrancar según lo que anuncia el procesador, con target_clones o a mano.',
        },
        {
          id: 'highway',
          compromiso:
            'Reescribe el bucle con Highway y explica sus etiquetas de ancho, el despacho dinámico y cómo trata los vectores de ancho variable.',
        },
        {
          id: 'la-biblioteca-de-agner',
          compromiso:
            'Reescribe el bucle con la biblioteca de clases vectoriales de Agner Fog y compara su modelo con el de Highway.',
        },
        {
          id: 'std-simd',
          compromiso:
            'Reescribe el bucle con std::simd de C++26, con máscaras y where, y explica por qué el resultado ya no depende de -ffast-math.',
        },
        {
          id: 'trucos-de-bits',
          compromiso:
            'Explica y prueba trucos de bits clásicos (quitar el bit más bajo, aislarlo, redondear a potencia de dos, mínimo sin saltos) y cuándo el compilador ya los conoce.',
        },
        {
          id: 'swar',
          compromiso:
            'Usa un registro de 64 bits como ocho carriles de un byte para encontrar un byte nulo o un carácter, y explica por qué la fórmula no da falsos positivos.',
        },
        {
          id: 'contar-bits',
          compromiso:
            'Mide la cuenta de bits de un array con POPCNT, con VPOPCNTQ y con el método de Harley y Seal, y explica cada cifra.',
        },
        {
          id: 'sin-saltos-con-mascaras',
          compromiso:
            'Convierte un filtro con saltos en uno con máscaras y compresión de carriles, y mide cuándo gana según lo predecibles que sean los datos.',
        },
        {
          id: 'clasificar-bytes-con-tablas',
          compromiso:
            'Clasifica bytes con dos búsquedas de medio byte en un registro, como hace simdjson con los caracteres estructurales, y compruébalo contra la versión escalar.',
        },
        {
          id: 'simdjson',
          compromiso:
            'Explica las dos fases de simdjson, con el índice de caracteres estructurales hecho con máscaras de bits y el recorrido posterior, y por qué casi no salta.',
        },
        {
          id: 'comprimir-enteros',
          compromiso:
            'Explica el empaquetado de enteros con un número fijo de bits por bloque y cómo se descomprime con SIMD a miles de millones de enteros por segundo.',
        },
        {
          id: 'micronucleo-con-intrinsecos',
          compromiso:
            'Escribe el micronúcleo de GEMM con FMA de AVX-512, calcula cuántos acumuladores pide la latencia y mide qué fracción del pico alcanza.',
        },
        {
          id: 'probar-cada-version',
          compromiso:
            'Comprueba cada versión vectorial contra la escalar con entradas aleatorias y con los bordes (longitudes que no son múltiplo del ancho, alineaciones distintas).',
        },
        {
          id: 'lo-que-cuesta-el-simd-a-mano',
          compromiso:
            'Cuenta lo que se paga por cada versión a mano: tamaño del código, rutas que probar, portabilidad y quién podrá mantenerlo.',
        },
      ],
      prerrequisitos: ['simd'],
      dialogaCon: ['algoritmos-de-cadenas', 'bloques-y-teselas', 'ordenar', 'swisstables'],
      hitos: ['ms-2019-simd-vectorization-simdjson-rvv'],
      hiperaristas: ['he-performance-microarch-simd-and-roofline'],
      laminas: ['lam-indice-estructural'],
      instrumentos: ['ins-truco-de-bits'],
      rayosx: ['rx-cuenta-de-bits-vectorizada'],
      terminos: ['despacho-por-procesador', 'cuenta-de-bits', 'indice-estructural', 'empaquetado-de-bits'],
      fuentes: [
        'langdale-lemire-2019-simdjson',
        'lemire-boytsov-2015-simd-int',
        'mula-lemire-2018-avx2-popcnt',
        'google-2026-highway-readme',
        'google-2026-highway-quickref',
        'agner-2022-vcl-manual',
        'wg21-2024-p1928r15-simd',
        '07-spec-2026-wg21-cpp26-n5050',
        'seander-2005-bithacks',
        'mit-6172-2018-lec03',
        'agner-fog-2025-instruction-tables',
        '06-2026-gcc-using-gnu-compiler-collection',
        'intel-2025-sdm-vol2a',
        'amd-2023-sog-zen4-57647',
      ],
      lecturas: ['warren-2012-hackers-delight-ref'],
    }),
    planificar({
      id: 'particulas-en-cpu',
      titulo: 'Partículas a toda velocidad',
      pregunta:
        '¿Cuánto más rápido puede ir la simulación de partículas en este procesador si se le aplican la disposición en memoria, los hilos y el SIMD, y cómo se sabe que cada versión sigue calculando lo mismo?',
      promesa:
        'Sabrás llevar la simulación de partículas de la versión ingenua a una paralela y vectorizada pasando por las versiones intermedias del hilo, medir lo que aporta cada paso en ciclos, en escalado y en energía, y demostrar que todas las versiones desde la rejilla dan exactamente los mismos bits, y que la ingenua, que suma en otro orden, se queda dentro de una cota de error calculada.',
      bloques: ['O'],
      temas: [
        {
          id: 'el-modelo-y-el-oraculo',
          compromiso:
            'Fija el modelo (caja, fuerza de corto alcance, Euler semiimplícito, float) y la versión ingenua de todos los pares que hace de referencia.',
        },
        {
          id: 'la-rejilla',
          compromiso:
            'Construye la rejilla de celdas con un histograma, una suma de prefijos y un reparto estable, y busca vecinos solo en las nueve celdas de alrededor.',
        },
        {
          id: 'mismos-bits',
          compromiso:
            'Define el volcado canónico y su resumen SHA-256, y explica qué cambios conservan los bits y cuáles no (orden de las sumas, contracción en FMA, reparto inestable).',
        },
        {
          id: 'una-tolerancia-calculada',
          compromiso:
            'Aplica la cota del error de una suma de n términos para comparar la versión ingenua con la rejilla y explica por qué en una simulación larga se comparan invariantes.',
        },
        {
          id: 'memoria-de-las-particulas',
          compromiso:
            'Mide con N de 2¹⁰ a 2²⁰ las versiones con punteros, con campos fríos aparte y en SoA, y explica dónde cambia la pendiente.',
        },
        {
          id: 'quitar-los-saltos',
          compromiso:
            'Quita los saltos de la prueba de corte y de las paredes multiplicando por uno o por cero, y muestra con qué fuerzas y con qué acumulador eso cambiaría los bits.',
        },
        {
          id: 'lo-que-vectoriza-el-compilador',
          compromiso:
            'Da forma vectorizable al bucle de vecinos, lee el informe del vectorizador y mide lo que gana.',
        },
        {
          id: 'mascaras-en-las-particulas',
          compromiso:
            'Escribe el bucle de fuerzas con intrínsecos de AVX-512 y con std::simd, con la cola de cada celda resuelta con máscaras.',
        },
        {
          id: 'bloques-de-dieciseis',
          compromiso:
            'Reorganiza las partículas en bloques de dieciséis (AoSoA), un registro por campo, y compara con SoA.',
        },
        {
          id: 'ocho-hilos-deterministas',
          compromiso:
            'Reparte la simulación en ocho hilos con histogramas por hilo y un reparto estable que no dependa del planificador, y dice qué líneas de caché comparten dos franjas.',
        },
        {
          id: 'todo-junto',
          compromiso:
            'Combina hilos y SIMD, mide el escalado de 1 a 8 hilos fase a fase y compáralo con la ley de Amdahl usando la fracción en serie medida.',
        },
        {
          id: 'la-tercera-ley',
          compromiso:
            'Calcula cada par una sola vez sumando la fuerza a las dos partículas, mide si compensa y explica por qué conserva los bits con un hilo y los perdería al repartirla.',
        },
        {
          id: 'energia-por-paso',
          compromiso:
            'Lee el sensor de potencia del encapsulado con la versión de un hilo y con la final, y estima con él y con el tiempo los julios de un paso.',
        },
        {
          id: 'que-version-te-quedas',
          compromiso:
            'Compara las versiones por velocidad, tamaño del código, opciones de compilación y facilidad de cambio, y decide cuál mantendrías.',
        },
      ],
      prerrequisitos: ['datos-y-cache', 'patologias-concurrentes', 'simd-a-mano'],
      dialogaCon: ['medir', 'leyes-del-rendimiento', 'particulas-en-gpu'],
      hiperaristas: ['he-performance-microarch-simd-and-roofline'],
      laminas: ['lam-diez-versiones'],
      instrumentos: ['ins-particulas-versiones'],
      rayosx: ['rx-fuerza-con-mascara'],
      terminos: ['volcado-canonico', 'rejilla-de-celdas', 'equivalencia-bit-a-bit'],
      fuentes: [
        '17-2007-nyland-harris-prins-nbody-cuda',
        '04-especificacion-2025-gcc-optimize-strict-aliasing',
        'dive-into-systems-2020-c4-floating-point',
      ],
      hilos: ['particulas'],
    }),
  ],
};

export default volumen6;
