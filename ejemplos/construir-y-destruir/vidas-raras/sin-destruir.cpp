#include "espia.hpp"
#include <string>

struct Carta {
    std::string texto;
};

int main() {
    Carta* p = new Carta{"una carta de Ana"};
#ifdef CON_DELETE
    std::puts("delete");
    delete p;
#else
    std::puts("operator delete");
    operator delete(p);
#endif
}
