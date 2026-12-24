#include <stdio.h>
#include <time.h>

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

// Doce sumas por vuelta, en ensamblador para que el compilador no las toque.
#define S(n) "vaddss %%xmm15, %%xmm" #n ", %%xmm" #n "\n"
#define PRUEBA(nombre, sumas)                                                                     \
    static double nombre(long vueltas) {                                                          \
        double antes = ahora();                                                                   \
        __asm__ volatile("vzeroall\n1:\n" sumas "dec %0\njnz 1b" : "+r"(vueltas) : :              \
                         "rax", "xmm0", "xmm1", "xmm2", "xmm3", "xmm4", "xmm5", "xmm6", "xmm7",   \
                         "xmm8", "xmm9", "xmm10", "xmm11", "xmm12", "xmm13", "xmm14", "xmm15",    \
                         "cc");                                                                   \
        return ahora() - antes;                                                                   \
    }
PRUEBA(una, S(0) S(0) S(0) S(0) S(0) S(0) S(0) S(0) S(0) S(0) S(0) S(0))
PRUEBA(dos, S(0) S(1) S(0) S(1) S(0) S(1) S(0) S(1) S(0) S(1) S(0) S(1))
PRUEBA(tres, S(0) S(1) S(2) S(0) S(1) S(2) S(0) S(1) S(2) S(0) S(1) S(2))
PRUEBA(seis, S(0) S(1) S(2) S(3) S(4) S(5) S(0) S(1) S(2) S(3) S(4) S(5))
PRUEBA(doce, S(0) S(1) S(2) S(3) S(4) S(5) S(6) S(7) S(8) S(9) S(10) S(11))

// Una cadena de sumas de enteros tarda un ciclo en cada una. Sirve de reloj.
PRUEBA(ciclos, "add $1, %%eax\nadd $1, %%eax\nadd $1, %%eax\nadd $1, %%eax\nadd $1, %%eax\nadd $1, %%eax\n"
               "add $1, %%eax\nadd $1, %%eax\nadd $1, %%eax\nadd $1, %%eax\nadd $1, %%eax\nadd $1, %%eax\n")

// La vez más rápida de muchas cortas, que es la que nadie ha interrumpido.
// Se turna con la de enteros, para que el procesador vaya igual en las dos.
static double ciclos_por_suma(double (*prueba)(long)) {
    double suya = 1e30, reloj = 1e30;
    for (int vez = 0; vez < 1000; vez++) {
        double tarda = prueba(1 << 14), enteros = ciclos(1 << 14);
        if (tarda < suya) suya = tarda;
        if (enteros < reloj) reloj = enteros;
    }
    return suya / reloj;
}

int main(void) {
    struct { int cadenas; double (*prueba)(long); } todas[] = {{1, una}, {2, dos}, {3, tres}, {6, seis}, {12, doce}};
    for (int i = 0; i < 5; i++)
        printf("%2d cadenas: %.2f ciclos por suma\n", todas[i].cadenas, ciclos_por_suma(todas[i].prueba));
}
