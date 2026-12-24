#include "contador.hpp"
#include <print>

// region: pasarse
int main() {
    auto m = pares(2);
    m.resume();  // 0
    m.resume();  // 2
    m.resume();  // no quedan más
    std::println("done: {}", m.done());
    std::fflush(stdout);
    m.resume();
}
// endregion
