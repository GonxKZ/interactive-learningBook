#include <cstdio>
#include <functional>
#include <memory>

int main() {
    // region: tipos
    int borrados = 0;
    auto sin_nada = [](int* p) { delete p; };
    auto contando = [&borrados](int* p) {
        ++borrados;
        delete p;
    };

    std::unique_ptr<int, decltype(sin_nada)> a(new int, sin_nada);
    std::unique_ptr<int, decltype(contando)> b(new int, contando);
    std::unique_ptr<int, std::function<void(int*)>> c(new int, contando);
    std::shared_ptr<int> d(new int, contando);
    // endregion
    std::printf("a %zu\nb %zu\nc %zu\nd %zu\n", sizeof a, sizeof b, sizeof c, sizeof d);
}
