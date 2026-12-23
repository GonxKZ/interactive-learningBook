#include <functional>
#include <print>
#include <utility>

template <typename F, typename... Args>
constexpr decltype(auto) invocar(F&& f, Args&&... args) {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

constexpr int cuadrado(int n) { return n * n; }

int leer(int n) {
    std::print("leo ");
    return n;
}

static_assert(invocar(cuadrado, 4) == 16);

int main() { std::println("{}", invocar(leer, 9)); }
