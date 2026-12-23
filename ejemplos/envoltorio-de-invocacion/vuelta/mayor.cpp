#include <print>
#include <utility>

int& mayor(int& a, int& b) { return a < b ? b : a; }

template <typename F, typename... Args>
auto con_auto(F&& f, Args&&... args) {
    return std::forward<F>(f)(std::forward<Args>(args)...);
}

template <typename F, typename... Args>
decltype(auto) exacto(F&& f, Args&&... args) {
    return std::forward<F>(f)(std::forward<Args>(args)...);
}

int main() {
    int a = 3, b = 9;
    auto&& uno = con_auto(mayor, a, b);
    uno = 0;
    std::println("{} {}", a, b);

    auto&& otro = exacto(mayor, a, b);
    otro = 0;
    std::println("{} {}", a, b);
}
