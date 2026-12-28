#include <concepts>
#include <functional>
#include <string>
#include <utility>

template <typename F, typename... Args>
    requires std::invocable<F, Args...>
decltype(auto) invocar(F&& f, Args&&... args) {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

int doble(int n) { return 2 * n; }

int main() { return invocar(doble, std::string("siete")); }
