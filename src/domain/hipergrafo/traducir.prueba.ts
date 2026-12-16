import { describe, expect, it } from 'vitest';
import {
  ABIERTO,
  conArista,
  conCarpeta,
  conRuta,
  COPIA,
  DATOS,
  HITO_ABIERTO,
  HITO_ORIGEN,
} from './_pruebas/datos.ts';
import { traducirGrafo } from './traducir.ts';

describe('la traducción del grafo al dominio', () => {
  const { hipergrafo, problemas } = traducirGrafo(DATOS);

  it('no encuentra problemas en datos coherentes', () => {
    expect(problemas).toEqual([]);
  });

  it('traduce cada hito campo a campo y descarta su categoría y sus rutas', () => {
    expect(hipergrafo.hitos[0]).toEqual({
      id: 'ms-1990-abierto',
      anio: 1990,
      aniosDeSusFuentes: { desde: 1990, hasta: 1990 },
      fechas: {},
      titulo: 'Un libro que se puede compartir',
      era: '1980-1999: Sistemas modernos',
      arco: 'Libros abiertos',
      carpetas: ['01_fundamentos_calculo_y_maquina'],
      recursos: ['libro-abierto'],
      problemaPrevio: 'Los libros no se podian compartir',
      mecanismo: 'Licencia abierta',
      queResolvio: 'Cualquiera puede leerlo',
      nuevoLimite: 'Hay que citar al autor',
    });
  });

  it('ordena los hitos por año, aunque lleguen en otro orden', () => {
    const { hipergrafo: alReves } = traducirGrafo({ ...DATOS, hitos: [HITO_ORIGEN, HITO_ABIERTO] });
    expect(alReves.hitos.map((hito) => hito.id)).toEqual(['ms-1990-abierto', 'ms-2026-origen']);
    const empate = { ...HITO_ORIGEN, id: 'ms-1990-antes', year: 1990 } as const;
    const { hipergrafo: empatados } = traducirGrafo({ ...DATOS, hitos: [HITO_ABIERTO, empate] });
    expect(empatados.hitos.map((hito) => hito.id)).toEqual(['ms-1990-abierto', 'ms-1990-antes']);
    const { hipergrafo: empatadosAlReves } = traducirGrafo({ ...DATOS, hitos: [empate, HITO_ABIERTO] });
    expect(empatadosAlReves.hitos.map((hito) => hito.id)).toEqual(['ms-1990-abierto', 'ms-1990-antes']);
  });

  it('manda el año, no el identificador, aunque el identificador diga otro año', () => {
    const malFechado = { ...HITO_ORIGEN, id: 'ms-1900-mal-fechado', year: 2026 } as const;
    const { hipergrafo: ordenado } = traducirGrafo({ ...DATOS, hitos: [malFechado, HITO_ABIERTO] });
    expect(ordenado.hitos.map((hito) => hito.id)).toEqual(['ms-1990-abierto', 'ms-1900-mal-fechado']);
  });

  it('traduce las aristas', () => {
    expect(hipergrafo.aristas).toEqual([
      {
        id: 'e-001',
        tipo: 'problem_to_solution',
        desde: 'ms-1990-abierto',
        hacia: 'ms-2026-origen',
        porQue: '[Libros abiertos] Hay que citar al autor -> Un encargo escrito',
      },
      {
        id: 'e-002',
        tipo: 'prerequisite',
        desde: '01_fundamentos_calculo_y_maquina',
        hacia: 'ms-1990-abierto',
        porQue: 'La aritmetica va antes',
      },
    ]);
  });

  it('nombra las carpetas por su título cuando una arista dice cuál dominar antes de cuál', () => {
    const datos = conArista('e-002', {
      target: '07_c_y_cpp_estandares_y_modelo_de_objetos',
      target_type: 'folder',
      rationale:
        'Dominar 01_fundamentos_calculo_y_maquina antes de abordar 07_c_y_cpp_estandares_y_modelo_de_objetos',
    });
    expect(traducirGrafo(datos).hipergrafo.aristas[1]?.porQue).toBe(
      'Dominar «Fundamentos de calculo» antes de abordar «C y C++»',
    );
  });

  it('deja el texto como está si no nombra exactamente dos carpetas', () => {
    for (const rationale of [
      'Dominar 01_fundamentos_calculo_y_maquina antes de abordar 02_cpu_caches_y_transferencia',
      'Dominar la aritmetica antes de abordar 07_c_y_cpp_estandares_y_modelo_de_objetos',
      'Conviene dominar 01_fundamentos_calculo_y_maquina antes de abordar 07_c_y_cpp_estandares_y_modelo_de_objetos',
      'Dominar 02_cpu_caches_y_transferencia antes de abordar 07_c_y_cpp_estandares_y_modelo_de_objetos',
      'Conviene Dominar 01_fundamentos_calculo_y_maquina antes de abordar 07_c_y_cpp_estandares_y_modelo_de_objetos',
      'Dominar 01_fundamentos_calculo_y_maquina antes de abordar 07_c_y_cpp_estandares_y_modelo_de_objetos cuanto antes',
    ]) {
      expect(traducirGrafo(conArista('e-002', { rationale })).hipergrafo.aristas[1]?.porQue).toBe(rationale);
    }
  });

  describe('cuando una arista dice qué fuentes comparten dos carpetas', () => {
    const conTexto = (rationale: string) =>
      conArista('e-002', {
        target: '07_c_y_cpp_estandares_y_modelo_de_objetos',
        target_type: 'folder',
        type: 'historical_influence',
        rationale,
      });
    const porQue = (rationale: string): string | undefined =>
      traducirGrafo(conTexto(rationale)).hipergrafo.aristas[1]?.porQue;

    it('nombra las obras por su título, con o sin tilde en el original', () => {
      for (const idénticas of ['identicas', 'idénticas']) {
        expect(porQue(`Comparten 1 fuente(s) primaria(s) ${idénticas} por SHA-256 (ej. libro-abierto)`)).toBe(
          'Comparten una fuente primaria, archivada en las dos carpetas: «Un libro abierto».',
        );
      }
      expect(
        traducirGrafo(conTexto('Comparten 1 fuente(s) primaria(s) identicas por SHA-256 (ej. libro-abierto)'))
          .problemas,
      ).toEqual([]);
    });

    it('comprueba que las cuenta bien y que el ejemplo está en las dos', () => {
      const { problemas } = traducirGrafo(
        conTexto(
          'Comparten 2 fuente(s) primaria(s) identicas por SHA-256 (ej. libro-abierto, norma-c, no-existe)',
        ),
      );
      expect(problemas).toEqual([
        '«e-002».rationale dice que las dos carpetas comparten 2 fuentes y comparten 1.',
        '«e-002».rationale pone de ejemplo «norma-c», que no está en las dos carpetas.',
        '«e-002».rationale pone de ejemplo «no-existe», que no está en el catálogo.',
      ]);
    });

    it('enumera dos y tres obras como se escribe en español', () => {
      /** Otra obra archivada en las dos carpetas: su original en la 01 y su copia en la 07. */
      const compartida = (id: string, sha256: string, title: string) => [
        { ...ABIERTO, id, source_id: id, title, sha256 },
        { ...COPIA, id: `${id}-copia`, source_id: id, title, sha256 },
      ];
      const conTres = (ejemplos: string) => {
        const datos = conTexto(`Comparten 3 fuente(s) primaria(s) identicas por SHA-256 (ej. ${ejemplos})`);
        return traducirGrafo({
          ...datos,
          obras: [
            ...datos.obras,
            ...compartida('segundo-libro', 'e'.repeat(64), 'Un segundo libro'),
            ...compartida('tercer-libro', 'f'.repeat(64), 'Un tercer libro'),
          ],
        });
      };
      const dos = conTres('libro-abierto, segundo-libro');
      expect(dos.problemas).toEqual([]);
      expect(dos.hipergrafo.aristas[1]?.porQue).toBe(
        'Comparten 3 fuentes primarias, archivadas en las dos carpetas; entre ellas, «Un libro abierto» y «Un segundo libro».',
      );
      const tres = conTres('libro-abierto, segundo-libro, tercer-libro');
      expect(tres.problemas).toEqual([]);
      expect(tres.hipergrafo.aristas[1]?.porQue).toBe(
        'Comparten 3 fuentes primarias, archivadas en las dos carpetas: «Un libro abierto», «Un segundo libro» y «Un tercer libro».',
      );
    });

    it('deja el texto como está si la frase no es solo esa', () => {
      for (const rationale of [
        'Nota: Comparten 1 fuente(s) primaria(s) identicas por SHA-256 (ej. libro-abierto)',
        'Comparten 1 fuente(s) primaria(s) identicas por SHA-256 (ej. libro-abierto) y nada más',
      ]) {
        expect(porQue(rationale)).toBe(rationale);
      }
    });
  });

  it('enumera las fuentes compartidas como se escribe en español', () => {
    const fixture = conArista('e-002', {
      target: '07_c_y_cpp_estandares_y_modelo_de_objetos',
      target_type: 'folder',
      rationale: 'Comparten 2 fuente(s) primaria(s) identicas por SHA-256 (ej. libro-abierto)',
    });
    expect(traducirGrafo(fixture).hipergrafo.aristas[1]?.porQue).toBe(
      'Comparten 2 fuentes primarias, archivadas en las dos carpetas; entre ellas, «Un libro abierto».',
    );
  });

  it('traduce las hiperaristas con los años de sus fuentes', () => {
    expect(hipergrafo.hiperaristas).toEqual([
      {
        id: 'he-tema',
        titulo: 'Un tema transversal',
        tema: 'Lo que cruza carpetas',
        aniosDeSusFuentes: { desde: 1990, hasta: 1990 },
        carpetas: ['01_fundamentos_calculo_y_maquina'],
        recursos: ['libro-abierto'],
        hitos: ['ms-1990-abierto'],
      },
    ]);
  });

  it('traduce las rutas, su dirección y su nivel', () => {
    expect(hipergrafo.rutas).toEqual([
      {
        id: 'track-01-prueba',
        titulo: 'Ruta 1: de abajo arriba',
        direccion: 'ascendente',
        nivel: 'De introductorio a avanzado',
        descripcion: 'Una ruta de prueba',
        carpetas: ['01_fundamentos_calculo_y_maquina'],
        recursos: ['libro-abierto'],
      },
    ]);
    const bajada = traducirGrafo(conRuta({ direction: 'top_down', level: 'intermedio -> avanzado' }));
    expect(bajada.hipergrafo.rutas[0]).toMatchObject({
      direccion: 'descendente',
      nivel: 'De intermedio a avanzado',
    });
    expect(traducirGrafo(conRuta({ direction: 'thematic' })).hipergrafo.rutas[0]?.direccion).toBe('tematica');
  });

  it('traduce las carpetas y sus bloques', () => {
    expect(hipergrafo.carpetas.map((carpeta) => carpeta.bloques)).toEqual(['todos', ['A'], ['G', 'I']]);
    expect(hipergrafo.carpetas[2]).toEqual({
      id: '07_c_y_cpp_estandares_y_modelo_de_objetos',
      titulo: 'C y C++',
      pilar: 'cpp-core',
      descripcion: 'Normas y modelo de objetos',
      bloques: ['G', 'I'],
      prerrequisitos: ['01_fundamentos_calculo_y_maquina'],
      continuaEn: [],
      hiperaristas: [],
      entradas: ['norma-c'],
    });
  });

  it('rechaza un bloque que no existe', () => {
    const datos = conCarpeta('01_fundamentos_calculo_y_maquina', {
      prompt_blocks: ['A', 'Z', 'Transversal A-T'],
    });
    expect(traducirGrafo(datos).problemas).toEqual([
      '«01_fundamentos_calculo_y_maquina»: prompt_blocks nombra «Z», que no es un bloque del encargo.',
      '«01_fundamentos_calculo_y_maquina»: prompt_blocks nombra «Transversal A-T», que no es un bloque del encargo.',
    ]);
  });

  it('solo dice «todos» si la carpeta no nombra ningún otro bloque', () => {
    const datos = conCarpeta('01_fundamentos_calculo_y_maquina', { prompt_blocks: ['Transversal A-T', 'A'] });
    const { hipergrafo: traducido, problemas: avisos } = traducirGrafo(datos);
    expect(traducido.carpetas[1]?.bloques).toEqual(['A']);
    expect(avisos).toEqual([
      '«01_fundamentos_calculo_y_maquina»: prompt_blocks nombra «Transversal A-T», que no es un bloque del encargo.',
    ]);
  });
});
