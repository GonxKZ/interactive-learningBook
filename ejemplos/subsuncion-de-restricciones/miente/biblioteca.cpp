#include <concepts>
#include <memory>
#include <optional>
#include <print>
#include <vector>

struct SinIgual {};
using Dueño = std::unique_ptr<int>;

int main() {
    std::println("vector   == {:5}  copiar {}",
                 std::equality_comparable<std::vector<SinIgual>>,
                 std::copy_constructible<std::vector<Dueño>>);
    std::println("optional == {:5}  copiar {}",
                 std::equality_comparable<std::optional<SinIgual>>,
                 std::copy_constructible<std::optional<Dueño>>);
}
