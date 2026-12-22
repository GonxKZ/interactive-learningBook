/**
 * La memoria de `std::function` en la biblioteca de GCC: treinta y dos bytes por elemento, con la figura
 * dentro si cabe, la función que la gestiona y la que la llama. Es una tabla de Rust con dos entradas,
 * copiada en cada elemento.
 */
import { FIGURAS, tiposDe } from '../../comun/figuras.ts';
import type { TipoDeFigura } from '../../comun/figuras.ts';
import { DESTINO } from '../tipos.ts';
import type { Configuracion, Mundo, Orden, Visita } from '../tipos.ts';
import { CODIGO_CPP, MONTON_CPP, planearSinTabla } from './cpp.ts';
import { calcular, enMemoria, saltar } from './instrucciones.ts';
import { crearMonton } from './monton.ts';
import { numerar, Obra } from './obra.ts';

/** `_Any_data`: lo que cabe dentro sin pedir memoria. */
const SITIO_DENTRO = 16;
const GESTOR = 16;
const LLAMAR = 24;
const BYTES_DE_FUNCTION = 32;

const BUCLE: readonly Orden[] = [
  {
    tipo: 'leer',
    idea: 'invocador',
    lecturas: [
      { registro: null, base: 'elemento', mas: GESTOR, octetos: 8 },
      { registro: DESTINO, base: 'elemento', mas: LLAMAR, octetos: 8 },
    ],
    copias: { rdi: 'elemento' },
    instrucciones: [`cmp ${enMemoria('rbx', GESTOR)},0x0`, 'mov rdi,rbx', `call ${enMemoria('rbx', LLAMAR)}`],
  },
  saltar,
];

const LEER_FUERA: Orden = {
  tipo: 'leer',
  idea: 'fuera',
  lecturas: [{ registro: 'rax', base: 'rdi', mas: 0, octetos: 8 }],
  instrucciones: ['mov rax,QWORD PTR [rdi]'],
};

export function mundoDeFunction(franja: string, configuracion: Configuracion): Mundo {
  const { figuras } = configuracion;
  const obra = new Obra(franja, CODIGO_CPP);
  const planos = {
    circulo: planearSinTabla('circulo', configuracion),
    rectangulo: planearSinTabla('rectangulo', configuracion),
    triangulo: planearSinTabla('triangulo', configuracion),
  };
  const cabe = (tipo: TipoDeFigura): boolean => planos[tipo].tamano <= SITIO_DENTRO;

  for (const tipo of tiposDe(figuras)) {
    const { clase, campos } = FIGURAS[tipo];
    const sitios = planos[tipo].palabras
      .filter(({ corto }) => campos.includes(corto))
      .map(({ corto, desplazamiento }) => ({ nombre: corto, mas: desplazamiento }));
    const cuentas = calcular(tipo, cabe(tipo) ? 'rdi' : 'rax', sitios, { alReves: true });
    obra.funcion(`funcion-${tipo}-llamar`, {
      nombre: `_M_invoke<${clase}>`,
      papel: 'funcion',
      figura: tipo,
      ordenes: cabe(tipo) ? [cuentas] : [LEER_FUERA, cuentas],
    });
    obra.funcion(`funcion-${tipo}-gestor`, {
      nombre: `_M_manager<${clase}>`,
      papel: 'funcion',
      figura: tipo,
      ordenes: [],
    });
  }
  obra.funcion('sumar', { nombre: 'sumar', papel: 'bucle', figura: null, ordenes: BUCLE });

  const monton = crearMonton(obra, MONTON_CPP);
  const numeradas = numerar(figuras);
  const tamano = BYTES_DE_FUNCTION * figuras.length;
  let lista = 0;
  monton.pedir('lista', tamano, (direccion) => {
    lista = direccion;
    obra.bloque('lista', { nombre: 'La lista', papel: 'lista', direccion, tamano, figura: null });
  });
  const visitas = numeradas.map(({ numero, ...figura }, posicion): Visita => {
    const { tipo } = figura;
    const { clase } = FIGURAS[tipo];
    const caja = `caja-${numero}`;
    const objeto = `objeto-${numero}`;
    const elemento = lista + BYTES_DE_FUNCTION * posicion;
    const plano = planos[tipo];
    obra.bloque(caja, {
      nombre: `\`std::function\` ${numero}`,
      papel: 'caja',
      direccion: elemento,
      tamano: BYTES_DE_FUNCTION,
      figura: tipo,
      dentroDe: 'lista',
    });
    if (cabe(tipo)) {
      obra.objeto(objeto, numero, figura, { plano, direccion: elemento, dentroDe: caja });
    } else {
      monton.pedir(objeto, plano.tamano, (direccion) => {
        obra.objeto(objeto, numero, figura, { plano, direccion });
      });
      obra.palabra(caja, {
        corto: 'fuera',
        nombre: 'Dónde está la figura',
        papel: 'fuera',
        desplazamiento: 0,
        octetos: 8,
        valor: { hacia: objeto },
      });
    }
    for (let sobra = cabe(tipo) ? plano.tamano : 8; sobra < SITIO_DENTRO; sobra += 8) {
      obra.palabra(caja, {
        corto: 'relleno',
        nombre: 'Sin usar',
        papel: 'relleno',
        desplazamiento: sobra,
        octetos: 8,
        valor: { entero: 0 },
      });
    }
    obra.palabra(caja, {
      corto: 'gestor',
      nombre: `Dirección de \`_M_manager<${clase}>\``,
      papel: 'gestor',
      desplazamiento: GESTOR,
      octetos: 8,
      valor: { hacia: `funcion-${tipo}-gestor` },
    });
    obra.palabra(caja, {
      corto: 'llamar',
      nombre: `Dirección de \`_M_invoke<${clase}>\``,
      papel: 'llamar',
      desplazamiento: LLAMAR,
      octetos: 8,
      valor: { hacia: `funcion-${tipo}-llamar` },
    });
    return {
      objeto: obra.id(objeto),
      figura,
      elemento,
      bucle: obra.id('sumar'),
      principio: obra.direccionDe(objeto),
    };
  });
  return obra.terminar(visitas, BYTES_DE_FUNCTION);
}
