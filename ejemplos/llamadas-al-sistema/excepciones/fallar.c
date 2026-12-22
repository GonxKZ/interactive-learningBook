#include <stdlib.h>

int main(int argc, char **argv) {
    int cero = argc - 2; // con un argumento, vale 0
    int *nada = nullptr;
    switch (atoi(argv[1])) {
    case 0: return 1 / cero;
    case 3: __asm__("int3"); break;
    case 6: __asm__("ud2"); break;
    case 13: __asm__("hlt"); break;
    case 14: return *nada;
    }
}
