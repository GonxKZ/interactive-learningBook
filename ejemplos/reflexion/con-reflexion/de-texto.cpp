// Solo compila con GCC 16 y -std=c++26 -freflection.
#include <meta>
#include <optional>
#include <print>
#include <string_view>

enum class Estado { quieto, agachado, andando, corriendo, saltando };

// region: leer
template <typename E>
    requires std::is_enum_v<E>
constexpr std::optional<E> leer(std::string_view texto) {
    template for (constexpr auto e : std::define_static_array(enumerators_of(^^E)))
        if (texto == identifier_of(e)) return [:e:];
    return std::nullopt;
}
// endregion

int main() { std::println("{} {}", int(*leer<Estado>("andando")), leer<Estado>("volando").has_value()); }
