import { describe, expect, it } from 'vitest';
import { documento } from './_pruebas/documentos.ts';
import { fragmentosDe, hallazgosDe } from './_pruebas/revision.ts';
import { anglicismo, bajoElCapo } from './jerga.ts';
import { revisar } from './revisar.ts';

describe('bajo el capó', () => {
  it('señala las metáforas de motor y de tripas', () => {
    const hallazgos = hallazgosDe(
      bajoElCapo,
      'Veamos qué pasa bajo el capó. Mira en las tripas del núcleo y en sus tripas. Por debajo, el núcleo copia.',
    );
    expect(hallazgos.map(({ fragmento }) => fragmento)).toEqual([
      'bajo el capó',
      'en las tripas',
      'en sus tripas',
      'Por debajo',
    ]);
    expect(hallazgos[0]?.mensaje).toBe('«bajo el capó» no dice dónde: nombra el sitio.');
    expect(hallazgosDe(bajoElCapo, 'Bajo el capó hay un bucle.')[0]?.gravedad).toBe('error');
  });

  it('deja «por debajo de» y el capó de un coche', () => {
    expect(
      hallazgosDe(
        bajoElCapo,
        'La latencia queda por debajo de 10 ms. Por debajo de la pila está el montón. El capó del coche.',
      ),
    ).toEqual([]);
  });
});

describe('anglicismos', () => {
  it('avisa del anglicismo y dice la palabra en español', () => {
    const [hallazgo, ...resto] = hallazgosDe(anglicismo, 'El overhead de la llamada es pequeño.');
    expect(resto).toEqual([]);
    expect(hallazgo?.gravedad).toBe('aviso');
    expect(hallazgo?.fragmento).toBe('overhead');
    expect(hallazgo?.mensaje).toBe(
      '«overhead» es un anglicismo: en español, «sobrecoste» o «coste añadido».',
    );
  });

  it('reconoce los verbos conjugados y con pronombre', () => {
    expect(
      fragmentosDe(
        anglicismo,
        'Hay un trade-off. Tienes que setear la variable, testearla y debuggear. Lo deployaron con su performance.',
      ),
    ).toEqual(['trade-off', 'setear', 'testearla', 'debuggear', 'deployaron', 'performance']);
  });

  it('propone la palabra española adecuada para cada anglicismo del catálogo', () => {
    const casos: readonly (readonly [string, string])[] = [
      ['Mide la performance del bucle.', '«rendimiento»'],
      ['El overhead de la llamada es pequeño.', '«sobrecoste» o «coste añadido»'],
      ['Hay un trade-off entre espacio y tiempo.', '«compromiso» o «precio»'],
      ['El disco es el bottleneck del sistema.', '«cuello de botella»'],
      ['Funciona out   of\nthe box en Linux.', '«de serie»'],
      ['Una prueba end-to-end tarda diez segundos.', '«de extremo a extremo»'],
      ['Sigue estas best practices al escribir.', '«buenas prácticas»'],
      ['El mayor pain point es el arranque.', '«problema»'],
      ['Este workaround evita el fallo.', '«apaño» o «rodeo»'],
      ['Añade una feature nueva al núcleo.', '«función» o «característica»'],
      ['Con ese approach se ahorra una copia.', '«enfoque»'],
      ['Este insight explica la latencia.', '«idea» o «hallazgo»'],
      ['Pide feedback antes de cerrar el cambio.', '«respuesta» o «comentarios»'],
      ['Elige un índice random en la tabla.', '«aleatorio»'],
      ['Un bucle muy performante en caché.', '«eficiente» o «rápido» o «rendir» o «funcionar»'],
      ['El deployment tarda dos minutos.', '«desplegar» o «despliegue»'],
      ['Hay que setear la bandera.', '«asignar» o «poner»'],
      ['Al resetear el contador vuelve a cero.', '«reiniciar»'],
      ['Falta linkear la biblioteca matemática.', '«enlazar»'],
      ['Conviene testearla con ceros.', '«probar»'],
      ['Hay que debuggear la carrera.', '«depurar»'],
      ['No conviene hardcodear la ruta.', '«escribir fijo en el código»'],
      ['Puedes customizar el aviso.', '«personalizar»'],
      ['Vamos a mergear la rama.', '«fusionar»'],
      ['Al parsear la cabecera falla.', '«analizar»'],
      ['Conviene loguear cada intento.', '«registrar»'],
      ['Basta con printear el puntero.', '«imprimir»'],
      ['Debes checkear el código de salida.', '«comprobar»'],
      ['El programa puede crashear sin aviso.', '«fallar» o «romperse»'],
      ['Toca updatear el compilador.', '«actualizar»'],
      ['El motor debe performar sin pausas.', '«rendir» o «funcionar»'],
    ];
    for (const [texto, alternativa] of casos) {
      const [hallazgo, ...resto] = hallazgosDe(anglicismo, texto);
      expect(resto, texto).toEqual([]);
      expect(hallazgo?.mensaje, texto).toContain(`en español, ${alternativa}.`);
    }
  });

  it('reconoce mayúsculas y no se confunde con cursivas en otra parte del párrafo', () => {
    const [mayuscula] = hallazgosDe(anglicismo, 'Overhead en el *arranque* del proceso.');
    expect(mayuscula?.fragmento).toBe('Overhead');
    expect(mayuscula?.mensaje).toBe(
      '«Overhead» es un anglicismo: en español, «sobrecoste» o «coste añadido».',
    );
    expect(fragmentosDe(anglicismo, 'En *cursiva* antes y performance después.')).toEqual(['performance']);
    expect(fragmentosDe(anglicismo, 'El overhead va antes que la *cursiva*.')).toEqual(['overhead']);

    // Comprueba la frontera exacta cuando una cursiva toca el principio o el final del anglicismo.
    const tocandoInicio = revisar(
      {
        bloques: [
          {
            clase: 'parrafo',
            piezas: [
              { clase: 'texto', texto: 'Ver ', inicio: 0, cursiva: true },
              { clase: 'texto', texto: 'overhead', inicio: 4 },
              { clase: 'texto', texto: ' ya', inicio: 12, cursiva: true },
            ],
            inicio: 0,
            fin: 15,
          },
        ],
        comentarios: [],
        nivelDePartida: 1,
      },
      { reglas: [anglicismo] },
    );
    expect(tocandoInicio.map(({ fragmento }) => fragmento)).toEqual(['overhead']);
  });

  it('deja la palabra en español, la cursiva del término inglés, el código y lo que se cita', () => {
    expect(
      hallazgosDe(
        anglicismo,
        'El rendimiento y el *overhead* de `performance` según el informe «best practices».',
      ),
    ).toEqual([]);
  });

  it('deja los nombres propios: van con mayúscula en medio de una frase', () => {
    expect(
      hallazgosDe(
        anglicismo,
        'Con el curso gratuito Performance Ninja lo practicas.',
        'Lo hizo Feedback Ltd.',
      ),
    ).toEqual([]);
    expect(fragmentosDe(anglicismo, 'Lo mide. Performance y memoria van juntas.')).toEqual(['Performance']);
  });

  it('deja las palabras que presenta la ontología del libro', () => {
    const conOntologia = revisar(documento('Mide la performance.'), {
      reglas: [anglicismo],
      terminos: new Set(['performance']),
    });
    expect(conOntologia).toEqual([]);
  });
});
