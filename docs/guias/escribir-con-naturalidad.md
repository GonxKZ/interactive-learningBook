# Escribir con naturalidad

Todo lo que el lector lee en este libro tiene que sonar a una persona que sabe del tema y se lo cuenta a otra: los capítulos, las fichas de las piezas, lo que narran los laboratorios, los botones, los mensajes de error, los títulos del plan.

Wikipedia mantiene una página, [*Signs of AI writing*](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing), con los rasgos que delatan un texto generado por una máquina. Esta guía reúne los que afectan a un libro, adaptados al español, y añade los que más se repiten en los libros técnicos. Aquí ninguno es aceptable.

## De dónde viene el problema

Una máquina escribe lo más probable, y lo más probable sirve para cualquier cosa. «Desempeñó un papel fundamental en la evolución de la informática» puede decirse de Turing, del disquete y del ratón. No informa de nada.

Por eso cambiar «crucial» por «importante» no arregla la frase. Lo que falta es el dato: quién, cuándo, cuánto, en qué máquina, qué dejó de pasar. Cuando una frase te suene a relleno, hazte esta pregunta: **¿podría copiarla tal cual en un capítulo sobre otra cosa?** Si la respuesta es sí, bórrala o pon lo que la hace cierta solo aquí.

| Así no | Así sí |
|---|---|
| La paginación supuso un punto de inflexión en la gestión de la memoria, sentando las bases de los sistemas modernos. | El Atlas de Mánchester, en 1962, tenía 96 KiB de memoria rápida y un tambor seis veces mayor. La paginación permitió que los programas vieran las dos como una sola. |
| Las cachés desempeñan un papel clave en el rendimiento. | Leer de la memoria principal cuesta unos 80 ns. En ese tiempo, este procesador ejecuta más de mil instrucciones. |
| El recolector de basura ofrece numerosas ventajas, aunque también presenta algunos desafíos. | Con un recolector nadie escribe `free`. A cambio, el programa se para de vez en cuando, y tú no decides cuándo. |

## Lo que se cuenta

**Inflar la importancia.** *Papel crucial, pieza clave, pilar, piedra angular, antes y después, punto de inflexión, sentó las bases, legado, testimonio de, refleja una tendencia más amplia, panorama actual, en constante evolución.* Cuenta qué pasó y el lector verá si era importante.

**Decir que algo influyó en el debate.** «Abrió el debate sobre la seguridad de los lenguajes». ¿Quién contestó a quién, dónde y qué dijo?

**Presumir de fuentes.** *Artículo seminal, obra de referencia, el influyente trabajo de, referencia obligada, ampliamente citado.* Di qué demuestra ese artículo y cítalo.

**Rematar la frase con un gerundio que opina.** *…, lo que permite una mayor flexibilidad; …, destacando la importancia de; …, garantizando así; …, facilitando; …, consolidándose como.* Si el efecto existe, merece su propia frase con su causa. Si no, sobra.

**Relacionar sin decir cómo.** *Está relacionado con, se asocia a, en conexión con, está vinculado a.* Di la relación: lo inventó, lo copia, lo sustituye, falla cuando falta.

**Atribuir a nadie.** *Muchos expertos, algunos autores, se considera, es bien sabido, los críticos señalan, diversos estudios.* Nombre, año y cita. Si solo lo dice una persona, lo dice una persona.

**Excusarse en las fuentes.** *La información disponible no permite establecer, no está ampliamente documentado, los detalles son escasos.* Es lo que sale cuando no se ha buscado. Sigue buscando. Si de verdad no se sabe, di quién lo ha buscado, dónde y qué encontró.

**La fórmula de los retos y el futuro.** *A pesar de sus ventajas, se enfrenta a varios desafíos; de cara al futuro; queda mucho camino por recorrer.* Cada capítulo termina en un límite concreto, con su número o su contraejemplo.

**Cubrirse.** *Es importante señalar, cabe destacar, conviene recordar, vale la pena mencionar, hay que tener en cuenta que, debe entenderse como X más que como Y, esto no significa necesariamente que.* Si importa, dilo directamente.

## Las palabras

**Vocabulario de máquina.** Una suelta no pasa nada; tres en un párrafo lo delatan.

- Adjetivos: *crucial, fundamental, esencial, clave, vital, robusto, potente, sólido, profundo, intrincado, meticuloso, vibrante, valioso, duradero, integral, holístico, innovador, revolucionario, fascinante, elegante, multifacético*.
- Verbos: *destacar, subrayar, resaltar, poner de relieve, poner de manifiesto, evidenciar, potenciar, fomentar, impulsar, aprovechar, abordar, adentrarse, sumergirse, profundizar, explorar, desentrañar, navegar, desbloquear, orquestar, empoderar*.
- Nombres abstractos: *panorama, ecosistema, entramado, tapiz, abanico, sinergia, viaje, matices, complejidades, recorrido*.
- Arranques: *además, asimismo, por otro lado, en este sentido, en definitiva, en última instancia, dicho esto, ahora bien* cuando solo sirven de bisagra.

Algunas tienen un uso técnico correcto: la *clave* de una tabla hash, un *recorrido* de un árbol, un consenso *robusto* frente a fallos, los *tipos fundamentales* de C++, una *copia profunda*, *explorar* el espacio de estados. Ahí se quedan, aunque salgan tres en el mismo párrafo. La herramienta no cuenta los nombres registrados en la ontología ni lo que va como código.

**Esquivar el verbo ser.** *Sirve como, actúa como, funciona como, se erige en, se posiciona como, constituye, representa, supone, cuenta con, ofrece, presenta, alberga.* Casi siempre es *es*, *tiene* o *hay*. «La TLB es una caché», no «la TLB actúa como una caché». Que un `int` *represente* los enteros de −2³¹ a 2³¹ − 1 está bien dicho: es lo que hace.

**Definir la palabra en vez de la cosa.** «El término *puntero* hace referencia a…». Un puntero es…

**Cambiar de palabra para no repetirla.** En un libro técnico es un error, además de un vicio: si en una frase pone *puntero* y en la siguiente *referencia*, el lector cree que son dos cosas. Repite la palabra.

**Jerga.** Un tecnicismo necesario se queda, presentado la primera vez y con su nombre en inglés. Lo que sobra es lo demás:

| Evita | Escribe |
|---|---|
| performance, overhead, trade-off, bottleneck | rendimiento, lo que cuesta de más, lo que das a cambio, lo que frena al resto |
| escalar, *out of the box*, *end-to-end*, *best practices*, caso de uso, *pain point* | lo que de verdad ocurre: «con mil clientes tarda lo mismo que con diez» |
| bajo el capó, por debajo, en las tripas | dentro, en la memoria, en el ensamblador: di dónde |
| metáforas del propio libro usadas como si fueran términos | la cosa por su nombre |

## Las frases

**Corregir al lector sin motivo.** *No es X, es Y; no solo X, sino también Y; más que X, Y; Y en lugar de X; no se trata de X, sino de Y.* Es el rasgo más reconocible de todos: se niega algo que nadie había pensado, para que Y suene a hallazgo. Di Y.

Negar es contenido, y hace falta, en dos casos. Uno es deshacer una confusión que la gente tiene de verdad: «`volatile` no sirve para comunicar hilos». Otro es nombrar la alternativa que se descartó, porque eso es la mitad del porqué: «TCP numera bytes en lugar de segmentos, y así puede reenviar lo perdido cortado de otra forma».

**Discutir con nadie.** *Podría pensarse que, habrá quien diga, alguien objetará.* Vale si la gente lo piensa de verdad y el libro lo contesta. Si la objeción se ha inventado para poder responderla, sobra.

**Las cosas de tres en tres.** *Rápido, seguro y fiable. Más simple, más claro, más mantenible.* Enumera lo que haya: si son dos, dos; si son siete, una lista.

**La sentencia final.** *Y ahí está la diferencia. Esa es la clave. El sitio era bueno; el momento, no.* Cerrar cada párrafo con una frase redonda cansa y suena a anuncio. El párrafo termina cuando se acaba la idea.

**El remate con pregunta.** *¿El resultado? Un desastre. ¿La solución? Paginar.* Eso es un anuncio. Una pregunta de verdad es la que se haría alguien que va siguiendo la explicación, y el libro la contesta razonando o deja que la conteste el lector. Cada capítulo sale de una de esas.

**El ritmo de metrónomo.** Frases todas iguales, de entre ocho y veinte palabras, o telegramas seguidos: *Sin copias. Sin esperas. Sin sorpresas.* Al hablar mezclamos frases largas, que llevan su porqué dentro, con otras cortas. Lee en voz alta: si tropiezas o si suena a tambor, reescribe.

**El mismo recorrido en cada apartado.** Primero qué es, después una cuenta, después qué pasaría si faltara y al final una frase redonda. Cada uno por separado está bien, pero al cuarto el lector ya sabe lo que viene. Empieza cada apartado por lo que tenga de raro.

**Frases seguidas que empiezan igual.** *Este cable abre la fila. Este cable sube a 2,20 V. Este cable lo mueve el controlador.* Se juntan en una o dos.

**Punto y coma por todas partes.** Uno por página ya es bastante. Casi siempre es un punto, o un *porque*.

## La página

- **Sin guiones largos (—).** En este libro no se usan. Para un inciso hay comas, paréntesis o dos frases.
- **Negrita** solo para el término que se está definiendo o para una advertencia de verdad. Varias en un párrafo no destacan nada.
- **Nada de listas con título en negrita y dos puntos** para contar algo que es un razonamiento. Las listas son para enumerar cosas sueltas.
- **Títulos como frases**, con mayúscula solo al principio, que digan lo que se aprende. Ni «Ventajas e inconvenientes», ni «Retos y perspectivas», ni «Conclusión».
- **La primera frase no repite el título.** Debajo de «Por qué se vacía sola» no se empieza diciendo que se vacía sola.
- **Sin emojis, sin líneas de separación, sin tablas para dos datos.**
- **Comillas españolas** («así»), y dentro de ellas las “inglesas”.
- **Sin resumen al final** del capítulo ni del apartado. Quien acaba de leerlo no lo necesita. *En resumen, en conclusión, en definitiva, como hemos visto* no aparecen.
- **Los niveles de título van en orden**, sin saltar del segundo al cuarto.

## Las citas y los restos

Una cita inventada es lo peor que puede tener este libro, y las máquinas las escriben con mucho aplomo.

- **Abre la obra y comprueba que dice lo que le atribuyes**, en la página o el apartado que citas. Un libro citado sin página no es una cita.
- **Comprueba cada DOI, ISBN y dirección.** Que el número exista no basta: tiene que llevar a esa obra y no a otra. Una dirección con `utm_source=chatgpt.com` no la ha abierto quien escribe.
- **No dejes restos.** Ni huecos de plantilla (*2025-XX-XX*, *[describe aquí…]*, *INSERT_SOURCE_URL*), ni instrucciones para ti en un comentario, ni marcas de otra herramienta (`contentReference[oaicite:1]`, `turn0search0`), ni una frase cortada a la mitad.

## Hablar con el lector

Tuteo, y nada de frases de asistente: *¡Claro!, espero que te sirva, veamos, vamos a sumergirnos en, en este capítulo exploraremos, como su nombre indica, ¿listo?*

El libro tampoco habla de sí mismo ni presume de cómo está hecho. Un lector no quiere saber que la explicación es rigurosa, honesta o sin huecos: lo nota o no lo nota.

## Lo que sí hace quien escribe

La misma página de Wikipedia señala lo que abunda en los textos escritos por personas y las máquinas esquivan. Úsalo sin miedo:

- Verbos corrientes: *es, hay, tiene, hizo, escribió, usó, probó, murió*. Mejor que *elaboró, utilizó, llevó a cabo, falleció*.
- Afirmaciones rotundas cuando están documentadas: *fue el primero, es el único, nadie lo había medido*.
- Matices de hablar: *muy, bastante, casi, quizá, suele, más o menos*, si de verdad es más o menos.
- *Porque, así que, o sea, por eso, aunque, total, en cambio.* El razonamiento vive en las conjunciones.
- Repetir una palabra, abrir un paréntesis, contar un caso con nombres, reconocer que algo no se sabe y quién ha intentado averiguarlo.
- Alguna gracia, si sale sola.

## Cómo se comprueba

1. `pnpm prosa <archivo>` señala todo lo que una máquina puede reconocer ([qué significa cada aviso](revision-de-estilo.md)). Las fórmulas sin uso legítimo y los restos son errores. Lo que depende del contexto (tríadas, ritmo, densidad de vocabulario) sale como aviso, y hay que mirarlo.
2. Lee el texto en voz alta, de corrido.
3. Lo revisa otra persona solo con esta guía en la mano, sin mirar todavía si el contenido es correcto. Marca cada frase que podría estar en cualquier otro libro.

Quitar la palabra que salta en el paso 1 y dejar la frase igual no cuenta como arreglo.
