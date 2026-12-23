# Cómo se hace una lámina

Una lámina es una ilustración hecha de piezas con nombre. El lector señala una pieza para ver con qué se relaciona, lee lo que se sabe de ella, entra en sus partes, sigue un proceso paso a paso o la quita para ver qué deja de funcionar. Sin JavaScript y en papel se lee entera: el dibujo lleva números y debajo está la leyenda completa.

Tú escribes los **datos**: qué piezas hay, qué es cada una y cómo se relacionan. El dibujo va aparte y puede llegar después, porque los datos no dependen de él. Por qué está hecho así lo cuenta el [ADR 0012](../../adr/0012-laminas-hechas-de-piezas.md).

## Dónde va

```text
contenido/laminas/lam-linea-de-cache/
  lamina.ts     los datos
  dibujo.tsx    el dibujo; puede faltar
```

La carpeta se llama como la lámina y no hay que darla de alta en ningún sitio. En un capítulo se pone así:

```mdx
<Lamina id="lam-linea-de-cache" pieza="indice" />
```

`pieza` la abre con esa pieza elegida; `recorrido`, contando ese proceso. Cada pieza tiene su dirección: `/laminas/lam-linea-de-cache/#indice`.

Un capítulo puede nombrar una lámina antes de que esté hecha:

| Lo que hay | Lo que se ve en el capítulo |
|---|---|
| Datos y dibujo | La lámina |
| Datos, sin dibujo | El título, la pregunta y sus piezas en texto. No sale en el atlas |
| Nada, pero está en `laminas` del plan de algún capítulo | Un aviso de que se está haciendo |
| Nada, y tampoco está en el plan | La construcción se para y dice el archivo, la línea y el nombre más parecido |

## Antes de escribir

Contesta a esto en un papel. Si algo no sale, falta leer.

1. ¿Qué pregunta responde? Una sola y concreta: «¿Cómo encuentra un núcleo Zen 4 los bytes que pide una carga?». Va en `pregunta`.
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
pnpm vitest run src/ui/anatomia     # los datos y, si lo hay, el dibujo
pnpm prosa contenido/laminas/<id>/lamina.ts
pnpm dev                            # y se mira en /laminas/<id>/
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

Con dibujo se comprueba además que estén todas las piezas, que cada una esté dentro de su madre y que ningún rótulo pise a otro. Luego `pruebas/navegador/laminas.navegador.ts` abre la lámina en Chrome, elige cada pieza, entra en cada una y da cada paso, en seis anchos y en los dos temas.

## Errores típicos

El más grave es una cifra sin fuente. Si no está en la biblioteca, no se pone, y `omite` dice que no se sabe. Le sigue la cita que no dice eso: quien vaya a ese apartado y a esa página tiene que encontrar allí el número.

Mezclar modelos también engaña. «Un núcleo moderno» no tiene 320 entradas de nada. Las tiene el de Zen 4. Escoge uno y nómbralo.

Si una pieza no sale en ningún recorrido ni en ninguna relación, sobra o falta contar para qué está. Y si `queEs` suena a índice de manual, léelo en voz alta e imagina que se lo cuentas a alguien que no sabe del tema.

## El dibujo

El que se imprime y se ve sin JavaScript está en `dibujo.tsx` y se compone con `src/ui/dibujo/primitivas.tsx`:

- `<Lienzo ancho alto titulo descripcion>` fija las medidas y lo que oye quien no ve el dibujo.
- `<Bloque pieza x y ancho alto rotulo detalle>` es una caja. Lo que va dentro se coloca respecto a ella, y con `pieza` se une a su texto.
- `<Celdas>`, `<Bus>`, `<Flecha>`, `<Cota>`, `<Rotulo>` y `<Capa>` son las rejillas, los caminos con su anchura, los trazos, las medidas y las notas.

Los vínculos los traza el programa al construir, y rodea con ellos las piezas y los rótulos. Deja 20 unidades libres entre las que se unen. Los colores y los tamaños de letra salen de los tokens. Si un rótulo no cabe, ensancha su bloque o lleva el detalle a su texto.

En el libro, el dibujo encoge hasta entrar entero en la página con su título, y no se desliza nunca. Un nombre que se quedaría en menos de 11 píxeles deja en su sitio el número de la pieza, que es el de su ficha. Si en la pieza no cabe ni el número, la representa la que la contiene: al tocarla se abre su ficha, con la lista de las de dentro. Tú no tienes que hacer nada para esto, salvo dejar sitio. En una página de 340 píxeles, una pieza de menos de 20 de ancho se queda sin número.

El verbo de un vínculo no se escribe encima de otra línea que se vea a la vez. Si no encuentra sitio se queda sin escribir, y se lee al tocar la línea.

Quien dibuje de otra manera, por ejemplo en un lienzo, tiene en `src/ui/anatomia/dibujante.ts` lo que el controlador le va a pedir, y en `src/ui/anatomia/_pruebas/lienzo.ts` el ejemplo más corto que lo cumple.
