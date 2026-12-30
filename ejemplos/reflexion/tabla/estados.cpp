#include <array>
#include <cstddef>
#include <print>
#include <string_view>

// region: enum
enum class Estado { quieto, agachado, andando, corriendo, saltando };
// endregion

// region: tabla
constexpr std::array<std::string_view, 4> nombres{"quieto", "andando", "corriendo", "saltando"};

constexpr std::string_view nombre(Estado estado) {
    return nombres[static_cast<std::size_t>(estado)];
}
// endregion

int main() {
    // region: uso
    std::println("el duende está {}", nombre(Estado::andando));
    // endregion
}
