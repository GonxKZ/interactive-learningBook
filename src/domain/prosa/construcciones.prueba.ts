import { describe, expect, it } from 'vitest';
import { dato, elemento, rotulo, titulo } from './_pruebas/documentos.ts';
import { fragmentosDe, hallazgosDe } from './_pruebas/revision.ts';
import {
  corregirAlLector,
  definirLaPalabra,
  gerundioDeEfecto,
  gerundioValorativo,
  noEsXEsY,
  remateConPregunta,
  preguntaYRespuesta,
  relacionVaga,
  sentenciaFinal,
  serEsquivado,
  telegramas,
  triada,
} from './construcciones.ts';
import type { Regla } from './regla.ts';

function detecta(regla: Regla, casos: readonly (readonly [string, string])[]): void {
  for (const [texto, esperado] of casos) expect(fragmentosDe(regla, texto), texto).toEqual([esperado]);
}

function calla(regla: Regla, textos: readonly string[]): void {
  for (const texto of textos) expect(fragmentosDe(regla, texto), texto).toEqual([]);
}

describe('«No es X, es Y»', () => {
  it('detecta la negación seguida del mismo verbo en la misma frase', () => {
    detecta(noEsXEsY, [
      ['Un puntero no es una dirección: es una promesa.', 'no es una dirección: es'],
      ['La pila no crece hacia arriba, crece hacia abajo.', 'no crece hacia arriba, crece'],
      ['Esa caché no guarda datos; guarda traducciones.', 'no guarda datos; guarda'],
      ['El núcleo no lo copia en disco, lo copia en memoria.', 'no lo copia en disco, lo copia'],
    ]);
  });

  it('es un aviso, porque negar una confusión que el lector tiene de verdad es contenido', () => {
    expect(
      hallazgosDe(
        noEsXEsY,
        '`volatile` no sirve para comunicar hilos: sirve para hablar con el hardware.',
      ).map((hallazgo) => hallazgo.gravedad),
    ).toEqual(['aviso']);
  });

  it('no confunde dos capacidades ni un sujeto escrito como código', () => {
    calla(noEsXEsY, [
      'Si bien no puede prevenir los bloqueos, puede detectarlos.',
      'Dado que un archivo no puede pertenecer a más de un grupo, puede hacer falta crear otros.',
      'Ya no tiene que comprobar nada (se simplifica), `intermediario()` tiene más trabajo.',
      'No debe hacerlo así, debe pedir permiso.',
      'Como no es primo, es compuesto.',
    ]);
  });

  it('con un pronombre delante, el verbo que se repite es el de después', () => {
    calla(noEsXEsY, [
      'El programa no lo usa al ejecutarse; lo lee el depurador.',
      'No la eliges escribiendo un número: la decide la forma en que creas el objeto.',
    ]);
  });

  it('no confunde los contrastes con «sino», las preposiciones repetidas ni «es decir»', () => {
    calla(noEsXEsY, [
      'No es un espejo, sino un portal.',
      'Lo hizo no para cobrar, sino para aprender.',
      'No es lo mismo, es decir, cambia el tipo.',
      'No es `int`, es `long`.',
      'No es rápido. Es correcto.',
      'La pila no crece y el montículo sí.',
    ]);
  });
});

describe('corregir al lector', () => {
  it('detecta los contrastes que corrigen lo que nadie había dicho', () => {
    detecta(corregirAlLector, [
      ['No se trata de copiar, sino de compartir.', 'No se trata de copiar, sino de'],
      ['No se trata de velocidad. Se trata de orden.', 'No se trata de velocidad. Se trata de'],
      ['Más que un lenguaje, C es una forma de pensar.', 'Más que un lenguaje,'],
      ['No solo copia los datos, sino también los permisos.', 'No solo copia los datos, sino también'],
      ['Y no solo eso: también avisa.', 'no solo eso:'],
      ['Su objetivo es la seguridad, no la comodidad.', ', no la comodidad.'],
      ['Mide una referencia, no un objeto.', ', no un objeto.'],
      [
        'No mide cuánto vive un objeto. Es una propiedad de la referencia.',
        'No mide cuánto vive un objeto. Es',
      ],
      ['No es un espejo, sino un portal.', 'No es un espejo, sino'],
      ['El núcleo no lo copia, lo comparte.', 'no lo copia, lo comparte'],
      ['No se discuten, se aprovechan.', 'No se discuten, se aprovechan'],
    ]);
  });

  it('no confunde las negaciones corrientes', () => {
    calla(corregirAlLector, [
      'No es sino una copia.',
      'Se trata de una copia.',
      'Es más que suficiente, no hace falta otra.',
      'El proceso no termina, no libera nada y sigue.',
      'Si no hay hueco, no la escribe.',
      'No funciona. Hay que reiniciar.',
      'No solo eso.',
      'Los hilos comparten direcciones y los procesos, al ser independientes, no lo hacen.',
      'Dado que no se puede modificar el agente, se implementan tres hilos.',
    ]);
  });
});

describe('gerundios', () => {
  it('detecta el gerundio que opina sobre lo que se acaba de decir', () => {
    detecta(gerundioValorativo, [
      ['Linux adoptó el diseño, destacando su sencillez.', ', destacando'],
      ['Se reescribió en 1973, poniendo de relieve su portabilidad.', ', poniendo de relieve'],
      ['Ganó terreno, consolidándose como estándar.', ', consolidándose'],
      ['Añadió un nivel, marcando un hito.', ', marcando un hito'],
      ['Se cargan juntos, contribuyendo a un mayor rendimiento.', ', contribuyendo a'],
      ['Cada proceso tiene su espacio, garantizando así el aislamiento.', ', garantizando así'],
      ['Se usa en todas partes, reflejando su importancia.', ', reflejando su importancia'],
      ['Se usa en todas partes, lo que subraya su valor.', ', lo que subraya'],
      ['Nadie lo cambió, lo que pone de manifiesto su acierto.', ', lo que pone de manifiesto'],
    ]);
  });

  it('el gerundio que encadena un efecto es un aviso aparte', () => {
    detecta(gerundioDeEfecto, [
      ['Divide la memoria en páginas, permitiendo compartirlas.', ', permitiendo'],
      ['Guarda los registros, lo que permite reanudar el proceso.', ', lo que permite'],
      ['Agrupa los bloques, facilitando la búsqueda.', ', facilitando'],
      ['Usa semáforos, asegurando la exclusión mutua.', ', asegurando'],
    ]);
    expect(
      fragmentosDe(gerundioDeEfecto, 'Cada proceso tiene su espacio, garantizando así el aislamiento.'),
    ).toEqual([]);
  });

  it('no confunde los gerundios que cuentan lo que pasa', () => {
    calla(gerundioValorativo, [
      'Sigue copiando bytes, destacado en rojo.',
      'El reflejo, reflejando la luz, se ve.',
      'Lo copia reflejando cada cambio en disco.',
    ]);
    calla(gerundioDeEfecto, [
      'Permitiendo la escritura, el archivo cambia.',
      'El núcleo sigue permitiéndolo.',
    ]);
  });
});

describe('ser esquivado', () => {
  it('detecta los rodeos para no escribir «es» o «tiene»', () => {
    detecta(serEsquivado, [
      ['La TLB actúa como una caché de traducciones.', 'actúa como una'],
      ['La galería sirve como espacio expositivo.', 'sirve como'],
      ['El procesador cuenta con varias TLB.', 'cuenta con varias'],
      ['La placa cuenta con 4 núcleos.', 'cuenta con 4'],
      ['El montículo alberga los objetos dinámicos.', 'alberga'],
      ['Ofrece una amplia gama de opciones.', 'Ofrece una amplia gama'],
      ['Presenta numerosas ventajas.', 'Presenta numerosas ventajas'],
      ['Constituye un elemento esencial del núcleo.', 'Constituye un elemento'],
      ['Representa un avance notable.', 'Representa un avance'],
      ['Supuso un cambio de rumbo.', 'Supuso un cambio'],
    ]);
  });

  it('no confunde los usos que dicen otra cosa', () => {
    calla(serEsquivado, [
      'Cuenta con cuidado los bytes.',
      'Se puede contar con él.',
      'Representa un número en binario.',
      'Ofrece el nombre a otros archivos.',
      'La función sirve para copiar.',
    ]);
  });
});

describe('relación vaga', () => {
  it('detecta las relaciones que no dicen cómo', () => {
    detecta(relacionVaga, [
      ['Está estrechamente relacionado con la protección.', 'Está estrechamente relacionado con'],
      ['Los descriptores están asociados a flujos.', 'están asociados a'],
      ['Se asocia a menudo con la paginación.', 'Se asocia a menudo con'],
      ['Está vinculada al tiempo compartido.', 'Está vinculada al'],
    ]);
  });

  it('no confunde una relación que se explica después de nombrarla', () => {
    calla(relacionVaga, ['La relación entre los dos es directa.', 'Se asocia un marco a cada página.']);
  });
});

describe('definir la palabra', () => {
  it('detecta las definiciones que hablan del término en vez de la cosa', () => {
    detecta(definirLaPalabra, [
      [
        'El término «puntero colgante» hace referencia a un puntero inválido.',
        'El término «puntero colgante» hace referencia a',
      ],
      ['Este concepto se refiere a una de las causas.', 'Este concepto se refiere a'],
      ['La palabra «caché» significa escondite.', 'La palabra «caché» significa'],
    ]);
  });

  it('no confunde un puntero que se refiere a un objeto', () => {
    calla(definirLaPalabra, ['El puntero se refiere a un objeto que ya no existe.', 'Su nombre es Ana.']);
  });
});

describe('tríadas', () => {
  it('detecta tres cualidades en fila', () => {
    detecta(triada, [
      ['Las GPU son rápidas, eficientes y escalables.', 'rápidas, eficientes y escalables'],
      ['Aporta claridad, previsibilidad y portabilidad.', 'claridad, previsibilidad y portabilidad'],
      ['Es más seguro, más simple y más eficiente.', 'más seguro, más simple y más eficiente'],
      ['Gana en sencillez, rigor e innovación.', 'sencillez, rigor e innovación'],
    ]);
  });

  it('no confunde las enumeraciones de cosas ni las listas largas', () => {
    calla(triada, [
      'Guarda la pila, el montículo y los registros.',
      'Las tres primeras son la sincronización, la planificación y la paginación.',
      'Usa `malloc`, `calloc` y `realloc`.',
      'Es rápido, barato, seguro y eficiente.',
      'Es rápido y seguro.',
      'Funciona como siempre, simple y elegante.',
    ]);
  });
});

describe('pregunta y respuesta', () => {
  it('el remate con pregunta es un error con su propio nombre', () => {
    expect(hallazgosDe(remateConPregunta, '¿El resultado? Un desastre.').map(({ regla }) => regla)).toEqual([
      'remate-con-pregunta',
    ]);
  });

  it('es un error la pregunta de dos palabras que se contesta en la frase siguiente', () => {
    detecta(remateConPregunta, [
      ['¿El resultado? Un programa que falla.', '¿El resultado? Un programa que falla.'],
      ['Lo midió. ¿La causa? Una carrera.', '¿La causa? Una carrera.'],
      ['¿Y la solución? Sincronizar.', '¿Y la solución? Sincronizar.'],
    ]);
    calla(remateConPregunta, ['¿El resultado?', '¿Qué imprime el programa? Lo verás al ejecutarlo.']);
  });

  it('es un aviso la pregunta que se contesta sola en la frase siguiente', () => {
    detecta(preguntaYRespuesta, [
      ['¿Para qué complicarlo? Porque así no se rompe.', '¿Para qué complicarlo? Porque'],
      ['¿Es correcto devolver `&copia`? Sí.', '¿Es correcto devolver &copia? Sí'],
      [
        '¿Y si dos archivos lo ofrecen? Entonces el enlazador se queja.',
        '¿Y si dos archivos lo ofrecen? Entonces',
      ],
      ['¿Cuánto vive? La respuesta depende.', '¿Cuánto vive? La respuesta'],
    ]);
    calla(preguntaYRespuesta, [
      '¿Qué imprime? Pruébalo antes de seguir.',
      '¿El resultado? Un programa que falla.',
      'Sí. No. ¿Por qué no?',
    ]);
  });

  it('reconoce las respuestas sueltas, también en los textos pequeños', () => {
    detecta(preguntaYRespuesta, [
      ['¿Quién más puede nombrarla? Nadie fuera de este archivo.', '¿Quién más puede nombrarla? Nadie'],
      ['¿Cuánto dura el sitio? Todo el programa.', '¿Cuánto dura el sitio? Todo'],
      ['¿Cuántos hay? Uno para todos los faros.', '¿Cuántos hay? Uno'],
      [
        '¿Qué puede dar por hecho la función? Que al otro lado hay tres enteros.',
        '¿Qué puede dar por hecho la función? Que',
      ],
      ['¿Quién debe decirlo? C contesta que quien lo pidió.', '¿Quién debe decirlo? C contesta'],
    ]);
    expect(fragmentosDe(preguntaYRespuesta, dato('¿Cuánto dura el sitio? Todo el programa.'))).toEqual([
      '¿Cuánto dura el sitio? Todo',
    ]);
  });

  it('avisa del párrafo que acaba en una pregunta que el siguiente contesta nada más empezar', () => {
    const hallazgos = hallazgosDe(
      preguntaYRespuesta,
      'Un objeto necesita bytes. ¿Desde cuándo y hasta cuándo?',
      'La respuesta es su duración.',
    );
    expect(hallazgos.map(({ fragmento, mensaje }) => [fragmento, mensaje])).toEqual([
      [
        '¿Desde cuándo y hasta cuándo?',
        'El párrafo acaba en una pregunta que el siguiente contesta nada más empezar.',
      ],
    ]);
  });

  it('deja la pregunta que cierra un párrafo si el siguiente razona, si hay un titular en medio o si es la de una predicción', () => {
    expect(
      hallazgosDe(preguntaYRespuesta, '¿Desde cuándo?', 'Para saberlo hay que mirar el código.'),
    ).toEqual([]);
    expect(
      hallazgosDe(
        preguntaYRespuesta,
        '¿Desde cuándo?',
        titulo(2, 'La duración'),
        'La respuesta es su duración.',
      ),
    ).toEqual([]);
    expect(hallazgosDe(preguntaYRespuesta, dato('¿Qué imprime?'), 'No, porque nunca llega.')).toEqual([]);
    expect(
      hallazgosDe(
        preguntaYRespuesta,
        '¿Quién pretende inventar algo nuevo?',
        'No pretendemos negar que se pueda.',
      ),
    ).toEqual([]);
    expect(hallazgosDe(preguntaYRespuesta, '¿Vale con eso?', 'No, porque nunca llega.')).toHaveLength(1);
  });
});

describe('sentencia final', () => {
  it('detecta la frase redonda que cierra un párrafo', () => {
    detecta(sentenciaFinal, [
      ['El compilador reordena. Con varios hilos, todo cambia. Y ahí está la clave.', 'Y ahí está la clave.'],
      ['Pide un byte y trae 64. Esa es la diferencia.', 'Esa es la diferencia.'],
      ['Se libera al salir. Así de sencillo.', 'Así de sencillo.'],
      ['Cambia un bit. Eso lo cambia todo.', 'Eso lo cambia todo.'],
      [
        'Guardó la dirección correcta. El sitio era bueno; el momento, no.',
        'El sitio era bueno; el momento, no.',
      ],
    ]);
  });

  it('solo al final de un párrafo de varias frases', () => {
    calla(sentenciaFinal, [
      'Esa es la diferencia.',
      'Esa es la diferencia. La segunda copia no la ve nadie.',
      'La clave es el índice. Con él se encuentra todo.',
    ]);
    expect(fragmentosDe(sentenciaFinal, elemento('Pide un byte. Esa es la diferencia.'))).toEqual([]);
  });
});

describe('telegramas', () => {
  it('detecta tres frases muy cortas seguidas', () => {
    detecta(telegramas, [
      [
        'Sin copias. Sin esperas. Sin sorpresas. Así funciona el paso de mensajes.',
        'Sin copias. Sin esperas. Sin sorpresas.',
      ],
      ['Un dueño. Un mensaje. Una garantía.', 'Un dueño. Un mensaje. Una garantía.'],
    ]);
  });

  it('no confunde dos frases cortas ni las frases con código', () => {
    calla(telegramas, [
      'Sin copias. Sin esperas. Así funciona el paso de mensajes.',
      'Primero compila el programa con las opciones de depuración. Luego ejecútalo. Mira la salida con calma.',
    ]);
  });
});

describe('dónde se aplican', () => {
  it('las construcciones de frase no se buscan en titulares, rótulos ni datos de una palabra', () => {
    expect(
      hallazgosDe(
        sentenciaFinal,
        titulo(2, 'Dos bytes. Esa es la diferencia.'),
        rotulo('Pulsa. Esa es la diferencia.'),
      ),
    ).toEqual([]);
    expect(fragmentosDe(noEsXEsY, dato('No copia, comparte. Y no copia nada, copia todo.'))).toEqual([
      'no copia nada, copia',
    ]);
  });
});

describe('frases partidas en varias líneas', () => {
  it('se reconocen aunque el archivo corte la línea o deje varios blancos entre palabras', () => {
    expect(fragmentosDe(sentenciaFinal, 'Mide la página.\nY ahí está la\nclave.')).toEqual([
      'Y ahí está la clave.',
    ]);
    expect(hallazgosDe(preguntaYRespuesta, '¿Y si falla el disco? La\nrespuesta es esperar.')).toHaveLength(
      1,
    );
  });

  it('una lista de cuatro no es una tríada aunque haya muchos blancos tras una coma', () => {
    expect(hallazgosDe(triada, 'Es lento,      rápido, seguro y fiable.')).toEqual([]);
  });
});
