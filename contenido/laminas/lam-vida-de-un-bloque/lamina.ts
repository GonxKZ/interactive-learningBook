import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const norma = (lugar: string) => ({ recurso: '04-especificacion-2024-wg14-c23-n3220', lugar });
const manual = (lugar: string) => ({ recurso: '04-especificacion-2026-gnu-glibc-memory-manual', lugar });
const paginaDeMalloc = (lugar: string) => ({ recurso: '04-especificacion-2025-man3-malloc', lugar });

/** Lo que mide `paginas.c`, el programa que acompaña a la lámina, al pedir 100 MiB de una vez. */
const enElPrograma = (nombre: string, valor: string): Cifra => ({
  nombre,
  valor,
  categoria: 'observacion',
  matiz: 'memoria física de `paginas.c`, con glibc 2.43 en Linux 7.0',
});

const lamina: Lamina = {
  id: 'lam-vida-de-un-bloque',
  titulo: 'De la petición a las páginas',
  pregunta:
    '¿Quién hace cada cosa entre que un programa pide memoria y esa memoria vuelve al sistema operativo?',
  omite: [
    'No se ve cómo elige glibc entre los trozos que tiene libres. De eso trata el capítulo del asignador.',
    'La cabecera y los datos están dibujados a otra escala. En la memoria, ocho bytes junto a cien millones no se verían.',
    'El camino es el de un trozo grande, que en glibc tiene su propia zona de direcciones. Los pequeños comparten una, y por eso sus páginas casi nunca se devuelven al liberarlos.',
  ],
  fuentes: [norma('§7.24.3'), manual('§3.2.3.3'), paginaDeMalloc('NOTES')],
  piezas: [
    {
      id: 'programa',
      padre: null,
      nombre: 'Tu programa',
      categoria: 'norma',
      queEs: 'Lo que tienes que escribir tú, porque ninguna función de la biblioteca lo hace por ti.',
      porQue:
        'Solo el programa sabe qué va a guardar en el trozo, qué valores tiene que tener al principio y cuándo deja de hacer falta.',
    },
    {
      id: 'programa/cuenta',
      padre: 'programa',
      nombre: 'La cuenta de los bytes',
      categoria: 'norma',
      queEs: 'Cuántos elementos por lo que mide cada uno, como en `n * sizeof *p`.',
      porQue: '`malloc` recibe un número de bytes y no sabe de qué tipo es lo que vas a poner.',
      sinElla:
        'Si la multiplicación da la vuelta, `malloc` entrega un trozo pequeño y el programa escribe como si fuera grande.',
      detalle: ['`calloc` recibe los dos números por separado y comprueba la multiplicación.'],
      cita: norma('§7.24.3.2, párr. 3'),
    },
    {
      id: 'programa/comprobar',
      padre: 'programa',
      nombre: '`if (p == nullptr)`',
      categoria: 'norma',
      queEs: 'La pregunta que hay que hacer antes de usar lo que ha devuelto `malloc`.',
      porQue: 'Un nulo es la única manera que tiene `malloc` de decir que no.',
      sinElla: 'El programa escribe en la dirección 0 y muere más abajo, lejos de la causa.',
      cita: norma('§7.24.3, párr. 1'),
    },
    {
      id: 'programa/primeros-valores',
      padre: 'programa',
      nombre: 'Los primeros valores',
      categoria: 'norma',
      queEs: 'Escribir en el trozo antes de leer nada de él.',
      porQue: 'Lo que trae es indeterminado. Puede ser lo que dejó allí otra parte del mismo programa.',
      sinElla:
        'En el ejemplo de la contraseña, el trozo recién pedido todavía llevaba dentro un pedazo de la anterior.',
      detalle: [
        'En C++, `new` pide el sitio y llama al constructor, que es quien pone estos valores.',
        '`calloc` los pone a cero, que a veces es justo lo que hace falta.',
      ],
      cita: norma('§7.24.3.6, párr. 2'),
    },
    {
      id: 'programa/puntero',
      padre: 'programa',
      nombre: 'El puntero `p`',
      categoria: 'norma',
      queEs: 'La variable que guarda la dirección del trozo.',
      porQue: 'El trozo no tiene nombre. Con esta dirección se llega a él, y no hay ninguna otra manera.',
      sinElla: 'Si se pierde sin haber liberado, el trozo sigue ocupado y ya no lo puede liberar nadie.',
      termino: 'propiedad',
      detalle: ['El puntero es de 8 bytes y puede morir mucho antes que el trozo, o mucho después.'],
    },
    {
      id: 'programa/soltar',
      padre: 'programa',
      nombre: 'Soltar lo que hay dentro',
      categoria: 'norma',
      queEs: 'Liberar los trozos a los que apunta este y cerrar los archivos que guarda, antes de liberarlo.',
      porQue: '`free` no mira dentro. Para él son bytes, y no sabe que ocho de ellos son una dirección.',
      sinElla: 'Se libera la caja y se pierde todo lo que solo se podía alcanzar desde ella.',
      detalle: ['En C++ lo hace el destructor, y `delete` lo llama antes de liberar.'],
      capitulo: 'raii',
    },
    {
      id: 'biblioteca',
      padre: null,
      nombre: '`malloc` y `free`, en la biblioteca',
      ingles: 'allocator',
      categoria: 'implementacion',
      queEs:
        'El asignador, un puñado de funciones de la biblioteca de C que corren dentro de tu proceso y llevan la cuenta de qué trozos están ocupados.',
      porQue:
        'Pedirle memoria al núcleo del sistema operativo cuesta una llamada al sistema y viene por páginas enteras. Alguien tiene que comprar al por mayor y repartir al detalle.',
      sinElla: 'Una partícula de 8 bytes costaría una página de 4096 y un viaje al núcleo.',
      capitulo: 'asignador-por-dentro',
      cita: paginaDeMalloc('NOTES'),
    },
    {
      id: 'biblioteca/malloc',
      padre: 'biblioteca',
      nombre: '`malloc(bytes)`',
      categoria: 'norma',
      queEs: 'Busca sitio, lo apunta como ocupado y devuelve su dirección. Ahí acaba su trabajo.',
      porQue: 'No le has dicho qué vas a guardar, así que tampoco puede prepararlo.',
      cita: norma('§7.24.3.6, párr. 2 y 3'),
    },
    {
      id: 'biblioteca/realloc',
      padre: 'biblioteca',
      nombre: '`realloc(p, bytes)`',
      categoria: 'norma',
      queEs:
        'Cambia el tamaño. Si al lado no hay sitio, pide otro trozo, copia lo que había y libera el viejo.',
      porQue:
        'Detrás del trozo puede haber otro, y ese no se puede apartar porque alguien tiene su dirección.',
      sinElla: 'Habría que escribir a mano las tres cosas, pedir, copiar y liberar.',
      detalle: ['Si no consigue memoria devuelve un nulo y el trozo viejo sigue como estaba.'],
      cita: norma('§7.24.3.7, párr. 2 y 3'),
    },
    {
      id: 'biblioteca/free',
      padre: 'biblioteca',
      nombre: '`free(p)`',
      categoria: 'norma',
      queEs: 'Apunta el trozo como libre. No borra lo que hay en él ni cambia lo que vale `p`.',
      porQue: 'Recibe una copia de la dirección, y con ella no puede tocar tu variable.',
      sinElla: 'El trozo sigue ocupado hasta que acaba el proceso, lo use alguien o no.',
      cita: norma('§7.24.3.3, párr. 2'),
    },
    {
      id: 'biblioteca/libres',
      padre: 'biblioteca',
      nombre: 'Los trozos libres',
      categoria: 'implementacion',
      queEs: 'Lo que ya se ha liberado y espera a la próxima petición de este mismo proceso.',
      porQue: 'Volver a dar un trozo que ya estaba en el proceso no necesita al núcleo para nada.',
      sinElla: 'Cada `malloc` acabaría en una llamada al sistema.',
      detalle: [
        'Por eso un programa puede seguir ocupando lo mismo después de liberar, sin que haya ninguna fuga.',
      ],
      cifras: [
        {
          nombre: 'Tras liberar 102 399 trozos',
          valor: '101 MiB',
          categoria: 'observacion',
          matiz: 'siguen en el proceso mientras quede ocupado el último, según `paginas.c`',
        },
      ],
      cita: manual('§3.2.3.3'),
    },
    {
      id: 'trozo',
      padre: null,
      nombre: 'El trozo',
      categoria: 'implementacion',
      queEs: 'Los bytes que te ha dado `malloc` y, delante, los que se guarda para él.',
      porQue:
        'Existe desde que lo pides hasta que lo liberas, y no depende de ninguna función ni de ningún bloque de llaves.',
      termino: 'memoria-dinamica',
    },
    {
      id: 'trozo/cabecera',
      padre: 'trozo',
      nombre: 'Los apuntes de glibc',
      categoria: 'implementacion',
      queEs: 'Cuánto mide el trozo, escrito justo antes del primer byte que puedes usar.',
      porQue: 'A `free` solo le das una dirección. El tamaño tiene que estar en alguna parte, y está aquí.',
      sinElla: '`free` no sabría cuántos bytes quedan libres.',
      detalle: ['Quien escribe por delante del trozo pisa este número, y el programa falla al liberar.'],
      cifras: [
        {
          nombre: 'Ocupa',
          valor: '8 bytes',
          categoria: 'observacion',
          matiz: 'en un trozo pequeño caben 24 bytes, 40 o 56, ocho menos que un múltiplo de 16',
        },
      ],
      capitulo: 'asignador-por-dentro',
    },
    {
      id: 'trozo/datos',
      padre: 'trozo',
      nombre: 'Tus bytes',
      categoria: 'norma',
      queEs:
        'Al menos los que pediste, seguidos y alineados para cualquier tipo corriente que quepa en ellos.',
      porQue: 'Son tuyos desde el primero hasta el último que pediste, y nada más de lo que haya alrededor.',
      cita: norma('§7.24.3, párr. 1'),
    },
    {
      id: 'nucleo',
      padre: null,
      nombre: 'El núcleo del sistema operativo',
      ingles: 'kernel',
      categoria: 'implementacion',
      queEs: 'Reparte la memoria física entre todos los procesos, en páginas de 4096 bytes.',
      porQue: 'Es el único que ve a los demás programas, y quien decide de quién es cada página.',
      capitulo: 'llamadas-al-sistema',
    },
    {
      id: 'nucleo/direcciones',
      padre: 'nucleo',
      nombre: 'Un intervalo de direcciones',
      categoria: 'implementacion',
      queEs:
        'Lo que el núcleo le da a `malloc` cuando se queda sin sitio. Son números, todavía sin memoria detrás.',
      porQue:
        'Linux cuenta con que no todo lo que se pide se va a usar, y no pone memoria hasta que hace falta.',
      sinElla: '`malloc` daría un nulo, como hace cuando el proceso agota sus 128 TiB de direcciones.',
      detalle: [
        'De aquí sale que `malloc` pueda decir que sí a más memoria de la que tiene la máquina, y que el problema aparezca al escribir.',
      ],
      cifras: [enElPrograma('Pedidos 100 MiB', '1 MiB, igual que antes de pedir')],
      cita: paginaDeMalloc('NOTES'),
    },
    {
      id: 'nucleo/paginas',
      padre: 'nucleo',
      nombre: 'Las páginas físicas',
      categoria: 'implementacion',
      queEs: 'La memoria de verdad. Llega página a página, la primera vez que se escribe en cada una.',
      porQue:
        'El procesador avisa al núcleo cuando un programa toca una dirección que no tiene página, y ahí se la pone.',
      sinElla: 'Las direcciones no llevarían a ningún sitio donde guardar nada.',
      cifras: [enElPrograma('Escritos los 100 MiB', '101 MiB'), enElPrograma('Liberados', '1 MiB')],
      capitulo: 'memoria-virtual',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'programa/cuenta',
      hacia: 'biblioteca/malloc',
      explicacion: 'Le da un número de bytes, y de ahí no puede saber para qué son.',
    },
    {
      tipo: 'necesita',
      desde: 'biblioteca/malloc',
      hacia: 'nucleo/direcciones',
      explicacion: 'Solo cuando no le queda ningún trozo libre que sirva.',
    },
    {
      tipo: 'alimenta',
      desde: 'biblioteca/malloc',
      hacia: 'programa/puntero',
      explicacion: 'Devuelve la dirección del primer byte, o un nulo.',
    },
    {
      tipo: 'precede',
      desde: 'programa/comprobar',
      hacia: 'programa/primeros-valores',
      explicacion: 'Escribir en el trozo sin haber mirado es apostar a que hay trozo.',
    },
    {
      tipo: 'transforma',
      desde: 'programa/primeros-valores',
      hacia: 'trozo/datos',
      explicacion: 'Hasta aquí eran bytes indeterminados. Desde aquí son partículas.',
    },
    {
      tipo: 'necesita',
      desde: 'programa/primeros-valores',
      hacia: 'nucleo/paginas',
      explicacion: 'La primera escritura en cada página es la que hace que exista.',
    },
    {
      tipo: 'posee',
      desde: 'programa/puntero',
      hacia: 'trozo',
      explicacion:
        'Quien tiene la dirección y el encargo de liberar es el dueño. En C, eso solo lo sabe quien lee el código.',
    },
    {
      tipo: 'apunta',
      desde: 'programa/puntero',
      hacia: 'trozo/datos',
      explicacion: 'Lleva al primero de tus bytes. Los apuntes de glibc quedan justo delante.',
    },
    {
      tipo: 'describe',
      desde: 'trozo/cabecera',
      hacia: 'trozo/datos',
      explicacion: 'Dice cuánto miden.',
    },
    {
      tipo: 'invalida',
      desde: 'biblioteca/realloc',
      hacia: 'programa/puntero',
      explicacion:
        'Si el trozo se muda, la dirección vieja ya no vale, y tampoco las copias que haya por ahí.',
    },
    {
      tipo: 'precede',
      desde: 'programa/soltar',
      hacia: 'biblioteca/free',
      explicacion: 'Después de `free` ya no se puede leer el trozo para saber qué había que soltar.',
    },
    {
      tipo: 'necesita',
      desde: 'biblioteca/free',
      hacia: 'trozo/cabecera',
      explicacion: 'De ella saca el tamaño, que tú no le has dicho.',
    },
    {
      tipo: 'invalida',
      desde: 'biblioteca/free',
      hacia: 'programa/puntero',
      explicacion: 'La variable sigue guardando la misma dirección, y usarla ya no está definido.',
      cita: norma('§6.2.4, párr. 2'),
    },
    {
      tipo: 'alimenta',
      desde: 'biblioteca/free',
      hacia: 'biblioteca/libres',
      explicacion: 'Un trozo pequeño se queda aquí, a la espera del próximo `malloc`.',
    },
    {
      tipo: 'alimenta',
      desde: 'biblioteca/free',
      hacia: 'nucleo/paginas',
      explicacion: 'Con uno grande, como el de 100 MiB, las páginas vuelven al núcleo en ese momento.',
    },
    {
      tipo: 'alimenta',
      desde: 'biblioteca/libres',
      hacia: 'biblioteca/malloc',
      explicacion: 'De aquí sale la siguiente petición del mismo tamaño, con lo que hubiera dentro.',
    },
    {
      tipo: 'apunta',
      desde: 'nucleo/direcciones',
      hacia: 'nucleo/paginas',
      explicacion:
        'La tabla de páginas del proceso dice qué página hay detrás de cada dirección, si hay alguna.',
    },
  ],
  recorridos: [
    {
      id: 'una-vida-entera',
      titulo: 'Cien mebibytes, de la petición a la vuelta',
      pasos: [
        { pieza: 'programa/cuenta', texto: 'El programa calcula cuántos bytes necesita.' },
        { pieza: 'biblioteca/malloc', texto: '`malloc` mira si tiene libre algo que sirva. No lo tiene.' },
        {
          pieza: 'nucleo/direcciones',
          texto: 'El núcleo le da un intervalo de direcciones. El proceso sigue ocupando lo mismo que antes.',
        },
        { pieza: 'trozo/cabecera', texto: '`malloc` apunta el tamaño delante…' },
        { pieza: 'programa/puntero', texto: '…y devuelve la dirección de lo que va detrás.' },
        { pieza: 'programa/comprobar', texto: 'El programa mira que no sea un nulo.' },
        {
          pieza: 'programa/primeros-valores',
          texto: 'Y escribe los primeros valores. Esto no lo hace nadie más.',
        },
        { pieza: 'nucleo/paginas', texto: 'Con cada página que estrena, el núcleo pone memoria de verdad.' },
        { pieza: 'trozo/datos', texto: 'El trozo se usa todo el tiempo que haga falta.' },
        {
          pieza: 'programa/soltar',
          texto: 'Antes de acabar, el programa suelta lo que el trozo tenga a su cargo.',
        },
        { pieza: 'biblioteca/free', texto: '`free` lee el tamaño y da el trozo por libre.' },
        { pieza: 'nucleo/paginas', texto: 'Como era grande, sus páginas vuelven al núcleo.' },
      ],
    },
    {
      id: 'uno-pequeno',
      titulo: 'Una partícula, que se queda en casa',
      pasos: [
        { pieza: 'biblioteca/malloc', texto: 'Se piden ocho bytes, y glibc da un trozo en el que caben 24.' },
        { pieza: 'trozo/datos', texto: 'Se usa.' },
        { pieza: 'biblioteca/free', texto: 'Se libera.' },
        {
          pieza: 'biblioteca/libres',
          texto:
            'No va al núcleo. Espera aquí. glibc usa los dieciséis primeros bytes para sus apuntes y no toca los demás.',
        },
        {
          pieza: 'biblioteca/malloc',
          texto:
            'La próxima petición de ese tamaño se lo lleva como esté. La contraseña de antes pasaba de dieciséis bytes, y por eso aparecía el final.',
        },
      ],
    },
  ],
};

export default lamina;
