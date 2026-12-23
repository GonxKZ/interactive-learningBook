// Lo que puede tener una cosa del juego, con un bit para cada componente.
#pragma once
#include <cstdint>

// region: componentes
struct Posicion { float x, y; };
struct Velocidad { float x, y; };
struct Vida { int puntos; };
struct Dibujo { std::uint32_t malla, material, color, capa; };
struct Veneno { int turnos; };
// endregion

// region: mascara
using Mascara = std::uint32_t;
template <typename T> constexpr Mascara BIT = 0;
template <> constexpr Mascara BIT<Posicion> = 1;
template <> constexpr Mascara BIT<Velocidad> = 2;
template <> constexpr Mascara BIT<Vida> = 4;
template <> constexpr Mascara BIT<Dibujo> = 8;
template <> constexpr Mascara BIT<Veneno> = 16;

// El de varios a la vez: LAS_DE<Posicion, Velocidad> es 3.
template <typename... Ts>
constexpr Mascara LAS_DE = (BIT<Ts> | ... | 0u);
// endregion

// Los bytes que ya estaban escritos y pasan a otro sitio.
inline long copiados = 0;
template <typename T>
const T& copia(const T& valor) {
    copiados += sizeof(T);
    return valor;
}
