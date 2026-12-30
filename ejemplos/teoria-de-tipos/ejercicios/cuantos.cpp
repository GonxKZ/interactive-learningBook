#include "contar.hpp"
#include <print>

int main() {
    using Dos = std::variant<bool, std::optional<bool>>;
    std::println("{}", valores<Dos>);
    std::println("{}", valores<std::pair<Dos, Palo>>);
    std::println("{}", valores<std::optional<std::monostate>>);
    std::println("{}", valores<std::variant<bool, bool>>);
}
