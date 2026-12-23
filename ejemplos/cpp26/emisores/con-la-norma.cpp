#include <cstdio>
#include <execution>

int main() {
    namespace ex = std::execution;
    auto empieza = ex::schedule(ex::get_parallel_scheduler());
    auto trece = ex::then(empieza, [] { return 13; });
    auto suma = ex::then(trece, [](int x) { return x + 42; });
    auto [total] = std::this_thread::sync_wait(suma).value();
    std::printf("%d\n", total);
}
