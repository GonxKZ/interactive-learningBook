#include <functional>
#include <print>
#include <type_traits>
#include <utility>

template <typename F, typename... Args>
decltype(auto) callado(F&& f, Args&&... args) {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

template <typename F, typename... Args>
decltype(auto) sincero(F&& f, Args&&... args)
    noexcept(std::is_nothrow_invocable_v<F, Args...>) {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

int seguro(int n) noexcept { return n; }
int quizas(int n) { return n; }

int main() {
    std::println("{} {}", noexcept(seguro(1)), noexcept(quizas(1)));
    std::println("{} {}", noexcept(callado(seguro, 1)),
                 noexcept(callado(quizas, 1)));
    std::println("{} {}", noexcept(sincero(seguro, 1)),
                 noexcept(sincero(quizas, 1)));
}
