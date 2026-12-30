#include <concepts>
#include <print>

template <typename T>
concept Separado = std::integral<T> && (sizeof(T) <= 4);
template <typename T>
concept EnLlaves = requires {
    requires std::integral<T>;
    requires sizeof(T) <= 4;
};

constexpr int cual(std::integral auto) { return 1; }
constexpr int cual(CUAL auto) { return 2; }

static_assert(cual(7) == 2);
static_assert(cual(7LL) == 1);

int main() { std::println("compila"); }
