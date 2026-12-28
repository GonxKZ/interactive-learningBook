#include <optional>
#include <print>
#include <vector>

std::optional<int> primera_mayor(std::vector<int> const& notas, int minimo) {
    for (int nota : notas)
        if (nota > minimo) return nota;
    return std::nullopt;
}

int main() {
    std::vector notas{5, 3, 9, 1};
    if (auto nota = primera_mayor(notas, 5)) std::println("la primera es {}", *nota);
    std::println("{}", primera_mayor(notas, 10).value_or(-1));
    try {
        std::println("{}", primera_mayor(notas, 10).value());
    } catch (std::bad_optional_access const& e) {
        std::println("{}", e.what());
    }
}
