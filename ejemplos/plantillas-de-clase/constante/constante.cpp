#include <print>
#include <type_traits>

template <auto N>
struct Constante {
    static constexpr auto valor = N;
};

int main() {
    std::println("{}", std::is_same_v<Constante<3>, Constante<2 + 1>>);
    std::println("{}", std::is_same_v<Constante<3>, Constante<3u>>);
    std::println("{} {}", Constante<3>::valor - 4, Constante<3u>::valor - 4);
}
