#include "marca.hpp"
#include "partes.hpp"

namespace con_codigo {
bool numero(std::string_view texto, int tope, int& sale, Fallo& fallo) {
    if (!lee(texto, sale)) {
        fallo = Fallo::no_es_numero;
        return false;
    }
    if (sale < 0 || sale >= tope) {
        fallo = Fallo::fuera_de_rango;
        return false;
    }
    return true;
}
}  // namespace con_codigo

namespace con_excepcion {
int numero(std::string_view texto, int tope) {
    int n;
    if (!lee(texto, n)) throw Error{Fallo::no_es_numero};
    if (n < 0 || n >= tope) throw Error{Fallo::fuera_de_rango};
    return n;
}
}  // namespace con_excepcion

namespace con_expected {
// region: expected
std::expected<int, Fallo> numero(std::string_view texto, int tope) {
    int n;
    if (!lee(texto, n)) return std::unexpected{Fallo::no_es_numero};
    if (n < 0 || n >= tope) return std::unexpected{Fallo::fuera_de_rango};
    return n;
}
// endregion
}  // namespace con_expected
