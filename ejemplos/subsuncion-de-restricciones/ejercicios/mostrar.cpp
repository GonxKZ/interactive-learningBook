#include <concepts>
#include <print>
#include <ranges>
#include <string>
#include <string_view>
#include <vector>

template <typename T>
concept Texto = std::convertible_to<T const&, std::string_view>;
template <typename T>
concept Lista = std::ranges::input_range<T const&> && !Texto<T>;

void mostrar(auto const& x) { std::print("{}", x); }
void mostrar(Texto auto const& x) { std::print("«{}»", std::string_view{x}); }
void mostrar(Lista auto const& x) {
    std::print("(");
    for (char const* antes = ""; auto const& uno : x) {
        std::print("{}", antes);
        mostrar(uno);
        antes = ", ";
    }
    std::print(")");
}

int main() {
    std::vector<std::vector<std::string>> equipos{{"Ana", "Luis"}, {"Eva"}};
    mostrar(equipos);
    mostrar(7);
    mostrar("fin");
    std::println("");
}
