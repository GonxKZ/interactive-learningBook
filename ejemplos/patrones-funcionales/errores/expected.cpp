#include "marca.hpp"
#include "partes.hpp"

namespace con_expected {
// region: segundos
std::expected<int, Fallo> segundos(std::string_view texto) {
    const auto [h, m, s, bien] = parte(texto);
    if (!bien) return std::unexpected{Fallo::falta};
    const auto horas = numero(h, 24);
    if (!horas) return horas;
    const auto minutos = numero(m, 60);
    if (!minutos) return minutos;
    return numero(s, 60).transform([&](int resto) {
        return *horas * 3600 + *minutos * 60 + resto;
    });
}
// endregion
}  // namespace con_expected
