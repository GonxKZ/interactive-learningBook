#include <stdio.h>
#include <x86intrin.h> // de aquí salen __rdtsc y _mm_lfence

struct __attribute__((packed)) tabla { // diez bytes, sin relleno
    unsigned short limite;
    unsigned long base;
};
void guardar_tabla(struct tabla *donde); // las dos están en guardar.s
void guardar_nivel(struct tabla *donde);

static unsigned long long ciclos(void (*guardar)(struct tabla *), struct tabla *donde) {
    unsigned long long menor = ~0ull;
    for (int i = 0; i < 100000; i++) {
        _mm_lfence(); // que acabe lo de antes de empezar a contar
        unsigned long long antes = __rdtsc();
        guardar(donde);
        _mm_lfence();
        unsigned long long tardo = __rdtsc() - antes;
        if (tardo < menor) menor = tardo;
    }
    return menor;
}

int main(void) {
    struct tabla t = {0, 0}, nada;
    guardar_tabla(&t);
    printf("la tabla está en 0x%lx\n", t.base);
    printf("guardar el nivel cuesta %llu\n", ciclos(guardar_nivel, &nada));
    printf("guardar la tabla cuesta %llu\n", ciclos(guardar_tabla, &t));
}
