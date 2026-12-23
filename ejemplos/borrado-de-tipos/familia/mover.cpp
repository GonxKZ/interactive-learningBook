#include <functional>
#include <memory>
#include <print>
#include <version>

int main() {
    auto n = std::make_unique<int>(7);
    auto f = [n = std::move(n)] { return *n; };
#ifdef FUNCTION
    std::function<int()> mala = std::move(f);
#endif
    std::move_only_function<int() const> g = std::move(f);
    std::println("{} en {} bytes", g(), sizeof g);
#ifdef __cpp_lib_copyable_function
    std::println("copyable_function");
#endif
#ifdef __cpp_lib_function_ref
    std::println("function_ref");
#endif
}
