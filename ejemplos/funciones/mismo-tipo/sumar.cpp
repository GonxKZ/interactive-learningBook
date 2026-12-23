#include <type_traits>

[[nodiscard]] inline auto sumar(int a, int b) noexcept -> int {
    return a + b;
}

static_assert(std::is_same_v<decltype(sumar), int(int, int) noexcept>);
