#include <functional>
#include <utility>

template <typename F, typename... Args>
    requires std::invocable<F, Args...>
constexpr decltype(auto) invocar(F&& f, Args&&... args) {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

int mitad(int n) { return n / 2; }
double mitad(double n) { return n / 2; }

int main() { return invocar(mitad, 7); }
