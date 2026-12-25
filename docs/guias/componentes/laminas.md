# Cómo se hace una lámina

Una lámina es una ilustración hecha de piezas con nombre. En la página se ve como un grabado. Al tocar una pieza, el dibujo se levanta del papel, y quien lee puede ver con qué se relaciona, entrar en sus partes, seguir un proceso paso a paso o quitarla para saber qué deja de funcionar. Sin JavaScript y en papel están el grabado y el texto de todas las piezas.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../diagramas/una-lamina-oscuro.svg">
  <img src="../../diagramas/una-lamina.svg" alt="Cómo se hace una lámina. Los datos dicen qué piezas hay, cuánto miden y dónde van. Al construir el libro salen impresas como un grabado de líneas: aquí, un módulo de memoria. Cuando alguien toca una pieza, el mismo dibujo se levanta del papel y se separa en placa, chips y bancos. Al tocar fuera de ella, vuelve al papel." width="838">
</picture>

Se hace en dos partes. Los **datos** dicen qué piezas hay, qué es cada una y cómo se relacionan, y de eso trata esta guía. El **montaje** les da forma y tamaño, y tiene [la suya](../laminas-que-se-levantan.md). Puede llegar después, porque los datos no dependen de él. Por qué está hecho así lo cuentan el [ADR 0012](../../adr/0012-laminas-hechas-de-piezas.md) y el [0017](../../adr/0017-laminas-que-se-levantan.md).

## Dónde va

```text
contenido/laminas/lam-organizacion-de-la-dram/
  lamina.ts     los datos: piezas, relaciones, recorridos y fuentes
  montaje.ts    la forma y el tamaño de cada pieza; puede faltar
```

Algunas llevan además `guion.ts`, `relatos.ts` o `casos.ts`, que se explican en la guía del montaje. Si no están, el programa los saca de los otros dos.

La carpeta se llama como la lámina y no hay que darla de alta en ningún sitio. En un capítulo se pone así:

```mdx
<Lamina id="lam-organizacion-de-la-dram" pieza="banco" />
```

`pieza` la abre con esa pieza elegida; `recorrido`, contando ese proceso. Cada pieza tiene además su dirección, `/laminas/lam-organizacion-de-la-dram/#banco`.

Un capítulo puede nombrar una lámina antes de que esté hecha:

| Lo que hay | Lo que se ve en el capítulo |
|---|---|
| Datos y montaje | El grabado, que se levanta al tocarlo |
| Datos, sin montaje | El título, la pregunta y sus piezas en texto |
| Nada, pero está en `laminas` del plan de algún capítulo | Un aviso de que se está haciendo |
| Nada, y tampoco está en el plan | La construcción se para y dice el archivo, la línea y el nombre más parecido |

## Antes de escribir

Contesta a esto en un papel. Si algo no sale, falta leer.

1. ¿Qué pregunta responde? Tiene que ser una sola y concreta, como «¿Cómo encuentra un núcleo Zen 4 los bytes que pide una carga?». Va en `pregunta`.
2. ¿Qué piezas hay y cuál está dentro de cuál?
3. ¿Qué viaja de una a otra?
4. ¿Qué proceso contarías con el dedo sobre el dibujo?
5. ¿Qué dejas fuera? Va en `omite`, y no puede estar vacío: el lector tiene que saber qué no está viendo.

## Una pieza

```ts
{
  id: 'indice',
  padre: 'direccion',
  nombre: 'Índice',
  ingles: 'index',
  categoria: 'implementacion',
  queEs: 'Los bits 11 a 6 de la dirección lineal: un número del 0 al 63 que elige conjunto.',
  porQue: 'Si una línea pudiera estar en cualquier sitio de la L1, habría que mirar los 32 KiB enteros.',
  sinElla: 'La L1 tendría que comparar la dirección con sus 512 líneas en cada carga.',
  cita: guia('§2.6.2.3, p. 19'),
}
```

| Campo | Qué escribir |
|---|---|
| `id` | Corto y sin la madre delante: `indice`, y no `direccion-indice`. No cambies el de una pieza publicada, porque los capítulos la enlazan |
| `padre` | La pieza que la contiene, o `null` si es de primer nivel |
| `nombre` | Lo que se lee en el dibujo. Hasta tres palabras |
| `categoria` | Qué clase de verdad es: lo dice un estándar, lo hace una implementación concreta, es un dibujo para entenderse… Las opciones están en `src/domain/epistemologia/categoria.ts` |
| `queEs` | Una frase que entienda quien no ha oído nunca el nombre |
| `porQue` | Qué problema obligó a inventarla |
| `sinElla` | Qué deja de funcionar, o cuánto empeora. Obligatorio si otra pieza la necesita |
| `detalle` | Lo demás que merece la pena, un párrafo por entrada |
| `casos` | Qué ocurre en cada situación: está llena, falta el dato, el acceso cruza dos líneas. Van explicados más abajo |
| `cifras` | Cada número con su clase de verdad, su matiz («en Zen 4», «con páginas de 4 KiB») y su cita |
| `termino`, `capitulo`, `hito` | Dónde se define, dónde se explica a fondo y cuándo apareció |
| `abre` | La lámina que la enseña por dentro. Si las dos dicen cuánto miden en `metros`, la de dentro no puede ser mayor |

### Casos

Una pieza se entiende cuando se sabe qué hace en cada situación. Cada caso dice cuándo se da y qué pasa entonces:

```ts
casos: [
  {
    cuando: 'La fila ya estaba abierta',
    pasa: 'El primer dato sale en 13,75 ns.',
    cita: guia('§2.2, p. 3'),
    recorrido: 'leer-de-la-fila-abierta',
  },
],
```

`recorrido` es opcional. Nombra uno de los recorridos de la lámina, y entonces el lector toca el caso y lo ve ocurrir. Pon los casos normales y también los raros: qué pasa cuando no cabe, cuando llega tarde o cuando no hay.

### Lo que se lee de ella

Con esos campos se compone lo que el lector ve al llegar a la pieza, en este orden: qué es, por qué está, qué ocurre en cada caso, con qué está unida, sus cifras y qué pasaría si faltara. Lo hace `relatoDe`, en `src/domain/anatomia/relato.ts`. Si una pieza pide que se cuente mejor, se le escribe un relato a mano y sustituye al compuesto. Sus marcas están explicadas en ese archivo.

### Cantidades

El dibujo cuenta las cosas de verdad. Si una cola tiene 64 entradas, se dibujan 64 cuando el lector se acerca lo bastante. Para eso hay tres campos, y no son lo mismo:

```ts
// Hay ocho piezas iguales a esta. Se explica una vez y vale para todas.
familia: { cuantas: 8, seDistinguenPor: 'su posición en el conjunto' },

// Dentro de esta caben 64 conjuntos de 8 vías de 64 bytes.
cabida: [
  { cuantos: 64, de: 'conjuntos' },
  { cuantos: 8, de: 'vías' },
  { cuantos: 64, de: 'bytes' },
],

// Ocupa los bits 6 a 11 de algo que se mide en bits. Los dos extremos cuentan.
ocupa: { regla: 'bits de la dirección', desde: 6, hasta: 11 },
```

Las direcciones de memoria van en hexadecimal y entre comillas: `desde: '0x7ffff7fc1000'`. Un número así de grande perdería cifras si se escribiera sin ellas.

### Lo que se coge con las manos

Al desmontar una lámina en el papel, el dibujo tiene que saber de qué es cada pieza y qué la sujeta:

```ts
material: 'cobre',
union: { a: 'placa', con: 'soldadura', explicacion: 'Por el estaño pasa la corriente.' },
```

`material` se pone en la pieza de fuera y vale para las de dentro mientras no digan otro. Los que hay están en `src/domain/montaje/montaje.ts`. Si nadie dice ninguno, es de papel, que es lo que toca para una idea o una estructura de datos.

`union` lleva a su madre o a una hermana. Las clases están en `src/domain/anatomia/union.ts`. La explicación se lee en el momento de separarlas, así que cuenta qué pasa por ahí o por qué hace falta. De las uniones sale el orden en que se desmonta: antes lo que no sujeta a nadie. Las partes de un chip son un solo cristal. No les pongas unión, y di en `omite` que se separan solo para verlas.

## Las relaciones

```ts
{
  tipo: 'alimenta',
  desde: 'l2',
  hacia: 'l1d',
  explicacion: 'Cuando la línea no está en la L1, la L2 la envía por un camino de 32 bytes.',
}
```

Hay dieciséis verbos y están en `src/domain/anatomia/relacion.ts`. Cada uno se lee desde los dos lados: «entrega datos a» y «recibe datos de». La `explicacion` dice qué viaja o qué se rompe. Repetir el verbo no explica nada. Si en tu materia hay un nombre más preciso, como *synchronizes-with*, va en `matices`.

En una lámina, el matiz lleva además `detras`: lo que se lee detrás del nombre de la otra pieza cuando se cuenta con qué está unida esta. Se escribe en las dos direcciones, y «esto» es la pieza de la que se habla:

```ts
detras: { directa: 'adonde va su corriente', inversa: 'de donde viene su corriente' },
```

Sin él se diría lo del verbo común, y por un cable de alimentación no van datos.

`necesita` tiene efectos. Cuando el lector quita una pieza, cae todo lo que la necesita, y lo que necesitaba a eso. Una caché que falta no estropea nada: el programa va más lento. Eso se cuenta en `sinElla`, sin `necesita`. Si algo aguanta mientras queden dos de tres, díselo con `quorum: { grupo: 'réplicas', minimo: 2 }` en cada una de las tres relaciones.

Una relación puede acabar en una pieza de otra lámina con `enLamina`. El vínculo se ve también desde allí, sin escribirlo dos veces.

## Los recorridos

Un recorrido cuenta un proceso, pieza a pieza. Hace falta uno por lo menos, de dos pasos o más.

```ts
{
  id: 'acierto',
  titulo: 'Una carga que encuentra su línea',
  pasos: [
    { pieza: 'direccion', texto: 'La instrucción pide 8 bytes que empiezan en una dirección.' },
    { pieza: 'indice', texto: 'Seis bits de esa dirección dicen en qué conjunto mirar.' },
  ],
}
```

Cada paso se lee solo, con su pieza delante. Entre un paso y el siguiente viaja algo por el dibujo, así que conviene que haya una relación que una las dos piezas. Los recorridos que sirven suelen contrastar: uno en el que todo va bien y otro en el que falla.

## Cómo se comprueba

```sh
pnpm pruebas src/ui/anatomia                           # los datos
pnpm pruebas pruebas/laminas -t lam-linea-de-cache     # el montaje: que se lea, que quepa y que nada se tape
pnpm prosa contenido/laminas/lam-linea-de-cache/lamina.ts
pnpm dev                                               # y se mira en su capítulo
```

La construcción se para, y dice por qué, si:

- hay una pieza sin `queEs` o `porQue`, o una sin partes que no se relaciona con nada;
- falta `sinElla` en una pieza que otra necesita;
- una cabida no es un número entero o no dice de qué;
- un trozo se sale del de su madre, o pisa el de una hermana en la misma regla;
- no hay recorridos, o alguno pasa por una pieza que no existe;
- un caso está repetido, a medio escribir o pide un recorrido que no existe;
- una unión lleva a una pieza que no es su madre ni su hermana, se cierra en círculo o usa papel para coger lo que no lo es;
- `abre` lleva a una lámina que no existe, que es mayor o que acaba volviendo a esta.

Con montaje se comprueba además que estén todas las piezas, que cada parada se vea desde su cámara en el libro abierto y en un teléfono, que la letra no baje de su mínimo y que dos momentos de un recorrido no se vean iguales.

## Errores típicos

El más grave es una cifra sin fuente. Si no está en la biblioteca, no se pone, y `omite` dice que no se sabe. Le sigue la cita que no dice eso: quien vaya a ese apartado y a esa página tiene que encontrar allí el número.

Mezclar modelos también engaña. «Un núcleo moderno» no tiene 320 entradas de nada. Las tiene el de Zen 4. Escoge uno y nómbralo.

Si una pieza no sale en ningún recorrido ni en ninguna relación, sobra o falta contar para qué está. Y si `queEs` suena a índice de manual, léelo en voz alta e imagina que se lo cuentas a alguien que no sabe del tema.

## Las láminas planas

Las cinco primeras que se hicieron tienen también un `dibujo.tsx`, un dibujo plano compuesto con `src/ui/dibujo/primitivas.tsx`. Es el que enseñan en su propia página, `/laminas/lam-linea-de-cache/`, donde caben todas las piezas a la vez con sus vínculos. En el capítulo se ve el montaje, como en las demás.

No hace falta escribirlo para una lámina nueva. Si tocas una de esas cinco, los dos dibujos salen de los mismos datos: cambia `lamina.ts` y mira que ninguno se quede atrás. `pruebas/navegador/laminas.navegador.ts` abre los planos en Chrome, elige cada pieza y da cada paso, en seis anchos y en los dos temas.
