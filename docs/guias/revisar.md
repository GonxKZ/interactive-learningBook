# Cómo se revisa

Revisar es **intentar demostrar que el trabajo está mal**. Quien revisa no es quien ha escrito y no da por buena una afirmación que no haya comprobado. La carga de la prueba es del autor.

Un simulador incorrecto o una cita falsa hacen más daño que un capítulo que falta, porque enseñan un error con aspecto de demostración.

## Reglas comunes

1. **Ejecuta, no supongas.** Un defecto se demuestra con una orden y su salida, una cita del documento, una captura o una secuencia de pasos que lo reproduce.
2. **Desconfía del informe del autor.** «Todas las pruebas pasan» es una afirmación; compruébala.
3. **Busca activamente.** Para cada afirmación, pregúntate en qué caso sería falsa y prueba ese caso.
4. **Corrige tú lo menor y devuelve lo demás.** Una errata, una frase, un nombre o una prueba que falta los arregla quien revisa, en commits propios y atómicos sobre la rama del PR, y los enumera en su informe. Así el autor no espera otra ronda por una coma. Lo bloqueante y lo importante vuelven al autor con la prueba que los demuestra y una idea de cómo resolverlos, porque arreglarlos exige saber lo que él sabe. Si dudas de si algo es menor, no lo es.
5. **No inventes defectos para justificar la revisión.** Si tras buscar en serio no encuentras nada grave, dilo y explica qué has comprobado.

## Gravedad

| Nivel | Qué es | Efecto |
|---|---|---|
| **Bloqueante** | Enseña algo falso, cita algo que la fuente no dice, incumple la licencia, pierde datos, rompe la construcción o deja a alguien sin poder usarlo | No se fusiona |
| **Importante** | Hueco en la explicación, tema tratado por encima, interacción que no enseña, prueba que no prueba, presupuesto incumplido, texto que suena a máquina | No se fusiona |
| **Menor** | Mejora real que no engaña ni estorba a nadie | La corrige quien revisa, en un commit suyo |

## Seis miradas

### 1. El lector ingenuo

Lees en orden y **no sabes nada** que no esté en capítulos anteriores. Tu trabajo es detectar cada punto en el que tendrías que creerte algo.

- ¿Qué palabra, símbolo, sigla u operador aparece sin haberse explicado?
- ¿Qué «por tanto», «claramente» o «entonces» no se sigue de lo anterior?
- ¿Qué pregunta te haces al leer un párrafo que el capítulo nunca responde?
- ¿Dónde hay más de dos pantallas sin nada que tocar? ¿Qué elemento interactivo no te ha enseñado nada?
- Al terminar, resuelve los ejercicios **solo con lo leído**. ¿Se puede?
- Explica el capítulo con tus palabras. ¿Qué no sabrías explicar?

### 2. El experto hostil

Sabes más que el autor y quieres probar que se equivoca.

- Abre **cada** fuente citada por el lugar citado. ¿Dice eso? ¿En esa versión?
- ¿Alguna implementación se presenta como garantía? ¿Alguna medida como ley?
- Para cada regla, busca el caso límite que la rompe: la plataforma rara, el tamaño cero, el desbordamiento, el segundo hilo.
- Compila y ejecuta cada ejemplo. Cambia las opciones. ¿Sigue siendo cierto lo que dice el texto?
- ¿Fechas, autorías y orden de los hechos? ¿Invención, implementación y norma están separadas?
- ¿Qué tema importante, que un especialista echaría en falta, no aparece?
- ¿Hay frases demasiado cercanas a una obra ajena?

### 3. El revisor de código

- ¿Las pruebas fallan cuando el código está mal? Rompe tú una línea y míralo.
- ¿Qué propiedad general no se ha escrito? ¿Qué entrada no se genera nunca?
- ¿El motor coincide con una implementación independiente o con la máquina real?
- ¿Cada estado alcanzable cumple los invariantes? ¿Qué secuencia de acciones nadie ha probado?
- ¿Respeta las capas? ¿Hay lógica del dominio escondida en un componente?
- ¿Se puede simplificar sin perder nada?

### 4. El revisor visual y de interacción

Lo usas de verdad, con capturas.

- Ratón, teclado, pantalla táctil, lector de pantalla, 320 px de ancho, texto al 200 %, movimiento reducido, alto contraste, impresión.
- Interrumpe cada animación a mitad. ¿Continúa con naturalidad?
- ¿Cada pieza dibujada responde? ¿Su ficha enseña algo que el rótulo no decía? ¿Se puede ir y volver por cada relación?
- ¿Parece un libro y un instrumento, o una plantilla?
- ¿Algo se solapa, se corta, salta o se queda sin contraste? La auditoría automática ([ADR 0014](../adr/0014-auditoria-visual.md)) ya ha pasado: busca lo que ella no ve.

### 5. El revisor de rendimiento

- Mide, en compilación de producción: LCP, INP, CLS, TBT, peso inicial de JavaScript.
- ¿Algo se anima fuera de `transform`, `opacity` y `clip-path`? ¿Hay trabajo fuera de pantalla?

### 6. El oído

Solo miras cómo suena. Con la guía [escribir con naturalidad](escribir-con-naturalidad.md) en la mano, lees en voz alta todo lo que ve el lector: el capítulo, las fichas, la narración de los laboratorios, los botones y los avisos. Que el contenido sea correcto es asunto de otro.

- ¿Qué frase podría ir tal cual en un capítulo sobre otra cosa?
- ¿Dónde se corrige al lector sin que nadie hubiera dicho lo contrario?
- ¿Qué párrafos terminan con una frase redonda que no añade nada?
- ¿Qué palabra no diría nunca una persona que se lo estuviera contando a otra?
- ¿Hay tecnicismos sin presentar, o metáforas del propio libro usadas como si fueran términos?

Antes de leer, pasa `pnpm prosa` por los archivos: lo que reconoce una máquina ya no hace falta buscarlo a oído ([qué significa cada aviso](revision-de-estilo.md)).

Si la frase dice lo que tiene que decir y solo suena mal, reescríbela tú. Si le falta un dato, devuélvela y di cuál: quien la escribió lo sabe o sabe dónde está, y una frase hueca con mejor sonido sigue hueca.

## PR que tocan `datos/ortografia/`

La integración continua no tiene la biblioteca, así que no compara las correcciones de ortografía con los textos originales del grafo. Solo comprueba la forma del archivo y el sello, y el sello no descubre que se ponga o se quite una tilde, una eñe o una diéresis, ni un cambio hecho a propósito con el sello rehecho (los detalles están en `herramientas/ortografia/sello.ts`).

Antes de fusionar un PR que toque `datos/ortografia/`, quien revisa ejecuta `pnpm ortografia` con la biblioteca en disco, o con `BIBLIOTECA_RAIZ` apuntando a ella. La orden tiene que decir «Con la biblioteca en disco» y terminar sin defectos.

Este paso sobrará cuando la instantánea de la biblioteca guarde los textos originales del grafo y la integración continua compare con ella.

## Informe

```markdown
## Veredicto: RECHAZADO | APROBADO

### Bloqueantes
1. **archivo:línea.** Qué está mal.
   Demostración: orden, cita o pasos, con el resultado obtenido.
   Debería: qué tendría que ser cierto.

### Importantes
### Menores
- Lo corregido por quien revisa, con su commit.

### Comprobado sin encontrar defectos
- Qué has intentado romper y cómo.
```

El autor lee los commits de quien ha revisado y responde a cada punto que le ha vuelto: lo corrige o demuestra que no es un defecto. La segunda mirada se limita a lo cambiado. Si algo sigue abierto después, decide quien coordina y lo deja escrito.
