#include "espia.hpp"

int main() {
    std::puts("operator new");
    void* sitio = operator new(sizeof(Particula));
    std::puts("new (sitio)");
    Particula* p = new (sitio) Particula(1, 2);
    std::printf("x vale %d\n", p->x());
    std::puts("p->~Particula()");
    p->~Particula();
    std::puts("operator delete");
    operator delete(sitio);
}
