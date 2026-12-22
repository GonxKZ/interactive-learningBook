import { describe, expect, it } from 'vitest';
import { celda, dato, elemento, presenta, rotulo, titulo } from './_pruebas/documentos.ts';
import { fragmentosDe, hallazgosDe } from './_pruebas/revision.ts';
import {
  anunciarElCapitulo,
  atribucionVaga,
  cubrirse,
  excusarseEnLasFuentes,
  fraseDeAsistente,
  inflarImportancia,
  restos,
  resumen,
  retosYFuturo,
} from './formulas.ts';
import type { Regla } from './regla.ts';

/** Cada frase de la tabla debe dar exactamente el fragmento esperado. */
function detecta(regla: Regla, casos: readonly (readonly [string, string])[]): void {
  for (const [texto, esperado] of casos) expect(fragmentosDe(regla, texto), texto).toEqual([esperado]);
}

function calla(regla: Regla, textos: readonly string[]): void {
  for (const texto of textos) expect(fragmentosDe(regla, texto), texto).toEqual([]);
}

describe('cubrirse', () => {
  it('detecta las fórmulas que anuncian que algo importa', () => {
    detecta(cubrirse, [
      ['Es importante señalar que el puntero no cambia.', 'Es importante señalar'],
      ['Resulta muy importante tener en cuenta el tamaño.', 'Resulta muy importante tener en cuenta'],
      ['Sería interesante observar la pila.', 'Sería interesante observar'],
      ['Cabe destacar que nadie lo libera.', 'Cabe destacar'],
      ['Ahora cabe preguntarse por qué.', 'cabe preguntarse'],
      ['Conviene recordar que la pila crece hacia abajo.', 'Conviene recordar'],
      ['Convendría tener presente el coste.', 'Convendría tener presente'],
      ['Vale la pena mencionar otra cosa.', 'Vale la pena mencionar'],
      ['Merece la pena insistir en ello.', 'Merece la pena insistir en'],
      ['Hay que tener en cuenta que el disco es lento.', 'Hay que tener en cuenta'],
      ['Habría que tener presente la caché.', 'Habría que tener presente'],
      ['No hay que olvidar que el núcleo decide.', 'No hay que olvidar'],
      ['No debemos olvidar la latencia.', 'No debemos olvidar'],
      ['Es preciso aclarar un detalle.', 'Es preciso aclarar'],
      ['Huelga decir que falla.', 'Huelga decir'],
      ['No está de más recordar la regla.', 'No está de más recordar'],
      ['Es de destacar su sencillez.', 'Es de destacar'],
      ['Esto no significa necesariamente que sea lento.', 'Esto no significa necesariamente'],
      ['Ello no implica necesariamente un fallo.', 'Ello no implica necesariamente'],
      [
        'La cifra debe entenderse como una estimación más que como un valor exacto.',
        'debe entenderse como una estimación más que como',
      ],
      ['Han de leerse como un aviso más que como una regla.', 'Han de leerse como un aviso más que como'],
    ]);
  });

  it('no confunde los usos que dicen algo', () => {
    calla(cubrirse, [
      'Es importante que el puntero sea válido.',
      'Cabe en una línea de caché.',
      'Conviene tener a mano esta tabla.',
      'No vale la pena: tarda más que copiar.',
      'Hay que tener cuidado con el orden.',
      'Esto significa que el valor cambia.',
      'Debe entenderse como una suma.',
      'La línea cabe destacada en la tabla.',
    ]);
  });
});

describe('resumen', () => {
  it('detecta los cierres que resumen lo que el lector acaba de leer', () => {
    detecta(resumen, [
      ['En resumen, la pila es rápida.', 'En resumen'],
      ['Y, en conclusión, falla.', 'en conclusión'],
      ['En síntesis: dos niveles.', 'En síntesis'],
      ['Era, en resumidas cuentas, un error.', 'en resumidas cuentas'],
      ['A modo de recapitulación, tres cosas.', 'A modo de recapitulación'],
      ['El problema era, en definitiva, la caché.', 'en definitiva'],
      ['Como hemos visto, el núcleo decide.', 'Como hemos visto'],
      ['Según ya hemos explicado, no basta.', 'Según ya hemos explicado'],
      ['Como ya se ha dicho, no basta.', 'Como ya se ha dicho'],
      ['Para resumir: la pila gana.', 'Para resumir'],
      ['(Para terminar, mide.)', 'Para terminar'],
      ['Recapitulando, hay tres casos.', 'Recapitulando'],
      ['En suma, nada cambia.', 'En suma'],
    ]);
  });

  it('no confunde los usos literales', () => {
    calla(resumen, [
      'El proceso necesita 3 ms para terminar.',
      'La función devuelve un resumen del estado.',
      'Lo guarda en suma de comprobación.',
      'Como has visto en la lámina, la TLB acierta.',
      'Hemos visto que el núcleo decide.',
      'Para terminar el proceso, el núcleo le envía `SIGKILL`.',
      'Para cerrar el descriptor, llama a `close`.',
      'Para cerrar un préstamo mutable usa una función hacia atrás.',
      'Para finalizar con la confusión, AT&T publicó System V.',
      'Para concluir que el bucle acaba, basta una cota.',
    ]);
  });

  it('reconoce la bisagra aunque diga qué cierra', () => {
    detecta(resumen, [
      ['Para cerrar este apartado, un dato.', 'Para cerrar este apartado'],
      ['Para resumir lo anterior: la pila gana.', 'Para resumir lo anterior'],
      ['Para terminar : mide.', 'Para terminar'],
    ]);
  });
});

describe('inflar la importancia', () => {
  it('detecta las fórmulas que inflan lo que cuentan, en cualquier tiempo verbal', () => {
    detecta(inflarImportancia, [
      ['La caché desempeña un papel fundamental en el rendimiento.', 'un papel fundamental'],
      ['Tuvo un papel muy importante.', 'un papel muy importante'],
      ['Sus papeles centrales cambiaron.', 'Sus papeles centrales'],
      ['Aquel diseño sentó las bases del Unix moderno.', 'sentó las bases'],
      ['Esos trabajos sientan los cimientos de todo.', 'sientan los cimientos'],
      ['Fue un punto de inflexión en la historia.', 'punto de inflexión'],
      ['Es la piedra angular del sistema.', 'piedra angular'],
      ['Hubo un antes y un después.', 'un antes y un después'],
      ['El Atlas marcó un hito.', 'marcó un hito'],
      ['Aquello marcaría el momento decisivo.', 'marcaría el momento decisivo'],
      ['Es un campo en constante evolución.', 'en constante evolución'],
      ['El panorama actual es otro.', 'El panorama actual'],
      ['Es un testimonio duradero de su ingenio.', 'un testimonio duradero de'],
      ['Dejó un legado duradero.', 'legado duradero'],
      ['Aquel fallo dejó huella.', 'dejó huella'],
      ['Supuso un cambio de paradigma.', 'cambio de paradigma'],
      ['Multics allanó el camino.', 'allanó el camino'],
      ['Linux se erige como referencia.', 'se erige como'],
      ['Se posicionó como estándar.', 'Se posicionó como'],
      ['Acabó consolidándose como la norma.', 'consolidándose como'],
      ['Se consolida como la opción preferida.', 'Se consolida como'],
      ['Un avance sin precedentes.', 'sin precedentes'],
      ['Aquello cambió para siempre la informática.', 'cambió para siempre'],
      ['Rust revolucionó la forma de gestionar memoria.', 'revolucionó la forma'],
      ['Ocupa un lugar privilegiado en la jerarquía.', 'Ocupa un lugar privilegiado'],
      ['Es de vital importancia alinear.', 'de vital importancia'],
      ['Un artículo ampliamente citado.', 'ampliamente citado'],
      ['Su artículo seminal cambió el campo.', 'artículo seminal'],
    ]);
  });

  it('respeta los usos técnicos y los papeles sin adjetivo hinchado', () => {
    calla(inflarImportancia, [
      'El punto de inflexión de la curva está en x = 2.',
      'Desempeña el papel de árbitro entre los dos hilos.',
      'Marcó la casilla.',
      'El panorama de la lámina cambia al pulsar.',
      'Ocupa un lugar en la tabla de símbolos.',
    ]);
  });
});

describe('retos y futuro', () => {
  it('detecta los párrafos de retos y futuro hechos en serie', () => {
    detecta(retosYFuturo, [
      ['A pesar de sus desafíos, sigue en uso.', 'A pesar de sus desafíos'],
      ['Se enfrenta a numerosos retos técnicos.', 'Se enfrenta a numerosos retos'],
      ['Enfrentaba nuevos desafíos.', 'Enfrentaba nuevos desafíos'],
      [
        'El futuro de la memoria transaccional parece prometedor.',
        'El futuro de la memoria transaccional parece prometedor',
      ],
      ['El futuro es incierto.', 'El futuro es incierto'],
      ['De cara al futuro, quizá cambie.', 'De cara al futuro'],
      ['Trae desafíos y oportunidades.', 'desafíos y oportunidades'],
      ['Queda aún mucho camino por recorrer.', 'Queda aún mucho camino por recorrer'],
      ['Los datos invitan al optimismo.', 'invitan al optimismo'],
      ['Hay perspectivas de futuro claras.', 'perspectivas de futuro'],
      ['El tiempo dirá si acierta.', 'El tiempo dirá'],
    ]);
  });

  it('no confunde los desafíos concretos ni el futuro de un verbo', () => {
    calla(retosYFuturo, [
      'El reto era caber en 4 KiB.',
      'El futuro de indicativo se forma así.',
      'Le queda mucho por copiar.',
    ]);
  });
});

describe('anunciar el capítulo', () => {
  it('detecta los anuncios de lo que se va a contar', () => {
    detecta(anunciarElCapitulo, [
      ['En este capítulo veremos la pila.', 'En este capítulo veremos'],
      ['En esta sección se explica el montículo.', 'En esta sección se explica'],
      ['En el presente apartado nos adentraremos en la caché.', 'En el presente apartado nos adentraremos'],
      ['A continuación, veremos un ejemplo.', 'A continuación, veremos'],
      ['A continuación se describe el formato.', 'A continuación se describe'],
      ['Vamos a sumergirnos en el núcleo.', 'Vamos a sumergirnos'],
      ['Sumerjámonos en los detalles.', 'Sumerjámonos'],
      ['Te invito a descubrir el resto.', 'Te invito a descubrir'],
      ['Acompáñanos en este viaje.', 'Acompáñanos'],
      ['A lo largo de este capítulo usaremos C.', 'A lo largo de este capítulo'],
      ['Este capítulo se centra en la pila.', 'Este capítulo se centra en'],
    ]);
  });

  it('no confunde las referencias a otro capítulo ni el futuro corriente', () => {
    calla(anunciarElCapitulo, [
      'En el capítulo de procesos veremos por qué.',
      'Vamos a ver qué imprime.',
      'A continuación del marco va la dirección de retorno.',
      'Este capítulo empieza en 1962.',
    ]);
  });
});

describe('frases de asistente', () => {
  it('detecta las frases de quien atiende una consulta', () => {
    detecta(fraseDeAsistente, [
      ['¡Claro! La pila crece hacia abajo.', '¡Claro'],
      ['¡Por supuesto! Aquí va.', '¡Por supuesto'],
      ['Espero que te sirva.', 'Espero que te sirva'],
      ['Ojalá que esto te resulte útil.', 'Ojalá que esto te resulte útil'],
      ['Aquí tienes un resumen de lo visto.', 'Aquí tienes un resumen'],
      ['Si tienes alguna pregunta, escribe.', 'Si tienes alguna pregunta'],
      ['No dudes en probarlo.', 'No dudes en'],
      ['¿Quieres que añada otro ejemplo?', '¿Quieres que añada'],
      ['¿Te gustaría que te muestre el código?', '¿Te gustaría que te muestre'],
      ['¿Listo? Empieza.', '¿Listo?'],
      ['¡Manos a la obra!', '¡Manos a la obra'],
      ['Como su nombre indica, apunta.', 'Como su nombre indica'],
      ['¿Te has preguntado alguna vez por qué?', '¿Te has preguntado'],
      ['Hasta mi última actualización, no.', 'Hasta mi última actualización'],
      ['Como modelo de lenguaje, no puedo ejecutarlo.', 'Como modelo de lenguaje'],
      ['Como un modelo de lenguaje grande, mis datos acaban ahí.', 'Como un modelo de lenguaje grande'],
      ['Como inteligencia artificial, no tengo opinión.', 'Como inteligencia artificial'],
      ['No dispongo de información sobre eso.', 'No dispongo de información'],
      ['No aparece en los resultados de búsqueda.', 'en los resultados de búsqueda'],
      ['Veamos un ejemplo.', 'Veamos'],
    ]);
  });

  it('no confunde las frases normales', () => {
    calla(fraseDeAsistente, [
      'Está claro que no cabe.',
      'Aquí está el problema.',
      'Aquí tienes los dos archivos.',
      'Si tienes un puntero, tienes una dirección.',
      'El nombre indica el tipo.',
      'Cuando nos veamos obligados a parar, para.',
      'Como modelo de lenguaje, GPT-2 predice la palabra siguiente.',
    ]);
  });
});

describe('excusarse en las fuentes', () => {
  it('detecta las excusas de quien no ha buscado', () => {
    detecta(excusarseEnLasFuentes, [
      ['La información disponible no permite establecer la fecha.', 'La información disponible no permite'],
      [
        'La información disponible sobre su diseño es limitada.',
        'La información disponible sobre su diseño es limitada',
      ],
      ['Sus detalles no están ampliamente documentados.', 'no están ampliamente documentados'],
      ['Los detalles son escasos.', 'Los detalles son escasos'],
      ['Hay pocos datos sobre su origen.', 'Hay pocos datos sobre'],
      ['Se sabe poco sobre el primer prototipo.', 'Se sabe poco sobre'],
      ['Según la información disponible, no.', 'Según la información disponible'],
      ['No se ha podido determinar quién lo escribió.', 'No se ha podido determinar'],
    ]);
  });

  it('no confunde lo que una norma no documenta ni los datos de un programa', () => {
    calla(excusarseEnLasFuentes, [
      'Este comportamiento no está documentado en la norma.',
      'No está bien documentado: el manual de Intel dedica una línea y no dice qué pasa.',
      'Los detalles están en el apéndice.',
      'Hay pocos datos en la caché.',
      'La memoria disponible no permite cargarlo.',
      'El autor buscó la fecha en sus notas y no la encontró.',
      'Si no se ha podido determinar el tipo, el compilador avisa.',
    ]);
  });
});

describe('atribución vaga', () => {
  it('detecta las opiniones que no tienen dueño', () => {
    detecta(atribucionVaga, [
      ['Muchos expertos lo consideran el mejor.', 'Muchos expertos'],
      ['Algunos autores lo niegan.', 'Algunos autores'],
      ['Ciertos especialistas en bases de datos todavía creen que sobra.', 'Ciertos especialistas'],
      ['La idea fue criticada por numerosos autores.', 'numerosos autores'],
      ['Así lo ven, según diversos estudios, los usuarios.', 'diversos estudios'],
      ['Diversos estudios lo confirman.', 'Diversos estudios'],
      ['Es bien sabido que C es rápido.', 'Es bien sabido'],
      ['Está ampliamente reconocido.', 'Está ampliamente reconocido'],
      ['Es sabido que falla.', 'Es sabido que'],
      ['Como es bien sabido, falla.', 'Como es bien sabido'],
      ['Según los expertos, no.', 'Según los expertos'],
      ['La comunidad científica coincide en ello.', 'La comunidad científica coincide'],
      ['Se dice a menudo que es lento.', 'Se dice a menudo que'],
      ['Hay quien piensa que sobra.', 'Hay quien piensa'],
      ['Según algunas fuentes, nació en 1970.', 'Según algunas fuentes'],
      ['Varias fuentes señalan lo contrario.', 'Varias fuentes señalan'],
      ['Los críticos señalan su lentitud.', 'Los críticos señalan'],
    ]);
  });

  it('calla cuando nadie opina: la gente hace algo, se equivoca o es a quien se habla', () => {
    calla(atribucionVaga, [
      'Algo que incluso algunos expertos en software empotrado entienden mal.',
      'Ese dato condujo a ciertos investigadores, bien preparados, a repetirlo.',
      'Corrige errores en que cayeron algunos autores. Dicen que son tres.',
      'Muchos autores llaman a ese trozo registro de activación.',
      'Muchos trabajos de laboratorio se quedan sin publicar.',
      'Sabe que hay quien piensa «Don’t Mess with the BLAS», y lo respeta.',
      'Hay quien dice que «sobra».',
    ]);
    expect(fragmentosDe(atribucionVaga, 'Hay quien dice que sobra «eso».')).toEqual(['Hay quien dice']);
  });

  it('calla cuando la frase da los nombres', () => {
    calla(atribucionVaga, [
      'Algunos autores, como Knuth y Wirth, lo prefieren.',
      'Varios investigadores (Hoare, Dijkstra) lo discutieron.',
      'Diversos estudios de Denning lo midieron.',
      'Algunos autores, entre ellos Hennessy, lo miden.',
    ]);
  });
});

describe('restos', () => {
  it('detecta lo que se dejó por escribir', () => {
    detecta(restos, [
      ['La fecha es TODO.', 'TODO'],
      ['FIXME: falta la cita.', 'FIXME'],
      ['Nació en \\[fecha\\].', '[fecha]'],
      ['Escribe aquí \\[insertar ejemplo con código\\].', '[insertar ejemplo con código]'],
      ['Lorem ipsum dolor.', 'Lorem ipsum'],
      ['El valor es XXX bytes.', 'XXX'],
      ['Se publicó el 2025-XX-XX.', '2025-XX-XX'],
      ['Nació en \\[describe aquí el lugar\\].', '[describe aquí el lugar]'],
      ['Fuente: INSERT_SOURCE_URL.', 'INSERT_SOURCE_URL'],
      ['Arranca así. contentReference\\[oaicite:1\\]{index=1}', 'contentReference[oaicite:1]{index=1}'],
      ['Lo dice el manual.turn0search0', 'turn0search0'],
      ['Lo dice el manual 【4†source】.', '【4†source】'],
      ['Lo dice el manual \\[cite: 12\\].', '[cite: 12]'],
      ['Se lanzó en 1991 \\[cita requerida\\].', '[cita requerida]'],
      ['Lo leí en https://ejemplo.org/a?utm_source=chatgpt.com y es así.', 'utm_source=chatgpt.com'],
    ]);
  });

  it('señala la frase que se corta a la mitad al final de un párrafo', () => {
    const hallazgos = hallazgosDe(
      restos,
      'Primero copia los datos. Después el planificador elige el proceso que',
    );
    expect(hallazgos.map(({ fragmento, mensaje }) => [fragmento, mensaje])).toEqual([
      ['Después el planificador elige el proceso que', 'El párrafo se corta sin terminar la frase.'],
    ]);
  });

  it('no toma por cortado lo que acaba en código, en una sigla, con dos puntos o fuera del texto corrido', () => {
    calla(restos, [
      'Una frase completa que termina bien.',
      'La lista tiene tres cosas sueltas:',
      'Mira bien lo que imprime al final `printf`',
      'Lo explica con detalle el manual de GNU',
      'Ver la guía',
      'La marca `utm_source=chatgpt.com` delata a quien no abrió el enlace.',
    ]);
    expect(
      hallazgosDe(
        restos,
        elemento('una cosa sin punto que sigue y sigue'),
        dato('una glosa que no lleva punto final'),
        presenta('El programa fuente puede aparecer en código de tres direcciones como'),
        presenta('Citando de su artículo,'),
      ),
    ).toEqual([]);
  });

  it('no confunde la palabra «todo» ni los corchetes de una notación', () => {
    calla(restos, ['Todo está en orden.', 'Lo pierde todo.', 'El elemento a\\[0\\] es el primero.']);
  });
});

describe('las fórmulas se buscan en todo lo que se lee', () => {
  it('también en titulares, celdas, rótulos y datos', () => {
    expect(
      hallazgosDe(
        cubrirse,
        titulo(2, 'Cabe destacar algo'),
        celda('Conviene recordar'),
        rotulo('Vale la pena mencionar'),
        dato('Huelga decir'),
      ).map((hallazgo) => hallazgo.gravedad),
    ).toEqual(['error', 'error', 'error', 'error']);
  });

  it('pero no dentro de una cita ni del código', () => {
    expect(fragmentosDe(cubrirse, 'El manual dice «cabe destacar que» y el código `cabe destacar`.')).toEqual(
      [],
    );
  });

  it('el mensaje cita lo encontrado', () => {
    expect(hallazgosDe(cubrirse, 'Cabe   destacar que no.')[0]?.mensaje).toContain('«Cabe destacar»');
  });
});

describe('fórmulas partidas en varias líneas', () => {
  it('se reconocen aunque el archivo corte la línea', () => {
    expect(fragmentosDe(restos, 'Aquí va lorem\nipsum.')).toEqual(['lorem ipsum']);
    expect(hallazgosDe(atribucionVaga, 'Algunos expertos, entre\nellos Knuth, lo prefieren.')).toEqual([]);
  });
});
