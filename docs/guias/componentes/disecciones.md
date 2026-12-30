# Cómo se hace una disección

Una disección es un programa corto, una declaración o unas líneas de ensamblador que se tocan pieza a pieza. En la página se ve el programa impreso, con una llave en el margen por cada parte de varias líneas. Al tocar un trozo se despliega un papelito que dice qué es, por qué está, qué pasaría si faltara y con qué otras piezas está unido, y esas piezas quedan subrayadas en el programa. Los recorridos son números que se tocan en orden.

En un capítulo, el programa que cabe en una página con su título no se parte. El que no cabe empieza debajo del título y sigue en la página de al lado, cortado entre líneas y con la llave abierta a los dos lados del corte. El papelito se abre en la página que se ha tocado.

Sin JavaScript y en papel, las notas de todas las piezas se leen seguidas debajo del programa, cada una con su línea.

## Dónde va

Un solo archivo, `contenido/disecciones/dis-static.ts`, que se llama como la disección. En el capítulo:

```mdx
<Diseccion id="dis-static" />
```

También tiene su propia página, en `/laminas/dis-static/`, donde `#dentro-de-una-funcion/x` abre esa pieza.

Un capítulo puede nombrarla antes de que esté hecha. Si está en la lista `diseccionesDelVolumenN` del plan, queda un aviso en su sitio. Si no está ni ahí, la construcción se para y dice el archivo, la línea y el nombre más parecido.

## Los datos

```ts
const diseccion: Diseccion = {
  id: 'dis-bucle-de-euclides',
  titulo: 'El bucle de Euclides, pieza a pieza',
  pregunta: '¿Qué parte del programa hace cada cosa que dice la receta?',
  gramatica: 'c',
  texto,
  seLee: 'Mientras `b` no sea 0, haz esto: escribe los dos números…',
  tramos: {
    'bucle/condicion': [{ linea: 1, columna: 7, lineaFinal: 1, columnaFinal: 15 }],
    'bucle/llaves': [
      { linea: 1, columna: 16, lineaFinal: 1, columnaFinal: 17 },
      { linea: 6, columna: 1, lineaFinal: 6, columnaFinal: 2 },
    ],
  },
  piezas: [/* … */],
  relaciones: [/* … */],
  recorridos: [/* … */],
  fuentes: [/* … */],
};
```

| Campo | Qué escribir |
|---|---|
| `texto` | El programa tal cual se lee. Hasta unos 50 caracteres por línea se ve entero en un teléfono de 390 px. La línea que no cabe sigue debajo, más adentro |
| `gramatica` | Con qué se colorea: `c`, `cpp`, `cuda`, `rust`, `java`, `python`, `typescript`, `javascript`, `asm`, `riscv`, `llvm`, `bash` o `txt`, que también vale como `text` |
| `seLee` | El programa entero dicho en voz alta y en español |
| `tramos` | Dónde está cada pieza. Líneas y columnas empiezan en 1 y la última columna no se incluye. Una variable que sale cuatro veces lleva cuatro tramos |

Las piezas, las relaciones y los recorridos se escriben [como en una lámina](laminas.md#una-pieza). Lo que cambia:

- `queEs`, `porQue`, `detalle` y `sinElla` se leen seguidos en el papelito, detrás de «Por qué está.» y «Si faltara.». No empieces repitiendo el nombre de la pieza.
- La `explicacion` de una relación se lee desde las dos piezas. Que se entienda igual desde cualquiera.
- Un paso de recorrido se abre junto a su pieza y sin su nota: tiene que bastarse solo.

## Lo que se comprueba

Todo lo que se comprueba en una lámina y, además, que el programa y las piezas encajen. La construcción se detiene con la lista de lo que falla si:

- una pieza no tiene sitio en el texto, o hay un sitio para una pieza que no existe;
- un tramo cae fuera del texto o está vacío;
- dos piezas se cruzan, porque una empieza dentro de otra y acaba fuera;
- una parte no aparece ni una vez dentro de su madre.

Una pieza puede salir dentro de otra que no es su madre. En `f(x)`, la `x` está dentro de la llamada aunque en el árbol sea una pieza suelta. Al tocar una letra se abre la pieza más pequeña que la contiene.

Para verlo sin construir el sitio:

```bash
pnpm exec vitest run src/ui/anatomia/disecciones.prueba.ts
```

Las pruebas de `pruebas/navegador/disecciones.navegador.ts` tocan en Chrome cada pieza de todas las disecciones de la carpeta, en seis anchos y con la letra al 200 %. La que escribas entra sola. Fallan si a una pieza no se llega tocando o si su papelito se sale de la ventana o la tapa. A una pieza que está cubierta del todo por sus partes se llega desde la nota de cualquiera de ellas, por «Dentro de», y por ahí se sube hasta la de más afuera. Con el teclado hace lo mismo la flecha izquierda. Si es de las que hay que ver, dale una letra propia, como un paréntesis o un signo, o líneas enteras, y tendrá su llave en el margen.
