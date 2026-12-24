#include <print>
#include <ranges>
#include <string>
#include <vector>

namespace una {
template <class R>
    requires std::ranges::input_range<R>
auto transformar(R&& rango) -> std::vector<std::ranges::range_value_t<R>> {
    std::vector<std::ranges::range_value_t<R>> salida;
    for (auto&& x : rango) salida.push_back(x + x);
    return salida;
}
}
namespace otra {
template <class R>
    requires std::ranges::input_range<R>
auto transformar(R&& rango) -> std::vector<std::ranges::range_value_t<R>> {
    std::vector<std::ranges::range_value_t<R>> salida;
    for (auto&& x : rango) salida.push_back(std::move(x));
    return salida;
}
}

int main() {
    std::vector<std::string> notas{"do", "re", "mi"};
    std::println("{} {}", una::transformar(notas), notas);
    std::println("{} {}", otra::transformar(notas), notas);
}
