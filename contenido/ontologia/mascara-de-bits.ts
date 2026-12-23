import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mascara-de-bits',
  nombre: 'máscara',
  ingles: 'bit mask',
  variantes: ['máscara de bits', 'máscaras de bits', 'bit mask', 'bitmask'],
  necesidad:
    'Nueve permisos caben en nueve bits de un entero. Para mirar o cambiar uno sin tocar los otros ocho hay que decirle al procesador en cuáles fijarse.',
  definicion:
    'Un entero cuyos 1 señalan los [[bit|bits]] con los que se quiere trabajar. Con `&` se leen o se borran, con `|` se encienden y con `^` se cambian.',
  frontera:
    'La máscara no sabe qué significa cada bit. Si dos partes del programa no usan los mismos números, una apagará los interruptores de la otra sin que nada proteste.',
  falsosAmigos: [
    {
      palabra: 'máscara vectorial',
      idioma: 'es',
      aclaracion:
        'En las instrucciones que operan con varios números a la vez, la máscara tiene un bit por número y dice cuáles participan.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Un entero sin signo y los operadores `&`, `|`, `^`, `~` y `<<`. Los paréntesis hacen falta al comparar, porque `==` va antes que `&`.',
      codigo:
        'p |= 1u << k;     /* enciende */\np &= ~(1u << k);  /* apaga */\np ^= 1u << k;     /* cambia */',
    },
    cpp: { como: 'Igual que en C. `std::bitset` hace lo mismo con nombres.' },
    java: {
      como: 'Los mismos operadores sobre `int` o `long`. Para conjuntos de constantes está `EnumSet`.',
    },
    python: {
      como: 'Los mismos operadores, sin límite de bits. Aquí `&` va antes que `==`, al contrario que en C.',
    },
    rust: { como: 'Los mismos operadores, salvo que invertir se escribe `!x` en vez de `~x`.' },
    cuda: { como: 'Igual que en C++.' },
  },
  vecinos: [
    {
      termino: 'desplazamiento-de-bits',
      vinculo: 'se-implementa-con',
      explicacion: '`1u << k` pone el único 1 en el lugar `k`.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.11 a §6.5.13' },
    { recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf', lugar: '«Neonatal C»' },
    { recurso: '09-2026-python-library-stdtypes', lugar: '«Bitwise Operations on Integer Types»' },
  ],
});
