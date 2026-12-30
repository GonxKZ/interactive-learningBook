#include <print>
#include <type_traits>

template <typename T>
auto media(T const& notas) {
    using Nota = std::remove_cvref_t<decltype(notas[0])>;
    using Suma = std::conditional_t<std::is_integral_v<Nota>, double, Nota>;
    Suma suma{};
    int cuantas = 0;
    for (auto const& nota : notas) suma += nota, ++cuantas;
    return suma / cuantas;
}

int main() {
    int enteras[]{7, 8};
    float exactas[]{0.5F, 1.0F};
    std::println("{} {}", media(enteras), media(exactas));
    static_assert(std::is_same_v<decltype(media(exactas)), float>);
}
