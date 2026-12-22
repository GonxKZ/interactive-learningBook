import { describe, expect, it } from 'vitest';
import { dato, documento, titulo } from './_pruebas/documentos.ts';
import { hallazgosDe } from './_pruebas/revision.ts';
import { revisar } from './revisar.ts';
import { palabrasDeMaquina, vocabularioDeMaquina } from './vocabulario.ts';

/** Las palabras de máquina que cuenta la regla en un texto, en orden. */
const contadas = (texto: string): string[] => palabrasDeMaquina(texto).map(({ palabra }) => palabra);

describe('palabras de máquina', () => {
  it('reconoce los adjetivos en cualquier género y número', () => {
    expect(
      contadas('Un paso crucial, dos fases cruciales, una pieza fundamental y tres esenciales.'),
    ).toEqual(['crucial', 'cruciales', 'fundamental', 'esenciales']);
    expect(contadas('Es potente, robusta, vibrante, meticulosos e intrincadas.')).toEqual([
      'potente',
      'robusta',
      'vibrante',
      'meticulosos',
      'intrincadas',
    ]);
    expect(
      contadas(
        'Holístico, multifacética, innovadores, revolucionaria, fascinante, elegante, valiosos, duradera.',
      ),
    ).toEqual([
      'Holístico',
      'multifacética',
      'innovadores',
      'revolucionaria',
      'fascinante',
      'elegante',
      'valiosos',
      'duradera',
    ]);
  });

  it('reconoce los verbos conjugados', () => {
    expect(
      contadas(
        'Destaca, subrayó, resaltaban, evidencia, potenciará, fomentan, impulsaron, aprovecha y aborda.',
      ),
    ).toEqual([
      'Destaca',
      'subrayó',
      'resaltaban',
      'evidencia',
      'potenciará',
      'fomentan',
      'impulsaron',
      'aprovecha',
      'aborda',
    ]);
    expect(
      contadas(
        'Se adentra, se sumergió, profundiza, explora, desentrañar, navega, desbloquea, orquesta, empodera.',
      ),
    ).toEqual([
      'adentra',
      'sumergió',
      'profundiza',
      'explora',
      'desentrañar',
      'navega',
      'desbloquea',
      'orquesta',
      'empodera',
    ]);
    expect(contadas('Esto pone de relieve y puso de manifiesto el fallo.')).toEqual([
      'pone de relieve',
      'puso de manifiesto',
    ]);
  });

  it('conoce las formas irregulares de «poner de relieve»', () => {
    for (const forma of 'pone ponen puso pusieron pondrá pondrán pondría pondrían ponga pongan puesto puesta pusiera'.split(
      ' ',
    )) {
      expect(contadas(`Lo ${forma} de relieve.`)).toEqual([`${forma} de relieve`]);
    }
  });

  it('las da en el orden en que se leen y con los blancos simplificados', () => {
    expect(contadas('Es crucial. Además, pone de\n  relieve algo esencial.')).toEqual([
      'crucial',
      'Además',
      'pone de relieve',
      'esencial',
    ]);
  });

  it('un uso técnico no esconde los demás de la frase', () => {
    expect(contadas('Es crucial la clave pública, y robusta.')).toEqual(['crucial', 'robusta']);
    expect(contadas('Evidencia un fallo. Sin evidencia no vale, ni con más potencia.')).toEqual([
      'Evidencia',
      'potencia',
    ]);
  });

  it('reconoce los nombres', () => {
    expect(
      contadas(
        'El panorama, el ecosistema, un entramado, el tapiz, un abanico, la sinergia, los matices, sus complejidades.',
      ),
    ).toEqual([
      'panorama',
      'ecosistema',
      'entramado',
      'tapiz',
      'abanico',
      'sinergia',
      'matices',
      'complejidades',
    ]);
    expect(contadas('Un viaje por la historia y un recorrido por sus ideas.')).toEqual([
      'viaje',
      'recorrido',
    ]);
  });

  it('reconoce los arranques de frase, pero solo al principio', () => {
    expect(
      contadas(
        'Además, sigue. Asimismo, crece. Por otro lado, cae. En este sentido, vale. En última instancia, no. Dicho esto, sí. Ahora bien, mide.',
      ),
    ).toEqual([
      'Además',
      'Asimismo',
      'Por otro lado',
      'En este sentido',
      'En última instancia',
      'Dicho esto',
      'Ahora bien',
    ]);
    expect(contadas('Lo hace además de copiar y por otro lado del bus.')).toEqual([]);
  });

  it('no cuenta los usos técnicos', () => {
    expect(
      contadas(
        'La clave pública, la clave del diccionario, una palabra clave y los pares clave-valor. Recorre el árbol en un recorrido en anchura. Es robusto frente a fallos y robusta ante el ruido. Hace una copia profunda con aprendizaje profundo en un disco de estado sólido. Los tipos fundamentales y el teorema fundamental. La integral de la curva y los tipos integrales. Dos viajes a memoria y un viaje de ida y vuelta. El ciclo vital.',
      ),
    ).toEqual([]);
  });

  it('no cuenta los nombres de la ontología', () => {
    const texto = 'El ecosistema de paquetes es crucial y fundamental para el lenguaje.';
    expect(revisar(documento(texto), { reglas: [vocabularioDeMaquina] })).toHaveLength(1);
    expect(
      revisar(documento(texto), {
        reglas: [vocabularioDeMaquina],
        terminos: new Set(['ecosistema de paquetes']),
      }),
    ).toEqual([]);
  });

  it('no cuenta «claves» en plural ni «potencia» cuando es un nombre', () => {
    expect(
      contadas(
        'Usaban claves más fáciles; todas esas claves y estas claves. La potencia de diez, una potencia y potencias de dos.',
      ),
    ).toEqual([]);
    expect(contadas('Esto potencia el rendimiento.')).toEqual(['potencia']);
  });

  it('cuenta «clave» cuando hace de adjetivo', () => {
    expect(contadas('Es una pieza clave. Ese paso es clave. Son factores clave.')).toEqual([
      'clave',
      'clave',
      'clave',
    ]);
  });
});

describe('densidad de vocabulario de máquina', () => {
  it('avisa con tres palabras de máquina en un mismo párrafo', () => {
    const [hallazgo, ...resto] = hallazgosDe(
      vocabularioDeMaquina,
      'Es un paso crucial que aborda un problema fundamental del diseño.',
    );
    expect(resto).toEqual([]);
    expect(hallazgo?.gravedad).toBe('aviso');
    expect(hallazgo?.fragmento).toBe('crucial que aborda un problema fundamental');
    expect(hallazgo?.mensaje).toBe(
      'En el mismo párrafo hay 3 palabras de máquina: crucial, aborda, fundamental.',
    );
  });

  it('con dos no avisa', () => {
    expect(hallazgosDe(vocabularioDeMaquina, 'Es un paso crucial que aborda el diseño.')).toEqual([]);
  });

  it('en un párrafo largo las tres tienen que estar cerca', () => {
    const relleno = Array.from({ length: 160 }, () => 'byte').join(' ');
    expect(
      hallazgosDe(vocabularioDeMaquina, `Es crucial. ${relleno} Es fundamental. ${relleno} Lo aborda.`),
    ).toEqual([]);
    const [denso, ...otros] = hallazgosDe(
      vocabularioDeMaquina,
      `Es crucial. ${relleno} Es fundamental y lo aborda. Es esencial. Y es potente.`,
    );
    expect(otros).toEqual([]);
    expect(denso?.mensaje).toBe(
      'En el mismo párrafo hay 4 palabras de máquina: fundamental, aborda, esencial, potente.',
    );
  });

  it('se cuenta en cada bloque por separado y también en los datos y los titulares', () => {
    expect(hallazgosDe(vocabularioDeMaquina, 'Es crucial.', 'Es fundamental.', 'Lo aborda.')).toEqual([]);
    expect(hallazgosDe(vocabularioDeMaquina, dato('Crucial, esencial y potente.'))).toHaveLength(1);
    expect(hallazgosDe(vocabularioDeMaquina, titulo(2, 'Un panorama crucial y fundamental'))).toHaveLength(1);
  });

  it('no cuenta lo que va entre comillas ni el código', () => {
    expect(
      hallazgosDe(
        vocabularioDeMaquina,
        'El manual dice «crucial, fundamental y esencial» y `potente` es una variable.',
      ),
    ).toEqual([]);
  });
});
