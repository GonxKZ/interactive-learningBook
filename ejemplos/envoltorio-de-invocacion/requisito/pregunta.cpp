#include <concepts>
#include <functional>
#include <print>
#include <string>
#include <utility>

template <typename F, typename... Args>
#ifndef SIN_REQUISITO
    requires std::invocable<F, Args...>
#endif
decltype(auto) invocar(F&& f, Args&&... args) {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

int doble(int n) { return 2 * n; }

template <typename T>
concept SePuedeDoblar = requires(T x) { invocar(doble, x); };

int main() {
    std::println("{} {}", SePuedeDoblar<int>, SePuedeDoblar<std::string>);
}
