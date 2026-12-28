#include "marca.hpp"
#include "partes.hpp"

namespace con_codigo {
// region: segundos
bool segundos(std::string_view texto, int& sale, Fallo& fallo) {
    const auto [h, m, s, bien] = parte(texto);
    if (!bien) {
        fallo = Fallo::falta;
        return false;
    }
    int horas, minutos, resto;
    if (!numero(h, 24, horas, fallo)) return false;
    if (!numero(m, 60, minutos, fallo)) return false;
    if (!numero(s, 60, resto, fallo)) return false;
    sale = horas * 3600 + minutos * 60 + resto;
    return true;
}
// endregion
}  // namespace con_codigo
