#define _GNU_SOURCE
#include <pthread.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <sys/rseq.h>
#include <sys/sysinfo.h>

constexpr int HILOS = 64;
constexpr int VUELTAS = 1'000'000;
constexpr int MAXIMO = 512;

struct contador { alignas(64) long n; };
static struct contador contador[MAXIMO];
static long reinicios;
static bool con_secuencia;

static struct rseq *mi_rseq(void) {
    return (struct rseq *)((char *)__builtin_thread_pointer() + __rseq_offset);
}

// El núcleo mantiene al día este número. Leerlo no cuesta una llamada al sistema.
static uint32_t esta_cpu(void) { return *(volatile uint32_t *)&mi_rseq()->cpu_id; }

// region: secuencia
// Suma uno en el contador de esta CPU, o devuelve false si hubo que dejarlo a medias.
static bool sumar_en(uint32_t cpu, struct contador *todos) {
    long *donde = &todos[cpu].n;
    struct rseq *r = mi_rseq();
    asm goto(
        ".pushsection __rseq_cs, \"aw\"\n"
        ".balign 32\n"
        "3: .long 0, 0\n"
        "   .quad 1f, 2f - 1f, 4f\n"        // dónde empieza, cuánto dura, adónde ir si se corta
        ".popsection\n"
        "   leaq 3b(%%rip), %%rax\n"
        "   movq %%rax, %[plan]\n"
        "1: cmpl %[cpu], %[ahora]\n"        // ¿seguimos en la misma CPU?
        "   jne %l[otra_vez]\n"
        "   movq %[n], %%rax\n"
        "   incq %%rax\n"
        "   movq %%rax, %[n]\n"             // la única escritura, y la última instrucción
        "2:\n"
        ".pushsection __rseq_corte, \"ax\"\n"
        "   .long 0x53053053\n"             // la firma que el núcleo exige antes de saltar aquí
        "4: jmp %l[otra_vez]\n"
        ".popsection\n"
        : [plan] "=m"(r->rseq_cs), [n] "+m"(*donde)
        : [cpu] "r"(cpu), [ahora] "m"(r->cpu_id)
        : "rax", "cc", "memory"
        : otra_vez);
    return true;
otra_vez:
    return false;
}
// endregion

static void *sumar(void *) {
    long cortes = 0;
    for (int i = 0; i < VUELTAS; i++) {
        if (con_secuencia) {
            while (!sumar_en(esta_cpu(), contador)) cortes++;
        } else {
            // region: a-pelo
            volatile long *n = &contador[esta_cpu()].n;
            *n = *n + 1;
            // endregion
        }
    }
    __atomic_fetch_add(&reinicios, cortes, __ATOMIC_RELAXED);
    return nullptr;
}

int main(void) {
    printf("%d hilos en %d procesadores, %d sumas\n", HILOS, get_nprocs(), HILOS * VUELTAS);
    for (int caso = 0; caso < 2; caso++) {
        con_secuencia = caso == 1;
        pthread_t hilo[HILOS];
        for (int i = 0; i < HILOS; i++) pthread_create(&hilo[i], nullptr, sumar, nullptr);
        for (int i = 0; i < HILOS; i++) pthread_join(hilo[i], nullptr);
        long total = 0;
        for (int i = 0; i < MAXIMO; i++) {
            total += contador[i].n;
            contador[i].n = 0;
        }
        printf("%-26s faltan %ld sumas, se empezó de nuevo %ld veces\n",
               con_secuencia ? "con secuencia reiniciable" : "a pelo", (long)HILOS * VUELTAS - total, reinicios);
    }
}
