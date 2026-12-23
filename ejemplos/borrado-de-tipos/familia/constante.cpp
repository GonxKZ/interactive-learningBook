#include <functional>
#include <print>

int main() {
    std::function<int()> const f = [n = 0]() mutable { return ++n; };
    f();
    f();
    std::println("{}", f());
#ifdef CONST
    std::move_only_function<int() const> g = [n = 0]() mutable { return ++n; };
#endif
}
