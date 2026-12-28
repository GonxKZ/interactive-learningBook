#include <cstddef>
#include <print>
#include <string_view>
#include <utility>

enum class Estado { quieto, agachado, andando, corriendo, saltando, volando = 500 };

// region: texto
template <auto Valor>
constexpr std::string_view texto() {
    return __PRETTY_FUNCTION__;
}
// endregion

// region: recortar
template <auto Valor>
constexpr std::string_view recorte() {
    std::string_view t = texto<Valor>();
    t.remove_prefix(t.find("Valor = ") + 8);
    t = t.substr(0, t.find_first_of(";]"));
    return t[0] == '(' ? "" : t.substr(t.rfind(':') + 1);
}

template <class E, std::size_t... N>
constexpr std::string_view buscar(E valor, std::index_sequence<N...>) {
    std::string_view hallado = "?";
    ((valor == E(N) && !recorte<E(N)>().empty() ? void(hallado = recorte<E(N)>()) : void()), ...);
    return hallado;
}

template <class E>
constexpr std::string_view nombre(E valor) {
    return buscar(valor, std::make_index_sequence<128>{});
}
// endregion

int main() {
    // region: uso
    std::println("{}", texto<Estado::andando>());
    std::println("{}", texto<Estado(77)>());
    std::println("{}, {}, {}", nombre(Estado::andando), nombre(Estado(77)), nombre(Estado::volando));
    // endregion
}
