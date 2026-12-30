#include <expected>
#include <optional>
#include <print>
#include <tuple>
#include <utility>
#include <variant>

int main() {
    std::println("1. {}", sizeof(std::pair<char, double>));
    std::println("2. {}", sizeof(std::optional<char>));
    std::println("3. {}", sizeof(std::variant<char, short, double>));
    std::println("4. {}", sizeof(std::optional<std::optional<int>>));
    std::println("5. {}", sizeof(std::expected<double, char>));
    std::println("6. {}", sizeof(std::tuple<char, double, char>));
}
