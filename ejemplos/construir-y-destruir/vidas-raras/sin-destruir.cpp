#include "espia.hpp"

int main() {
    Particula* p = new Particula(1, 2);
    std::puts("operator delete");
    operator delete(p);
}
