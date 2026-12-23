#include <functional>
#include <print>
#include <utility>
#include <vector>

template <typename F, typename... Args>
    requires std::invocable<F, Args...>
constexpr decltype(auto) invocar(F&& f, Args&&... args) {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

int mitad(int n) { return n / 2; }
double mitad(double n) { return n / 2; }
int cuantos(std::vector<int> const& v) { return int(v.size()); }

int main() {
    auto partir = [](auto n) { return mitad(n); };
    std::println("{} {}", invocar(partir, 7), invocar(partir, 7.0));
    std::println("{}", invocar(cuantos, std::vector{7, 8, 9}));
}
