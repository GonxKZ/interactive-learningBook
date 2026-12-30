#include <functional>
#include <utility>
#include <vector>

template <typename F, typename... Args>
    requires std::invocable<F, Args...>
constexpr decltype(auto) invocar(F&& f, Args&&... args) {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

int cuantos(std::vector<int> const& v) { return int(v.size()); }

int main() { return cuantos({7, 8, 9}) + invocar(cuantos, {7, 8, 9}); }
