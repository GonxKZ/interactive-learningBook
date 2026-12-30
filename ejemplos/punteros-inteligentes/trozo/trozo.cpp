#include <cstdio>
#include <memory>

// region: tipos
struct Particula {
    double x, v;
    ~Particula() { std::puts("muere la partícula"); }
};
// endregion

int main() {
    // region: usar
    auto p = std::make_shared<Particula>(3.0, 1.0);
    std::shared_ptr<double> x(p, &p->x);
    p.reset();
    std::printf("x vale %g, y lo tiene %ld\n", *x, x.use_count());
    x.reset();
    // endregion
    std::printf("un shared_ptr<double> ocupa %zu bytes\n", sizeof x);
}
