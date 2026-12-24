#include "cerrojos.cu"

int main() {
    std::printf("distancia del cerrojo al total\n");
    prueba<SinVallas>("  4096 bytes", 1024);
    prueba<SinVallas>("   128 bytes", 32);
    prueba<SinVallas>("   124 bytes", 31);
    prueba<SinVallas>("     4 bytes", 1);
}
