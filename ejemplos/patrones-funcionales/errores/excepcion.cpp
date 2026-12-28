#include "marca.hpp"
#include "partes.hpp"

namespace con_excepcion {
// region: segundos
int segundos(std::string_view texto) {
    const auto [h, m, s, bien] = parte(texto);
    if (!bien) throw Error{Fallo::falta};
    const int horas = numero(h, 24), minutos = numero(m, 60);
    return horas * 3600 + minutos * 60 + numero(s, 60);
}
// endregion
}  // namespace con_excepcion
