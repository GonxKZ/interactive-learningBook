// Solo compila con GCC 16 y -std=c++26 -freflection.
#include <meta>
#include <print>
#include <string_view>

enum class Estado { quieto, agachado, andando, corriendo, saltando };

// region: nombre
template <typename E>
    requires std::is_enum_v<E>
constexpr std::string_view nombre(E valor) {
    template for (constexpr auto e : std::define_static_array(enumerators_of(^^E)))
        if (valor == [:e:]) return identifier_of(e);
    return "?";
}
// endregion

int main() {
    std::println("el duende está {}", nombre(Estado::andando));
    std::println("el duende está {}", nombre(Estado(77)));
}
