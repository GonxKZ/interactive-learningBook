#include <cstdlib>
#include <memory>

#include "reserva.hpp"

constexpr int ANILLO = 1000;  // cuántas hay encendidas a la vez
[[gnu::noipa]] void usa(void*) {}

int main(int, char** argv) {
    const int veces = std::atoi(argv[2]);
    static Chispa* vivas[ANILLO];
    if (argv[1][0] == 'n') {
        for (int i = 0; i < veces; ++i) {
            delete vivas[i % ANILLO];
            vivas[i % ANILLO] = new Chispa;
            usa(vivas[i % ANILLO]);
        }
    } else {
        static Reserva<ANILLO> r;
        for (int i = 0; i < veces; ++i) {
            if (i >= ANILLO) r.apaga(*vivas[i % ANILLO]);
            vivas[i % ANILLO] = r.enciende({}, 60);
            usa(vivas[i % ANILLO]);
        }
    }
}
