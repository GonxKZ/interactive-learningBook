#include <functional>
#include <print>
#include <stdexcept>
#include <utility>

template <typename F, typename... Args>
decltype(auto) invocar(F&& f, Args&&... args) noexcept {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}

int abrir() { throw std::runtime_error("no hay archivo"); }

int main() {
    try {
        invocar(abrir);
    } catch (std::runtime_error const& e) {
        std::println("{}", e.what());
    }
}
