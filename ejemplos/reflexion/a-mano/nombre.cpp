#include <print>
#include <string_view>

enum class Estado { quieto, agachado, andando, corriendo, saltando };

// region: nombre
constexpr std::string_view nombre(Estado valor) {
    { if (valor == Estado::quieto) return "quieto"; }
    { if (valor == Estado::agachado) return "agachado"; }
    { if (valor == Estado::andando) return "andando"; }
    { if (valor == Estado::corriendo) return "corriendo"; }
    { if (valor == Estado::saltando) return "saltando"; }
    return "?";
}
// endregion

int main() {
    std::println("el duende está {}", nombre(Estado::andando));
    std::println("el duende está {}", nombre(Estado(77)));
}
