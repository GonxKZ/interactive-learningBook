#include <algorithm>
#include <print>
#include <ranges>
#include <string>
#include <string_view>
#include <vector>

std::vector<int> leer() { return {5, 3, 9, 1}; }

int main() {
    std::vector v = leer();
    std::println("{}", *std::ranges::max_element(v));
#ifdef TEMPORAL
    std::println("{}", *std::ranges::max_element(leer()));
#endif
    std::string frase = "hola, mundo";
    auto coma = std::ranges::find(std::string_view(frase), ',');
    std::println("{}", coma - std::string_view(frase).begin());

    using namespace std::ranges;
    std::println("{} {}", borrowed_range<std::vector<int>>,
                 borrowed_range<std::vector<int>&>);
}
