#include <print>
#include <tuple>

template <typename... Ts>
auto ultimo(Ts... n) {
    return std::get<sizeof...(Ts) - 1>(std::tuple(n...));
}

int main() {
    std::println("{}", ultimo(7, 2.5, "hola"));
}
