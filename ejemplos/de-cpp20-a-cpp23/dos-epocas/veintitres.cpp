#include <algorithm>
#include <flat_map>
#include <print>
#include <ranges>
#include <string>
#include <vector>

// region: todo
struct Nota {
    std::string quien;
    double cuanto;
};

int main() {
    std::vector<Nota> notas{{.quien = "Ana", .cuanto = 7.5},
                            {.quien = "Luis", .cuanto = 4.0},
                            {.quien = "Ana", .cuanto = 9.0},
                            {.quien = "Marta", .cuanto = 6.5},
                            {.quien = "Luis", .cuanto = 5.5}};

    std::flat_map<std::string, std::vector<double>> por_nombre;
    for (const auto &[quien, cuanto] : notas) por_nombre[quien].push_back(cuanto);

    for (auto [puesto, par] : por_nombre | std::views::enumerate) {
        const auto &[quien, suyas] = par;
        std::println("{}. {:<6}{:.2f}", puesto + 1, quien, std::ranges::fold_left(suyas, 0.0, std::plus{}) / suyas.size());
    }
}
// endregion
