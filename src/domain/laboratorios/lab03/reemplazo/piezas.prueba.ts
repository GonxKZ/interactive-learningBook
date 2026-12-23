import { describe, expect, it } from 'vitest';
import {
  configurar,
  motorDeReemplazo,
  type AccionDeReemplazo,
  type ConfiguracionDeReemplazo,
  type EstadoDeReemplazo,
} from './motor.ts';

const { iniciar, reducir, siguiente, narrar, examinar, piezas } = motorDeReemplazo;

const cadena = (texto: string) =>
  texto.split(',').map((una) => ({ pagina: Number.parseInt(una, 10), escritura: una.endsWith('w') }));

function avanzar(configuracion: ConfiguracionDeReemplazo, pasos = Number.POSITIVE_INFINITY) {
  let estado = iniciar(configuracion);
  for (let paso = 0; paso < pasos; paso += 1) {
    const accion = siguiente(estado);
    if (accion === null) break;
    estado = reducir(estado, accion).estado;
  }
  return estado;
}

const valor = (estado: EstadoDeReemplazo, id: string) => examinar(estado, id)?.valor;
const haciaDonde = (estado: EstadoDeReemplazo, id: string) =>
  examinar(estado, id)?.relaciones.map(({ tipo, hacia }) => `${tipo} ${hacia}`);

describe('cada petición del programa es una pieza', () => {
  const configuracion = configurar({ politica: 'fifo', marcos: 2, peticiones: cadena('1,2w,1,3') });

  it('cuelga de su proceso, en orden, detrás del conjunto de trabajo si hay que mirarlo', () => {
    const conjunto = 'proceso-a/conjunto-de-trabajo';
    const deUnaPeticion = { marcos: 2, peticiones: cadena('1') };
    const conSuPolitica = iniciar(configurar({ ...deUnaPeticion, politica: 'conjunto-de-trabajo' }));
    expect(examinar(conSuPolitica, 'proceso-a')?.partes).toEqual([conjunto, 'proceso-a/peticion-1']);
    expect(examinar(conSuPolitica, conjunto)).not.toBeNull();
    expect(examinar(iniciar(configuracion), conjunto)).toBeNull();
    expect(examinar(iniciar(configuracion), 'proceso-a')?.partes).toEqual([
      'proceso-a/peticion-1',
      'proceso-a/peticion-2',
      'proceso-a/peticion-3',
      'proceso-a/peticion-4',
    ]);
    expect(examinar(iniciar(configuracion), 'proceso-a/peticion-2')).toMatchObject({
      padre: 'proceso-a',
      nombre: 'Petición 2',
    });
  });

  it('dice qué pide y cómo ha ido', () => {
    expect(valor(iniciar(configuracion), 'proceso-a/peticion-2')).toBe('Página 2, para escribir: pendiente');
    const aMedias = avanzar(configuracion, 1);
    expect(valor(aMedias, 'proceso-a/peticion-1')).toBe('Página 1: en curso');
    const final = avanzar(configuracion);
    expect([1, 2, 3, 4].map((orden) => valor(final, `proceso-a/peticion-${orden}`))).toEqual([
      'Página 1: fallo',
      'Página 2, para escribir: fallo',
      'Página 1: acierto',
      'Página 3: fallo, sale la página 1',
    ]);
  });

  it('señala dónde está ahora la página que pide: en un marco o en el disco', () => {
    const conLaUno = avanzar(configuracion, 2);
    expect(haciaDonde(conLaUno, 'proceso-a/peticion-3')).toEqual(['necesita memoria/marco-0']);
    expect(haciaDonde(conLaUno, 'proceso-a/peticion-4')).toEqual(['necesita disco/a-3']);
  });

  it('con varios procesos dice de quién es', () => {
    const dos = configurar({
      politica: 'fifo',
      marcos: 2,
      programas: [
        { proceso: 'A', peticiones: cadena('1') },
        { proceso: 'B', peticiones: cadena('1') },
      ],
    });
    expect(examinar(iniciar(dos), 'proceso-b/peticion-1')?.nombre).toBe('Petición 1 de B');
    expect(examinar(iniciar(dos), 'proceso-b/peticion-2')).toBeNull();
    expect(examinar(iniciar(dos), 'proceso-b/peticion-0')).toBeNull();
  });

  it('una página que pide el lector no cuenta como petición del programa', () => {
    const { estado } = reducir(iniciar(configuracion), {
      tipo: 'pedir',
      proceso: 'A',
      pagina: 9,
      escritura: false,
    });
    expect(valor(estado, 'proceso-a/peticion-1')).toBe('Página 1: pendiente');
  });

  it('la narración de un acierto y la de un fallo nombran su petición', () => {
    let estado = iniciar(configuracion);
    const nombradas: (readonly string[] | undefined)[] = [];
    for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado)) {
      const paso = reducir(estado, accion);
      estado = paso.estado;
      for (const suceso of paso.sucesos) {
        if (suceso.tipo === 'acierto' || suceso.tipo === 'fallo' || suceso.tipo === 'cargada')
          nombradas.push(narrar(suceso).piezas?.filter((pieza) => pieza.includes('peticion-')));
      }
    }
    expect(nombradas).toEqual([
      ['proceso-a/peticion-1'],
      ['proceso-a/peticion-1'],
      ['proceso-a/peticion-2'],
      ['proceso-a/peticion-2'],
      ['proceso-a/peticion-3'],
      ['proceso-a/peticion-4'],
      ['proceso-a/peticion-4'],
    ]);
  });
});

describe('los bits de cada marco son piezas', () => {
  const configuracion = configurar({ politica: 'reloj', marcos: 2, peticiones: cadena('1w,2,3') });

  it('solo existen en los marcos ocupados', () => {
    expect(examinar(iniciar(configuracion), 'memoria/marco-0/bit-de-uso')).toBeNull();
    expect(examinar(iniciar(configuracion), 'memoria/marco-0')?.partes).toEqual([]);
    const ocupado = avanzar(configuracion, 2);
    expect(examinar(ocupado, 'memoria/marco-0')?.partes).toEqual([
      'memoria/marco-0/bit-de-uso',
      'memoria/marco-0/bit-de-modificada',
    ]);
    expect(valor(ocupado, 'memoria/marco-0/bit-de-uso')).toBe('1');
    expect(valor(ocupado, 'memoria/marco-0/bit-de-modificada')).toBe('1');
  });

  it('el de uso, solo si la política lo mira; el de modificada, solo si alguien escribe', () => {
    const partes = (politica: ConfiguracionDeReemplazo['politica'], peticiones: string) => {
      const estado = avanzar(configurar({ politica, marcos: 2, peticiones: cadena(peticiones) }));
      const deUso = examinar(estado, 'memoria/marco-0/bit-de-uso') !== null;
      const deModificada = examinar(estado, 'memoria/marco-0/bit-de-modificada') !== null;
      expect(examinar(estado, 'memoria/marco-0')?.partes).toHaveLength(Number(deUso) + Number(deModificada));
      return [deUso, deModificada];
    };
    expect(partes('fifo', '1,2')).toEqual([false, false]);
    expect(partes('lru', '1,2w')).toEqual([false, true]);
    expect(partes('reloj', '1,2')).toEqual([true, false]);
    const { estado } = reducir(
      avanzar(configurar({ politica: 'fifo', marcos: 2, peticiones: cadena('1') })),
      { tipo: 'pedir', proceso: 'A', pagina: 2, escritura: true },
    );
    expect(valor(estado, 'memoria/marco-0/bit-de-modificada')).toBe('0');
  });

  it('la manecilla apaga el bit de uso y pasa al marco siguiente', () => {
    const buscando = avanzar(configuracion, 5);
    const { estado, sucesos } = reducir(buscando, { tipo: 'elegir' });
    expect(valor(buscando, 'memoria/marco-0/bit-de-uso')).toBe('1');
    expect(valor(estado, 'memoria/marco-0/bit-de-uso')).toBe('0');
    expect(valor(estado, 'manecilla')).toBe('Marco 1');
    expect(sucesos.flatMap((suceso) => narrar(suceso).piezas ?? [])).toEqual(['memoria/marco-0']);
  });
});

describe('cada página que hay en el disco es una pieza', () => {
  const sucias = (escribirSucias: boolean) =>
    configurar({ politica: 'fifo', marcos: 1, peticiones: cadena('1w,2'), escribirSucias });

  it('está al día hasta que se escribe en la página, y vuelve a estarlo al guardarla', () => {
    expect(examinar(iniciar(sucias(true)), 'disco')?.partes).toEqual(['disco/a-1', 'disco/a-2']);
    expect(valor(iniciar(sucias(true)), 'disco/a-1')).toBe('Al día');
    expect(valor(avanzar(sucias(true), 2), 'disco/a-1')).toBe('Le falta 1 escritura');
    expect(valor(avanzar(sucias(true)), 'disco/a-1')).toBe('Al día');
  });

  it('si la página sucia sale sin guardarse, lo escrito se pierde', () => {
    expect(valor(avanzar(sucias(false)), 'disco/a-1')).toBe('Ha perdido 1 escritura');
  });

  it('una página recién pedida no tiene copia hasta que sale sucia', () => {
    const deCeros = configurar({
      politica: 'fifo',
      marcos: 1,
      peticiones: cadena('1w,2'),
      primeraVez: 'ceros',
    });
    expect(valor(iniciar(deCeros), 'disco/a-2')).toBe('Sin copia');
    expect(valor(avanzar(deCeros), 'disco/a-1')).toBe('Al día');
  });

  it('aparece también la página que pide el lector', () => {
    const accion: AccionDeReemplazo = { tipo: 'pedir', proceso: 'A', pagina: 7, escritura: false };
    const { estado } = reducir(iniciar(sucias(true)), accion);
    expect(examinar(estado, 'disco/a-7')?.padre).toBe('disco');
    expect(examinar(estado, 'disco')?.partes).toEqual(['disco/a-1', 'disco/a-2', 'disco/a-7']);
    expect(examinar(estado, 'disco/a-8')).toBeNull();
  });

  it('un marco limpio es copia de su página del disco, y uno sucio no', () => {
    const limpia = avanzar(configurar({ politica: 'fifo', marcos: 1, peticiones: cadena('2') }));
    expect(haciaDonde(limpia, 'memoria/marco-0')).toEqual(['copia disco/a-2']);
    expect(haciaDonde(avanzar(sucias(true), 2), 'memoria/marco-0')).toEqual([]);
  });
});

it('las piezas de primer nivel no cambian de orden mientras se atiende un fallo', () => {
  const configuracion = configurar({ politica: 'reloj', marcos: 1, peticiones: cadena('1,2') });
  expect(piezas(iniciar(configuracion))).toEqual([
    'politica',
    'memoria',
    'manecilla',
    'disco',
    'proceso-a',
    'cuentas',
  ]);
  expect(piezas(avanzar(configuracion, 1))).toEqual([
    'politica',
    'memoria',
    'manecilla',
    'disco',
    'proceso-a',
    'peticion',
    'cuentas',
  ]);
});
