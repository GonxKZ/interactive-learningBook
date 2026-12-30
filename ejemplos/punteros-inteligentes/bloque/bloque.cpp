#include <cstdio>
#include <memory>

int main() {
    // region: usar
    auto a = std::make_shared<int>(7);
    auto b = a;
    std::weak_ptr<int> w = a;
    a.reset();
    b.reset();
    std::printf("¿queda alguien? %s\n", w.expired() ? "no" : "sí");
    w.reset();
    // endregion
}
