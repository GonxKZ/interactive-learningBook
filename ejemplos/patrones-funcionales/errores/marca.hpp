#pragma once
#include <expected>
#include <stdexcept>
#include <string_view>

enum class Fallo : unsigned char { no_es_numero, fuera_de_rango, falta };

// Las tres leen «3:52:10» y dan los segundos. Cambia cómo dicen que no.

namespace con_codigo {
// region: codigo
bool numero(std::string_view texto, int tope, int& sale, Fallo& fallo);
bool segundos(std::string_view texto, int& sale, Fallo& fallo);
// endregion
}  // namespace con_codigo

namespace con_excepcion {
// region: excepcion
struct Error : std::runtime_error {
    Fallo fallo;
    explicit Error(Fallo f) : std::runtime_error{"marca"}, fallo{f} {}
};
int numero(std::string_view texto, int tope);
int segundos(std::string_view texto);
// endregion
}  // namespace con_excepcion

namespace con_expected {
// region: expected
std::expected<int, Fallo> numero(std::string_view texto, int tope);
std::expected<int, Fallo> segundos(std::string_view texto);
// endregion
}  // namespace con_expected
