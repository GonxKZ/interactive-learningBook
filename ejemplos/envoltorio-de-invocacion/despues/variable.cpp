#include <functional>
#include <print>
#include <utility>

template <typename F, typename... Args>
decltype(auto) con_aviso(F&& f, Args&&... args) {
    std::println("principio");
    decltype(auto) r =
        std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
    std::println("fin");
    return r;
}

void escribir(int n) { std::println("un {}", n); }

int main() { con_aviso(escribir, 7); }
