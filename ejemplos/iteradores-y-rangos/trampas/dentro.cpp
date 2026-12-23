#include <print>
#include <ranges>
#include <string>
#include <type_traits>
#include <vector>

using Nombres = std::vector<std::string>;

Nombres leer() { return {"Ana", "Maximiliano Fernández", "Leo"}; }

int main() {
    using namespace std::ranges;
    Nombres guardados = leer();
    auto fuera = guardados | views::take(2);
    auto dentro = leer() | views::take(2);
    static_assert(
        std::is_same_v<decltype(fuera), take_view<ref_view<Nombres>>>);
    static_assert(
        std::is_same_v<decltype(dentro), take_view<owning_view<Nombres>>>);
    std::println("{} de {} bytes", fuera, sizeof fuera);
    std::println("{} de {} bytes", dentro, sizeof dentro);
}
