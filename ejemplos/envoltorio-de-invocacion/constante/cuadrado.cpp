#include <functional>
#include <utility>

template <typename F, typename... Args>
#ifdef CONSTEXPR
constexpr
#endif
decltype(auto) invocar(F&& f, Args&&... args) {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

constexpr int cuadrado(int n) { return n * n; }

static_assert(invocar(cuadrado, 4) == 16);
