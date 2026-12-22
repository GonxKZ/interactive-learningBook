import { describe, expect, it } from 'vitest';
import { nombreDeLaBiblioteca, SINONIMOS_DE_LA_BIBLIOTECA } from './biblioteca.ts';
import type { ClaseDeNombre } from './biblioteca.ts';

const nombres = (texto: string): string[] => texto.trim().split(/\s+/u);

const DE_CPP: readonly [ClaseDeNombre, readonly string[]][] = [
  ['espacio', ['std']],
  [
    'tipo',
    nombres(`std::string std::string_view std::nullptr_t std::byte std::FILE std::mutex std::thread
      std::size_t std::ptrdiff_t std::int8_t std::int16_t std::int32_t std::int64_t
      std::uint8_t std::uint16_t std::uint32_t std::uint64_t`),
  ],
  [
    'plantilla',
    nombres(`std::vector std::array std::map std::unordered_map std::set std::unique_ptr std::shared_ptr
      std::weak_ptr std::function std::pair std::tuple std::optional std::variant std::span
      std::initializer_list std::reference_wrapper std::atomic std::basic_string`),
  ],
  [
    'concepto',
    nombres(`std::integral std::signed_integral std::unsigned_integral std::floating_point std::same_as
      std::convertible_to std::derived_from std::invocable std::regular std::copyable std::movable
      std::totally_ordered std::equality_comparable std::default_initializable`),
  ],
  ['valor', nombres('std::cout std::endl')],
  [
    'plantilla-de-valor',
    nombres(`std::move std::forward std::swap std::declval std::as_const std::max std::min std::get
      std::make_unique std::make_shared std::is_same_v std::is_integral_v std::is_const_v
      std::is_reference_v std::is_pointer_v`),
  ],
];

const DE_LOS_DOS: readonly [ClaseDeNombre, readonly string[]][] = [
  [
    'tipo',
    nombres(`FILE size_t ptrdiff_t intptr_t uintptr_t int8_t int16_t int32_t int64_t
      uint8_t uint16_t uint32_t uint64_t`),
  ],
  ['valor', nombres('printf malloc free strlen memcpy NULL')],
];

describe('los nombres de la biblioteca', () => {
  it.each(DE_CPP)('los de C++ que son %s solo están en C++', (clase, suyos) => {
    for (const nombre of suyos) {
      expect([nombre, nombreDeLaBiblioteca(nombre, 'cpp')]).toEqual([nombre, clase]);
      expect([nombre, nombreDeLaBiblioteca(nombre, 'c')]).toEqual([nombre, null]);
    }
  });

  it.each(DE_LOS_DOS)('los que son %s y vienen de C están en los dos', (clase, suyos) => {
    for (const nombre of suyos) {
      expect([nombre, nombreDeLaBiblioteca(nombre, 'cpp')]).toEqual([nombre, clase]);
      expect([nombre, nombreDeLaBiblioteca(nombre, 'c')]).toEqual([nombre, clase]);
    }
  });

  it('un nombre cualquiera no es de la biblioteca', () => {
    expect(nombreDeLaBiblioteca('cosa', 'cpp')).toBeNull();
    expect(nombreDeLaBiblioteca('constructor', 'c')).toBeNull();
  });

  it('en x86-64 con Linux, cada sinónimo es el tipo fundamental que dice GCC', () => {
    // `echo __SIZE_TYPE__ | gcc -E -P -` y sus hermanos: __INT64_TYPE__, __UINT8_TYPE__…
    const deGcc: Readonly<Record<string, string>> = {
      size_t: 'unsigned long',
      ptrdiff_t: 'long',
      int8_t: 'signed char',
      int16_t: 'short',
      int32_t: 'int',
      int64_t: 'long',
      uint8_t: 'unsigned char',
      uint16_t: 'unsigned short',
      uint32_t: 'unsigned int',
      uint64_t: 'unsigned long',
    };
    const soloSinStd: Readonly<Record<string, string>> = { intptr_t: 'long', uintptr_t: 'unsigned long' };
    for (const [nombre, tipo] of Object.entries(soloSinStd)) {
      expect([nombre, SINONIMOS_DE_LA_BIBLIOTECA[nombre]]).toEqual([nombre, tipo]);
    }
    for (const [nombre, tipo] of Object.entries(deGcc)) {
      expect([nombre, SINONIMOS_DE_LA_BIBLIOTECA[nombre]]).toEqual([nombre, tipo]);
      expect([nombre, SINONIMOS_DE_LA_BIBLIOTECA[`std::${nombre}`]]).toEqual([nombre, tipo]);
    }
  });
});
