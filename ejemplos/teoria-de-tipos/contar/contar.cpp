#include "contar.hpp"
#include <print>

int main() {
    std::println("pair<Palo, bool>              {}", valores<std::pair<Palo, bool>>);
    std::println("variant<Palo, bool>           {}", valores<std::variant<Palo, bool>>);
    std::println("optional<Palo>                {}", valores<std::optional<Palo>>);
    std::println("pair<Palo, monostate>         {}", valores<std::pair<Palo, std::monostate>>);
    std::println("optional<pair<Palo, bool>>    {}", valores<std::optional<std::pair<Palo, bool>>>);
}
