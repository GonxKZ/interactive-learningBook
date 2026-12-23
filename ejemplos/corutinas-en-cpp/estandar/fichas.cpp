#include <cctype>
#include <generator>
#include <print>
#include <ranges>
#include <string_view>

// region: fichas
std::generator<std::string_view> fichas(std::string_view texto) {
    std::size_t i = 0;
    while (i < texto.size()) {
        if (std::isspace(static_cast<unsigned char>(texto[i]))) {
            i++;
            continue;
        }
        std::size_t desde = i++;
        if (std::isalnum(static_cast<unsigned char>(texto[desde])))
            while (i < texto.size() && std::isalnum(static_cast<unsigned char>(texto[i]))) i++;
        co_yield texto.substr(desde, i - desde);
    }
}

int main() {
    for (auto ficha : fichas("sea total = 12 + iva;") | std::views::take(4)) std::print("[{}] ", ficha);
    std::println("");
}
// endregion
