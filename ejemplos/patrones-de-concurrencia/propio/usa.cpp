#include <cstdlib>
#include <print>
#include <thread>

#include "cuentas.hpp"

int main(int, char** argv) {
    const int veces = std::atoi(argv[2]);
    long total = 0;
    std::thread uno{[&] {
        long mia = 0;
        for (int i = 0; i < veces; ++i) switch (argv[1][0]) {
            case 'c': con_cerrojo(); break;
            case 'l': con_llave(); break;
            case 't': con_thread_local(); break;
            case 'p': como_parametro(mia); break;
            }
        total = mia + de_este + de_todos;
        if (void* p = pthread_getspecific(llave)) total += *static_cast<long*>(p);
    }};
    uno.join();
    std::println("{}", total);
}
