#include <concepts>
#include <functional>
#include <print>
#include <utility>

template <class F, class... Args>
    requires std::invocable<F, Args...>
constexpr decltype(auto) invocar(F&& f, Args&&... args) {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

int main() {
    int numero = 7;
    invocar([](int& n) -> int& { return n; }, numero) = 8;
    static_assert(invocar([](int a, int b) { return a * b; }, 6, 7) == 42);
    std::println("{}", numero);
}
