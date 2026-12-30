#include <concepts>
#include <functional>
#include <utility>

template <typename F, typename... Args>
    requires std::invocable<F, Args...>
constexpr decltype(auto) invocar(F&& f, Args&&... args)
    noexcept(std::is_nothrow_invocable_v<F, Args...>) {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

int sumar(int a, int b);

int directa(int a, int b) { return sumar(a, b); }
int envuelta(int a, int b) { return invocar(sumar, a, b); }
