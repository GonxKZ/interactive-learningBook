# 0017. Las láminas se levantan de la página

**Estado:** aceptada · **Fecha:** 2026-12-22 · Cambia una de las alternativas que descartaba el [ADR 0012](0012-laminas-hechas-de-piezas.md)

## Contexto

El ADR 0012 decidió que cada ilustración está hecha de piezas, y descartó las escenas en tres dimensiones: se leen peor, no se imprimen y dejan fuera a quien usa el teclado. El motivo sigue siendo bueno para una escena que sustituye al dibujo.

Un módulo de memoria, sin embargo, son cosas dentro de cosas, a tamaños que van de trece centímetros a unas decenas de nanómetros. En un dibujo plano hacen falta cinco láminas para bajar por ellos, y el lector tiene que recordar qué rectángulo de una es la página entera de la siguiente. Lo que cuesta entender es justo ese paso.

## Decisión

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/una-lamina-oscuro.svg">
  <img src="../diagramas/una-lamina.svg" alt="Cómo se hace una lámina. Los datos dicen qué piezas hay, cuánto miden y dónde van. Al construir el libro salen impresas como un grabado de líneas: aquí, un módulo de memoria. Cuando alguien toca una pieza, el mismo dibujo se levanta del papel y se separa en placa, chips y bancos. Al tocar fuera de ella, vuelve al papel." width="838">
</picture>

**El dibujo es una estampa, y la estampa se levanta.** En reposo, la página lleva un grabado de líneas en SVG, como el de un libro impreso. Al tocar una pieza, el grabado se despega del papel, toma volumen y materia y va hasta ella. Al tocar fuera, o al pasar la página, vuelve a ser el mismo grabado.

**Los dos salen del mismo dato.** Un `Montaje` (`#dominio/montaje/`) dice qué sólidos hay y dónde. `#dominio/grabado/` lo imprime al construir el sitio, y el motor lo pinta en el navegador con la misma cámara y las mismas líneas. Por eso, al levantarse, no hay salto.

**La estampa no necesita al motor.** Sin JavaScript, sin WebGL, en papel y para un lector de pantalla están el grabado, los nombres alrededor y el texto entero de cada pieza. El motor se pide la primera vez que alguien acerca la mano al dibujo.

**Lo que se lee lo escribe una persona.** Cada pieza tiene un relato: qué es, de qué está hecha, qué la pone en marcha, qué le puede pasar y qué ocurriría si faltara. Está con la letra del libro, debajo del dibujo. Dentro del relato, cada palabra que nombra otra pieza lleva a ella.

**Un caso es un estado calculado, no una animación.** Leer una fila, refrescarla o estropear la de al lado son listas de estados: qué fila está abierta y cuánta carga queda en cada celda. El dibujo de cada instante sale de esos números, así que se puede parar, volver atrás y entrar por cualquier paso.

**Todo es función del tiempo.** Un viaje entre dos piezas se calcula entero al empezar. Quien pide menos movimiento ve las mismas paradas sin el trayecto, y una máquina lenta pinta menos imágenes pero no tarda más.

## Alternativas descartadas

- Un vídeo. No se puede tocar, pesa más que el motor y cuenta un solo camino.
- Una fotografía de la escena en lugar del grabado. Al ampliarla se ve borrosa, hay que hacer una por tema y tamaño, y sus piezas no se pueden señalar.
- Una lámina plana por cada tamaño. Sigue siendo lo adecuado cuando no hay nada dentro que ver: una tabla, un registro o una declaración de C no ganan nada con volumen.

## Consecuencias

Hacer una lámina así cuesta días: hay que modelar cada nivel, elegir desde dónde se mira cada pieza, escribir su relato y calcular sus casos. Merece la pena cuando lo que se explica está dentro de otra cosa. La [guía](../guias/laminas-que-se-levantan.md) cuenta cómo se hace.

El grabado va dentro del HTML, y pesa. Solo se graba lo que se ve, y las líneas no se juntan más de lo que distingue una imprenta.
