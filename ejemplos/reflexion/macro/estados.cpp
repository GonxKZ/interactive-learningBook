#include <print>
#include <string_view>

// region: macro
#define ESTADOS(HAZ) HAZ(quieto) HAZ(agachado) HAZ(andando) HAZ(corriendo) HAZ(saltando)

#define UNO(nombre) nombre,
enum class Estado { ESTADOS(UNO) };

#define SI_ES(nombre) \
    if (estado == Estado::nombre) return #nombre;
constexpr std::string_view nombre(Estado estado) {
    ESTADOS(SI_ES)
    return "?";
}
// endregion

int main() { std::println("el duende está {}", nombre(Estado::andando)); }
