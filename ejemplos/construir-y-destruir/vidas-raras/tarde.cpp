#include "espia.hpp"

int main() {
    Particula* p = new Particula(1, 2);
    delete p;
    Particula* q = new Particula(7, 8);
    std::puts(p == q ? "q es la misma dirección que p" : "q es otra dirección");
    std::printf("p->x() da %d\n", p->x());
    delete q;
}
