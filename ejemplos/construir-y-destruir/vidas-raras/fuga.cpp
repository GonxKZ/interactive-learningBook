#include <malloc.h>
#include <print>

class Particula {
public:
    Particula(int x, int v) : x_{x}, v_{v} {}
    int x() const { return x_; }

private:
    int x_;
    int v_;
};

// region: millon
int main() {
    std::size_t antes = mallinfo2().uordblks;
    long suma = 0;
    for (int i = 0; i < 1'000'000; ++i) {
        Particula* p = new Particula(i, 0);
        suma += p->x();
    }
    std::size_t ocupados = mallinfo2().uordblks - antes;
    std::println("ocupadas {} partículas de {} bytes", 1'000'000, sizeof(Particula));
    std::println("{} bytes, {} por partícula", ocupados, ocupados / 1'000'000);
    std::println("suma {}", suma);
}
// endregion
