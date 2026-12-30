#include <expected>
#include <flat_map>
#include <print>
#include <ranges>
#include <string>
#include <vector>

// region: vistas
int main() {
    namespace vistas = std::views;
    std::vector<std::string> dias{"lunes", "martes", "miércoles", "jueves", "viernes"};
    std::vector<int> grados{12, 14, 9, 11, 15};

    for (auto [dia, grado] : vistas::zip(dias, grados) | vistas::take(2)) std::println("{}: {} grados", dia, grado);

    auto de_dos_en_dos = grados | vistas::chunk(2) | std::ranges::to<std::vector<std::vector<int>>>();
    std::println("de dos en dos: {}", de_dos_en_dos);

    auto subidas = grados | vistas::adjacent_transform<2>([](int a, int b) { return b - a; }) | std::ranges::to<std::vector>();
    std::println("de un día a otro: {}", subidas);

    auto letras = dias | vistas::join_with(std::string(", ")) | std::ranges::to<std::string>();
    std::println("{}", letras);

    std::flat_map<std::string, int> mapa(std::from_range, vistas::zip(dias, grados));
    std::println("{}", mapa);
}
// endregion
