#include <algorithm>
#include <map>
#include <print>
#include <ranges>
#include <string_view>

constexpr std::string_view registro = "200 /inicio 31\n"
                                      "404 /favicon.ico 2\n"
                                      "200 /buscar 870\n"
                                      "500 /buscar 1204\n"
                                      "404 /favicon.ico 3\n"
                                      "200 /inicio 28";

auto en_texto = std::views::transform(
    [](auto const& trozo) { return std::string_view(trozo); });
auto campos(std::string_view linea) {
    return linea | std::views::split(' ') | en_texto;
}

int main() {
    auto fallos = registro | std::views::split('\n') | en_texto |
                  std::views::filter([](std::string_view linea) {
                      return !linea.starts_with("200");
                  }) |
                  std::views::transform([](std::string_view linea) {
                      return *std::next(campos(linea).begin());
                  });
    std::println("{}", fallos);

    std::map<std::string_view, int> cuenta;
    for (std::string_view pagina : fallos) ++cuenta[pagina];
    std::println("{}", cuenta);
}
