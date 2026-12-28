#include <print>
#include <ranges>
#include <string>
#include <vector>

using Nombres = std::vector<std::string>;

Nombres leer() { return {"Ana", "Maximiliano Fernández", "Leo"}; }

auto primeros(Nombres const& todos) { return todos | std::views::take(2); }

int main() {
    auto dos = primeros(leer());
    for (std::string const& n : dos) std::println("{}", n);
}
