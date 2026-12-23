#include <functional>
#include <mutex>
#include <print>
#include <type_traits>
#include <utility>

std::mutex candado;
int saldo = 100;

template <typename F, typename... Args>
decltype(auto) con_candado(F&& f, Args&&... args) {
    std::lock_guard cerrado(candado);
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

int main() {
    auto ver = []() -> int& { return saldo; };
    auto copiar = [] { return saldo; };
    std::println("{}", std::is_reference_v<decltype(con_candado(ver))>);
    std::println("{}", std::is_reference_v<decltype(con_candado(copiar))>);
}
