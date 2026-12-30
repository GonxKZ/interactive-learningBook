#include "carrera.hpp"

// region: con-if
std::optional<long> con_if(const Carrera& c, int dorsal) {
    const auto corredor = c.dueno(dorsal);
    if (!corredor) return std::nullopt;
    const auto club = c.club(*corredor);
    if (!club) return std::nullopt;
    const auto entrenador = c.entrenador(*club);
    if (!entrenador) return std::nullopt;
    return c.telefono(*entrenador);
}
// endregion

// region: encadenada
std::optional<long> encadenada(const Carrera& c, int dorsal) {
    return c.dueno(dorsal)
        .and_then([&](int corredor) { return c.club(corredor); })
        .and_then([&](int club) { return c.entrenador(club); })
        .and_then([&](int quien) { return c.telefono(quien); });
}
// endregion
