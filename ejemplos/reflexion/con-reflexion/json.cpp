// Solo compila con GCC 16 y -std=c++26 -freflection.
#include <format>
#include <meta>
#include <print>
#include <string>

struct Punto {
    double x, y;
};
struct Particula {
    Punto donde;
    int vecinas;
    double masa;
};

// region: json
template <class T>
std::string json(const T& valor) {
    if constexpr (std::is_arithmetic_v<T>) {
        return std::format("{}", valor);
    } else {
        constexpr auto permiso = std::meta::access_context::current();
        std::string texto;
        template for (constexpr auto m : std::define_static_array(nonstatic_data_members_of(^^T, permiso))) {
            if (!texto.empty()) texto += ", ";
            texto += std::format("\"{}\": {}", identifier_of(m), json(valor.[:m:]));
        }
        return "{" + texto + "}";
    }
}
// endregion

int main() { std::println("{}", json(Particula{{1, 2.5}, 7, 0.25})); }
