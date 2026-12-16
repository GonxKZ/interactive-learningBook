/**
 * En qué condiciones se mira cada página: anchos de ventana, temas y lo que el lector puede cambiar en
 * su navegador (letra más grande, menos movimiento, colores forzados, sin JavaScript) o hacer con la
 * página (imprimirla).
 */

/** De un teléfono pequeño a un monitor grande. El alto acompaña a cada ancho en un aparato real. */
export const ANCHOS = [320, 360, 390, 768, 1024, 1280, 1440, 1920] as const;
const ALTOS: Readonly<Record<(typeof ANCHOS)[number], number>> = {
  320: 568,
  360: 740,
  390: 844,
  768: 1024,
  1024: 768,
  1280: 800,
  1440: 900,
  1920: 1080,
};

/**
 * Una hoja A4 con los márgenes que pone Chrome por omisión (0,4 pulgadas) deja 717 × 1046 px CSS. Se
 * imprime sin fondos, como hace el navegador salvo que se le pida lo contrario.
 */
const IMPRESION = { ancho: 717, alto: 1046 } as const;

export type Tema = 'claro' | 'oscuro';
export type Modo = 'rapido' | 'normal' | 'completo';

export interface Condicion {
  readonly nombre: string;
  readonly ancho: number;
  readonly alto: number;
  readonly tema: Tema;
  /** La letra del navegador al doble (32 px en vez de 16), como quien la agranda en los ajustes. */
  readonly texto200: boolean;
  readonly movimientoReducido: boolean;
  readonly coloresForzados: boolean;
  readonly sinJs: boolean;
  readonly impresion: boolean;
  /** Si se mide el contraste en los píxeles, que es lo más lento. */
  readonly contraste: boolean;
}

const base = (ancho: (typeof ANCHOS)[number], tema: Tema): Condicion => ({
  nombre: `${ancho}-${tema}`,
  ancho,
  alto: ALTOS[ancho],
  tema,
  texto200: false,
  movimientoReducido: false,
  coloresForzados: false,
  sinJs: false,
  impresion: false,
  contraste: false,
});

const especial = (
  ancho: (typeof ANCHOS)[number],
  tema: Tema,
  cual: 'texto-200' | 'movimiento-reducido' | 'colores-forzados' | 'sin-js',
): Condicion => ({
  ...base(ancho, tema),
  nombre: `${ancho}-${tema}-${cual}`,
  texto200: cual === 'texto-200',
  movimientoReducido: cual === 'movimiento-reducido',
  coloresForzados: cual === 'colores-forzados',
  sinJs: cual === 'sin-js',
});

const impresion = (tema: Tema): Condicion => ({
  ...base(320, tema),
  nombre: `impresion-${tema}`,
  ancho: IMPRESION.ancho,
  alto: IMPRESION.alto,
  impresion: true,
});

/** El contraste se mide en los anchos extremos, en los dos temas y al imprimir, que cambia los colores. */
const MIDE_CONTRASTE = new Set([
  '320-claro',
  '320-oscuro',
  '1440-claro',
  '1440-oscuro',
  'impresion-claro',
  'impresion-oscuro',
]);

/**
 * Con colores forzados, Chrome pinta el texto del color del sistema aunque se le pida transparente, y sin
 * una captura del fondo sin letras no hay forma de medirlo en los píxeles. Ahí se mide todo lo demás.
 */
function puedeMedirContraste(condicion: Condicion): boolean {
  return !condicion.coloresForzados;
}

function todas(): readonly Condicion[] {
  return [
    ...ANCHOS.flatMap((ancho) => [base(ancho, 'claro'), base(ancho, 'oscuro')]),
    especial(320, 'claro', 'texto-200'),
    especial(768, 'claro', 'texto-200'),
    especial(1280, 'claro', 'texto-200'),
    especial(390, 'claro', 'movimiento-reducido'),
    especial(1280, 'oscuro', 'movimiento-reducido'),
    especial(390, 'claro', 'colores-forzados'),
    especial(1280, 'oscuro', 'colores-forzados'),
    especial(320, 'claro', 'sin-js'),
    especial(1280, 'oscuro', 'sin-js'),
    impresion('claro'),
    impresion('oscuro'),
  ];
}

export interface PeticionDeCondiciones {
  readonly modo: Modo;
  readonly anchos?: readonly number[];
  readonly temas?: readonly Tema[];
  /** Nombres concretos, como «320-claro» o «impresion-oscuro». */
  readonly solo?: readonly string[];
}

export function condiciones({ modo, anchos, temas, solo }: PeticionDeCondiciones): readonly Condicion[] {
  if (modo === 'rapido') {
    return [
      { ...base(320, 'claro'), contraste: true },
      base(768, 'claro'),
      { ...base(1440, 'oscuro'), contraste: true },
      especial(320, 'claro', 'texto-200'),
    ];
  }
  return todas()
    .filter(({ ancho }) => anchos === undefined || anchos.includes(ancho))
    .filter(({ tema }) => temas === undefined || temas.includes(tema))
    .filter(({ nombre }) => solo === undefined || solo.includes(nombre))
    .map((condicion) => ({
      ...condicion,
      contraste:
        puedeMedirContraste(condicion) && (modo === 'completo' || MIDE_CONTRASTE.has(condicion.nombre)),
    }));
}

/** «320, 1440» → [320, 1440], comprobando que son anchos que se auditan. */
export function leerAnchos(texto: string): readonly number[] {
  return texto
    .split(',')
    .map((parte) => parte.trim())
    .filter((parte) => parte !== '')
    .map((parte) => {
      const ancho = Number(parte);
      if (!Number.isInteger(ancho)) throw new Error(`«${parte}» no es un ancho`);
      if (!ANCHOS.some((a) => a === ancho)) {
        throw new Error(`El ancho ${ancho} no se audita: los anchos son ${ANCHOS.join(', ')}`);
      }
      return ancho;
    });
}

/** Los nombres que existen, para validar lo que se pide por la línea de órdenes. */
export function nombresDeCondicion(): readonly string[] {
  return todas().map(({ nombre }) => nombre);
}
