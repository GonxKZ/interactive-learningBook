#include <print>
#include <type_traits>

constexpr const char* donde() {
    if constexpr (std::is_constant_evaluated()) {
        return "compilador";
    } else {
        return "programa";
    }
}

int main() {
    const char* local = donde();
    std::println("{}", local);
}
