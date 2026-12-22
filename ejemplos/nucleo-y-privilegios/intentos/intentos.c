#include <errno.h>
#include <fcntl.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/io.h>
#include <sys/prctl.h>
#include <sys/wait.h>
#include <unistd.h>

void cli(void), sti(void), mandar(void), preguntar(void), contador(void);
unsigned long apagar_con_popfq(void), acarreo_con_popfq(void), subir_iopl(void);
unsigned long tabla(void), segmentos(void), local(void), tarea(void), estado(void);
void seguir_con_cs(unsigned long cs);

static const char *intento;

// Quien recibe la señal cuenta cuál es y termina.
static void contar(int senal, siginfo_t *datos, void *) {
    printf("%-28s señal %d, código %d, dirección %p\n", intento, senal, datos->si_code, datos->si_addr);
    fflush(stdout);
    _exit(0);
}

static void sigue(void) {
    printf("%-28s sigue\n", intento);
}

static void sigue_con(const char *que, unsigned long valor) {
    printf("%-28s sigue, y %s %#lx\n", intento, que, valor);
}

static void devuelve(long resultado) {
    if (resultado >= 0) printf("%-28s sigue, y le han dicho que sí\n", intento);
    else printf("%-28s sigue, devuelve %ld con errno %d\n", intento, resultado, errno);
}

static void probar(int cual) {
    switch (cual) {
    case 0: intento = "cli"; cli(); sigue(); break;
    case 1: intento = "sti"; sti(); sigue(); break;
    case 2: intento = "popfq, bit 9 a cero"; sigue_con("el bit 9 vale", apagar_con_popfq() >> 9 & 1); break;
    case 3: intento = "popfq, bit 0 a uno"; sigue_con("el bit 0 vale", acarreo_con_popfq() & 1); break;
    case 4: intento = "lretq con cs = 0x30"; seguir_con_cs(0x30); sigue_con("cs vale", 0x30); break;
    case 5: intento = "lretq con cs = 0x33"; seguir_con_cs(0x33); sigue_con("cs vale", 0x33); break;
    case 6: intento = "out al puerto 0x1f7"; mandar(); sigue(); break;
    case 7: intento = "in del puerto 0x1f7"; preguntar(); sigue(); break;
    case 8: intento = "ioperm del puerto 0x1f7"; devuelve(ioperm(0x1f7, 1, 1)); break;
    case 9: intento = "rdtsc"; contador(); sigue(); break;
    case 10: intento = "rdtsc tras pedir el bit"; prctl(PR_SET_TSC, PR_TSC_SIGSEGV); contador(); sigue(); break;
    case 11: intento = "sidt"; sigue_con("la tabla está en", tabla()); break;
    case 12: intento = "abrir /etc/shadow"; devuelve(open("/etc/shadow", O_RDONLY)); break;
    case 13: intento = "abrir /etc/passwd"; devuelve(open("/etc/passwd", O_RDONLY)); break;
    case 14: intento = "popfq, bits 12 y 13 a uno"; sigue_con("los bits valen", subir_iopl() >> 12 & 3); break;
    case 15: intento = "sgdt"; sigue_con("la tabla está en", segmentos()); break;
    case 16: intento = "sldt"; sigue_con("recibe", local()); break;
    case 17: intento = "str"; sigue_con("recibe", tarea()); break;
    case 18: intento = "smsw"; sigue_con("recibe", estado()); break;
    case 19: intento = "abrir /etc/no-existe"; devuelve(open("/etc/no-existe", O_RDONLY)); break;
    }
}

int main(void) {
    struct sigaction plan = {.sa_sigaction = contar, .sa_flags = SA_SIGINFO};
    sigaction(SIGSEGV, &plan, nullptr);
    for (int cual = 0; cual < 20; cual++) {
        if (fork() == 0) { // cada intento, en un proceso suyo
            probar(cual);
            exit(0);
        }
        wait(nullptr);
    }
}
