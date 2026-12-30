#include <optional>
#include <print>

int main() {
    std::println("           solo  optional");
    std::println("bool    {:7} {:9}", sizeof(bool), sizeof(std::optional<bool>));
    std::println("int     {:7} {:9}", sizeof(int), sizeof(std::optional<int>));
    std::println("double  {:7} {:9}", sizeof(double), sizeof(std::optional<double>));
}
