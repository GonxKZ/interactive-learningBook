import { describe, expect, it } from 'vitest';
import {
  celda,
  documento,
  dato,
  elemento,
  parrafo,
  rotulo,
  separador,
  titulo,
  tituloSinNivel,
} from './_pruebas/documentos.ts';
import { fragmentosDe, hallazgosDe } from './_pruebas/revision.ts';
import { revisar } from './revisar.ts';
import {
  comillas,
  emoji,
  guionLargo,
  lineaDeSeparacion,
  listaConTitulos,
  negritaEnExceso,
  puntoYComa,
  saltoDeNivel,
  tablaParaDosDatos,
  tituloDePlantilla,
  tituloEnMayusculas,
} from './tipografia.ts';

describe('guion largo', () => {
  it('señala el inciso entre rayas entero, o la raya sola', () => {
    expect(fragmentosDe(guionLargo, 'El proceso —que ya ha terminado— deja su memoria.')).toEqual([
      '—que ya ha terminado—',
    ]);
    expect(fragmentosDe(guionLargo, 'Deja su memoria ― y su número.')).toEqual(['―']);
    expect(hallazgosDe(guionLargo, 'Uno — dos.')[0]?.gravedad).toBe('error');
  });

  it('señala el guion corto con espacios y los guiones dobles que hacen de raya', () => {
    expect(fragmentosDe(guionLargo, 'El núcleo – el de Linux – arranca.')).toEqual(['–', '–']);
    expect(fragmentosDe(guionLargo, 'El proceso -- que ya ha terminado --- deja su memoria.')).toEqual([
      '--',
      '---',
    ]);
  });

  it('avisa de que los guiones dobles se publican tal cual', () => {
    expect(hallazgosDe(guionLargo, 'Y luego -- sin avisar -- se para.')[0]?.mensaje).toBe(
      '«--» se publica tal cual, dos guiones. Si hace de raya, usa comas, paréntesis o dos frases; si es código, ponlo entre acentos graves.',
    );
    expect(hallazgosDe(guionLargo, 'Y luego --- sin avisar.')[0]?.mensaje).toContain(
      '«---» se publica tal cual, tres guiones.',
    );
    expect(hallazgosDe(guionLargo, 'El núcleo – el de Linux – arranca.')[0]?.mensaje).toBe(
      '«–»: en el libro no hay rayas. Usa comas, paréntesis o dos frases.',
    );
  });

  it('deja los intervalos, los guiones de palabra, el código, las citas y la celda que solo dice que no hay nada', () => {
    expect(
      hallazgosDe(
        guionLargo,
        'Entre 1990–2000 hubo cliente-servidor y `a—b` y la opción `--help`. Dijo «—Hola —le contestó».',
        celda('—'),
        celda(' — '),
      ),
    ).toEqual([]);
    expect(fragmentosDe(guionLargo, celda('— nada —'))).toEqual(['— nada —']);
    expect(fragmentosDe(guionLargo, parrafo('—'))).toEqual(['—']);
  });
});

describe('emojis', () => {
  it('señala los emojis, también los que se escriben con varios caracteres', () => {
    expect(
      fragmentosDe(emoji, 'Listo 🚀. Marca ✅. Cuidado ⚠️ y ⚠ aquí. Bien 👍🏽 y 👨‍💻 en 🇪🇸 con 1️⃣.'),
    ).toEqual(['🚀', '✅', '⚠️', '⚠', '👍🏽', '👨‍💻', '🇪🇸', '1️⃣']);
    expect(hallazgosDe(emoji, 'Listo 🚀.').map(({ gravedad, mensaje }) => [gravedad, mensaje])).toEqual([
      ['error', '«🚀»: el libro no lleva emojis.'],
    ]);
  });

  it('deja las flechas, las marcas de verificación y los signos de propiedad', () => {
    expect(hallazgosDe(emoji, 'La flecha → y la ↔ y ↗, ✓ y ✗, © 2024 y ™ y ‼.')).toEqual([]);
  });

  it('no mira dentro del código ni de lo que se cita', () => {
    expect(hallazgosDe(emoji, 'El carácter «🚀» ocupa cuatro bytes en `"🚀"`.')).toEqual([]);
  });
});

describe('comillas', () => {
  it('señala las comillas rectas, dobles o simples', () => {
    expect(fragmentosDe(comillas, 'Se llama "pila" porque se apila.')).toEqual(['"pila"']);
    expect(fragmentosDe(comillas, "Se llama 'pila' porque se apila.")).toEqual(["'pila'"]);
    expect(fragmentosDe(comillas, 'Se llama «pila "de llamadas"» porque se apila.')).toEqual([
      '"de llamadas"',
    ]);
    expect(fragmentosDe(comillas, 'Mide 5" de diagonal.')).toEqual(['"']);
    expect(
      hallazgosDe(comillas, 'Se llama "pila".').map(({ gravedad, mensaje }) => [gravedad, mensaje]),
    ).toEqual([
      ['error', '«"pila"»: comillas rectas. En el libro van las españolas («») y, dentro, las inglesas.'],
    ]);
  });

  it('señala las comillas inglesas cuando van por fuera', () => {
    expect(fragmentosDe(comillas, 'Se llama “pila” porque se apila.')).toEqual(['“pila”']);
    expect(fragmentosDe(comillas, 'Se llama ‘pila’ porque se apila.')).toEqual(['‘pila’']);
    expect(hallazgosDe(comillas, 'Se llama “pila”.').map(({ mensaje }) => mensaje)).toEqual([
      '«“pila”»: por fuera van las comillas españolas («»), no las inglesas.',
    ]);
  });

  it('deja las españolas, las inglesas dentro de ellas, los apóstrofos y el código', () => {
    expect(
      hallazgosDe(
        comillas,
        'Se llama «pila “de llamadas”» en el libro de O\'Reilly, y `printf("hola")` imprime.',
        rotulo('«Así»'),
      ),
    ).toEqual([]);
  });
});

describe('negrita en exceso', () => {
  it('avisa con tres negritas en un mismo bloque', () => {
    const [hallazgo, ...resto] = hallazgosDe(
      negritaEnExceso,
      'La **pila**, el **montón** y los **datos** son zonas.',
    );
    expect(resto).toEqual([]);
    expect(hallazgo?.gravedad).toBe('aviso');
    expect(hallazgo?.fragmento).toBe('pila, el montón y los datos');
    expect(hallazgo?.mensaje).toBe('Hay 3 negritas en el mismo párrafo: así ya no destaca ninguna.');
  });

  it('avisa con una frase entera en negrita', () => {
    expect(fragmentosDe(negritaEnExceso, '**Nunca liberes dos veces el mismo puntero.** Falla.')).toEqual([
      'Nunca liberes dos veces el mismo puntero.',
    ]);
    // Con cinco palabras ya es una frase; con cuatro todavía puede ser un término.
    expect(
      hallazgosDe(negritaEnExceso, '**Libera cada trozo una vez**.').map(({ mensaje }) => mensaje),
    ).toEqual(['Una frase entera en negrita: la negrita es para el término que se define.']);
  });

  it('deja las negritas de las tablas y de los rótulos, que hacen de cabecera', () => {
    expect(
      hallazgosDe(
        negritaEnExceso,
        celda('**El nombre no se ve del todo**'),
        rotulo('**Una opción con cinco palabras**'),
      ),
    ).toEqual([]);
  });

  it('deja dos términos que se definen y un aviso corto', () => {
    expect(
      hallazgosDe(
        negritaEnExceso,
        'La **pila** y el **montón** son zonas.',
        '**Cuidado**: no liberes dos veces.',
        '**Nunca liberes la memoria.**',
        dato('La **pila** y el **montón** y los **datos**.'),
      ).map(({ fragmento }) => fragmento),
    ).toEqual(['pila y el montón y los datos']);
  });
});

describe('títulos en mayúsculas', () => {
  it('señala el título con mayúscula en cada palabra', () => {
    expect(fragmentosDe(tituloEnMayusculas, titulo(2, 'Cómo Funciona la Memoria Virtual'))).toEqual([
      'Cómo Funciona la Memoria Virtual',
    ]);
    expect(hallazgosDe(tituloEnMayusculas, titulo(2, 'Gestión De Memoria'))).toHaveLength(1);
    expect(hallazgosDe(tituloEnMayusculas, tituloSinNivel('¿Qué Es Un Puntero?'))).toHaveLength(1);
    expect(hallazgosDe(tituloEnMayusculas, titulo(3, 'Unix Y Linux'))[0]?.gravedad).toBe('error');
  });

  it('dice qué titular es, sin los blancos de los lados', () => {
    expect(
      hallazgosDe(tituloEnMayusculas, titulo(2, '  Gestión De Memoria  ')).map(({ fragmento, mensaje }) => [
        fragmento,
        mensaje,
      ]),
    ).toEqual([
      ['Gestión De Memoria', '«Gestión De Memoria» lleva mayúscula en cada palabra, como en inglés.'],
    ]);
  });

  it('cuenta tres de cada cuatro palabras, sin las siglas ni las que llevan cifras', () => {
    expect(
      fragmentosDe(tituloEnMayusculas, titulo(2, 'Cómo Funciona la Memoria Virtual moderna')),
    ).toHaveLength(1);
    expect(
      fragmentosDe(
        tituloEnMayusculas,
        titulo(2, 'Cómo funciona la Memoria Virtual moderna'),
        titulo(2, 'Cómo hablan PCI, USB y SATA'),
        titulo(2, 'El Zen4 frente al Zen5 y al Zen6'),
      ),
    ).toEqual([]);
  });

  it('deja los nombres propios, las siglas y lo que sigue a dos puntos', () => {
    expect(
      hallazgosDe(
        tituloEnMayusculas,
        titulo(2, 'Cómo funciona la memoria virtual'),
        titulo(2, 'El proyecto de Los Álamos'),
        titulo(2, 'De Multics a Unix'),
        titulo(2, 'Unix y Linux'),
        titulo(2, 'La API de POSIX y el ABI'),
        titulo(2, 'Memoria: La pila'),
        titulo(2, 'Memoria Virtual'),
        titulo(2, 'El *Network File System* de Sun'),
        titulo(2, 'Una O exclusiva con cuatro NAND'),
        titulo(2, 'La Y'),
        parrafo('Cómo Funciona La Memoria Virtual'),
      ),
    ).toEqual([]);
  });
});

describe('títulos de plantilla', () => {
  it('señala los títulos que valen para cualquier capítulo', () => {
    expect(
      fragmentosDe(
        tituloDePlantilla,
        titulo(2, 'Introducción'),
        titulo(2, 'Conclusiones.'),
        titulo(2, 'Ventajas e inconvenientes'),
        titulo(2, 'Explorando la memoria virtual'),
        titulo(2, 'Más allá de la pila'),
        titulo(2, 'Fundamentos de los punteros'),
        tituloSinNivel('Punteros: la clave de C'),
      ),
    ).toEqual([
      'Introducción',
      'Conclusiones.',
      'Ventajas e inconvenientes',
      'Explorando la memoria virtual',
      'Más allá de la pila',
      'Fundamentos de los punteros',
      'Punteros: la clave de C',
    ]);
    expect(hallazgosDe(tituloDePlantilla, titulo(2, 'Resumen'))[0]?.gravedad).toBe('error');
  });

  it('conoce los títulos hechos, con la puntuación y los blancos que lleven', () => {
    const hechos =
      'introducción|conclusión|conclusiones|conclusiones finales|resumen|en resumen|recapitulación|a modo de resumen|a modo de conclusión|para terminar|ventajas e inconvenientes|ventajas y desventajas|ventajas y limitaciones|pros y contras|retos y perspectivas|retos y oportunidades|desafíos y oportunidades|desafíos y perspectivas|perspectivas de futuro|el futuro|mirando al futuro|mirando hacia el futuro|reflexiones finales|consideraciones finales|notas finales|palabras finales|conceptos clave|puntos clave|ideas clave|lecciones aprendidas|lo que hemos aprendido';
    for (const hecho of hechos.split('|')) {
      expect(fragmentosDe(tituloDePlantilla, titulo(2, hecho)), hecho).toEqual([hecho]);
    }
    expect(
      hallazgosDe(tituloDePlantilla, titulo(2, ' En  resumen... ')).map(({ fragmento, mensaje }) => [
        fragmento,
        mensaje,
      ]),
    ).toEqual([
      ['En  resumen...', '«En resumen...» valdría para cualquier capítulo: di qué se aprende aquí.'],
    ]);
  });

  it('deja los títulos que dicen algo aunque empiecen igual', () => {
    expect(
      hallazgosDe(
        tituloDePlantilla,
        titulo(2, 'Ejercicios'),
        titulo(2, 'Introducción de datos por teclado'),
        titulo(2, 'Qué ventajas tiene el montón'),
        titulo(2, 'La clave de un diccionario'),
        titulo(2, 'Cuándo conviene ir más allá de la pila'),
        parrafo('Introducción'),
      ),
    ).toEqual([]);
  });
});

describe('listas con título en negrita', () => {
  it('avisa una vez por lista, en el primer punto', () => {
    const hallazgos = hallazgosDe(
      listaConTitulos,
      elemento('**Externo**: visible desde otros archivos.'),
      elemento('**Interno:** solo en este archivo.'),
      elemento('**Ninguno**. Solo dentro del bloque.'),
    );
    expect(hallazgos.map(({ fragmento, gravedad }) => [fragmento, gravedad])).toEqual([
      ['Externo:', 'aviso'],
    ]);
    expect(hallazgos[0]?.mensaje).toBe('3 puntos de esta lista empiezan con un título en negrita.');
  });

  it('con dos puntos así ya avisa, también si los dos puntos van dentro de la negrita', () => {
    expect(
      fragmentosDe(
        listaConTitulos,
        elemento('**Interno:** solo en este archivo.'),
        elemento('**Externo:** desde cualquiera.'),
      ),
    ).toEqual(['Interno:']);
  });

  it('deja la negrita que no está al principio y la que lleva los dos puntos en medio', () => {
    expect(
      hallazgosDe(
        listaConTitulos,
        elemento('El enlace **externo**: visible.'),
        elemento('El enlace **interno**: oculto.'),
        elemento('**Externo: el de fuera** llega a todos.', 2),
        elemento('**Interno: el de dentro** no sale.', 2),
        parrafo('**Externo**: visible.'),
        parrafo('**Interno**: oculto.'),
      ),
    ).toEqual([]);
  });

  it('deja las listas sin dos puntos, las de código y un único punto', () => {
    expect(
      hallazgosDe(
        listaConTitulos,
        elemento('**Externo** es visible desde otros archivos.'),
        elemento('**Interno** solo en este.'),
        elemento('`extern`: visible desde otros archivos.', 2),
        elemento('`static`: solo en este.', 2),
        elemento('**Externo**: visible.', 3),
        elemento('**Interno**: oculto.', 4),
        elemento('**Uno**.', 5),
        elemento('**Dos**.', 5),
      ),
    ).toEqual([]);
  });
});

describe('saltos de nivel en los titulares', () => {
  it('señala el titular que se salta un nivel', () => {
    const hallazgos = hallazgosDe(saltoDeNivel, titulo(2, 'Uno'), titulo(4, 'Dos'));
    expect(hallazgos.map(({ fragmento, gravedad }) => [fragmento, gravedad])).toEqual([['Dos', 'error']]);
    expect(hallazgos[0]?.mensaje).toBe('Pasa del nivel 2 al 4: falta uno de nivel 3 en medio.');
    expect(hallazgosDe(saltoDeNivel, titulo(3, 'Uno'))[0]?.mensaje).toBe(
      'Pasa del nivel 1 al 3: falta uno de nivel 2 en medio.',
    );
  });

  it('señala el titular del nivel que ya usa la página', () => {
    expect(hallazgosDe(saltoDeNivel, titulo(1, 'Uno'))[0]?.mensaje).toBe(
      'El nivel 1 es el del título de la página: aquí el primero es el 2.',
    );
  });

  it('deja bajar de uno en uno, subir de golpe y los títulos sin nivel', () => {
    expect(
      hallazgosDe(
        saltoDeNivel,
        titulo(2, 'A'),
        titulo(3, 'B'),
        titulo(4, 'C'),
        titulo(2, 'D'),
        tituloSinNivel('E'),
        titulo(3, 'F'),
      ),
    ).toEqual([]);
  });

  it('en un documento que escribe su propio título empieza en el nivel 1', () => {
    const propio = { ...documento(titulo(1, 'Guía'), titulo(2, 'Uso')), nivelDePartida: 0 };
    expect(revisar(propio, { reglas: [saltoDeNivel] })).toEqual([]);
    const sinTitulo = { ...documento(titulo(2, 'Uso')), nivelDePartida: 0 };
    expect(revisar(sinTitulo, { reglas: [saltoDeNivel] })).toHaveLength(1);
  });
});

describe('punto y coma', () => {
  const relleno = (palabras: number): string => Array.from({ length: palabras }, () => 'byte').join(' ');

  it('avisa del segundo punto y coma a menos de trescientas palabras del anterior', () => {
    const hallazgos = hallazgosDe(puntoYComa, 'Uno; dos.', `${relleno(10)} tres; cuatro.`);
    expect(hallazgos.map(({ fragmento, gravedad }) => [fragmento, gravedad])).toEqual([[';', 'aviso']]);
    expect(hallazgos[0]?.inicio).toBe(65);
    expect(hallazgos[0]?.mensaje).toBe('Otro punto y coma: el anterior está 12 palabras más arriba.');
  });

  it('deja uno solo, dos lejanos y los de las listas, las citas y el código', () => {
    expect(
      hallazgosDe(
        puntoYComa,
        'Uno; dos.',
        relleno(300),
        'Tres; cuatro.',
        elemento('cinco;'),
        elemento('seis;'),
        'Dijo «a; b» y `x; y`.',
      ),
    ).toEqual([]);
  });

  it('en los datos cuenta cada campo por separado', () => {
    expect(
      hallazgosDe(puntoYComa, 'Uno; dos.', dato('Tres; cuatro.'), dato('Cinco; seis.'), 'Siete; ocho.'),
    ).toEqual([]);
    const dentro = hallazgosDe(puntoYComa, dato('Uno; dos; tres.'));
    expect(dentro.map(({ mensaje }) => mensaje)).toEqual([
      'Otro punto y coma: el anterior está una palabra más arriba.',
    ]);
  });

  it('deja los que separan una enumeración cuyos puntos ya llevan comas', () => {
    expect(
      hallazgosDe(
        puntoYComa,
        dato('Usa siglas (CA, aritmética; CC, control; M, memoria) y las explica.'),
        dato('El rojo se escribe (0,5; 0; 0; 0,5) con el alfa ya puesto.'),
        dato('La serie 13 pide un 580; la 12, un 525; la 11, un 450.'),
      ),
    ).toEqual([]);
    // Son dos frases, y la segunda no enumera nada.
    expect(
      hallazgosDe(puntoYComa, dato('Con tres, va lento; con dos, no. A veces compensa; otras no.')),
    ).toHaveLength(1);
    // La enumeración cuenta como un solo punto y coma, y el que venga detrás se mide desde ella.
    expect(
      hallazgosDe(puntoYComa, 'La 13 pide un 580; la 12, un 525; la 11, un 450. Va bien; luego falla.').map(
        ({ mensaje }) => mensaje,
      ),
    ).toEqual(['Otro punto y coma: el anterior está 6 palabras más arriba.']);
  });

  it('la página son trescientas palabras justas, esté donde esté en el texto', () => {
    expect(hallazgosDe(puntoYComa, `Uno; ${relleno(299)}; dos.`)).toHaveLength(1);
    expect(hallazgosDe(puntoYComa, `Uno; ${relleno(300)}; dos.`)).toEqual([]);
    expect(hallazgosDe(puntoYComa, relleno(400), 'Uno; dos; tres.')).toHaveLength(1);
  });

  it('solo es una enumeración si las comas y los puntos y coma están en la misma frase', () => {
    expect(hallazgosDe(puntoYComa, 'Con comas, sí. Uno; dos; tres.')).toHaveLength(1);
    // El primero de la segunda frase está cerca del de la primera, y ese sí cuenta.
    expect(hallazgosDe(puntoYComa, 'Uno; dos. Tres, cuatro; cinco, seis; siete.')).toHaveLength(1);
  });

  it('dice la distancia como se diría', () => {
    expect(hallazgosDe(puntoYComa, 'Uno;; dos.').map(({ mensaje }) => mensaje)).toEqual([
      'Otro punto y coma pegado al anterior, sin ninguna palabra en medio.',
    ]);
  });
});

describe('líneas de separación', () => {
  it('señala la línea entera', () => {
    const [hallazgo, ...resto] = hallazgosDe(lineaDeSeparacion, 'Uno.', separador(), 'Dos.');
    expect(resto).toEqual([]);
    expect([hallazgo?.inicio, hallazgo?.fin, hallazgo?.gravedad, hallazgo?.mensaje]).toEqual([
      6,
      6,
      'error',
      'Una línea de separación: si empieza otra cosa, ponle un titular.',
    ]);
  });
});

describe('tablas para dos datos', () => {
  it('avisa de la tabla de cuatro celdas o menos', () => {
    const hallazgos = hallazgosDe(
      tablaParaDosDatos,
      celda('Tamaño'),
      celda('Velocidad'),
      celda('8'),
      celda('alta'),
    );
    expect(hallazgos.map(({ fragmento, gravedad }) => [fragmento, gravedad])).toEqual([['Tamaño', 'aviso']]);
    expect(hallazgos[0]?.mensaje).toBe('Una tabla de 4 celdas: dos datos se cuentan en una frase.');
  });

  it('deja las tablas más grandes', () => {
    expect(
      hallazgosDe(tablaParaDosDatos, ...['a', 'b', 'c', 'd', 'e', 'f'].map((texto) => celda(texto, 7))),
    ).toEqual([]);
  });
});
