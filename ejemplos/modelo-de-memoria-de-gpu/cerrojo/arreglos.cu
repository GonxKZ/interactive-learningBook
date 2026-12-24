#include "cerrojos.cu"

int main() {
    prueba<SinVallas>("sin vallas", 1024);
    prueba<VallasDeBloque>("vallas de bloque", 1024);
    prueba<VallasDeGpu>("vallas de GPU", 1024);
    prueba<CogerYSoltar>("acquire y release", 1024);
    prueba<TotalVolatile>("el total, volatile", 1024);
}
