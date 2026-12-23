#include <cstdio>
#include <cstdlib>

void* operator new(std::size_t bytes) {
    std::printf("  piden %zu bytes\n", bytes);
    return std::malloc(bytes);
}

void operator delete(void* p) noexcept {
    std::free(p);
}

void operator delete(void* p, std::size_t) noexcept {
    std::free(p);
}

struct Particula {
    int x;
    int v;
};

int main() {
    // region: tres
    std::puts("un int");
    int n = 3;
    std::puts("una Particula");
    Particula p{0, n};
    std::puts("new Particula");
    Particula* q = new Particula{p.x, p.v};
    // endregion
    delete q;
}
