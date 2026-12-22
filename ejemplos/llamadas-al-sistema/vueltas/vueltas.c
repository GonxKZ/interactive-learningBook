#define _GNU_SOURCE
#include <limits.h>
#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <sys/resource.h>
#include <sys/time.h>
#include <sys/wait.h>
#include <ucontext.h>
#include <unistd.h>

int dividir(int a, int b);
double dividir_coma(double a, double b);
void parar(void), inventar(void), dormir(void), escribir(char *donde);
char leer(const char *donde);
unsigned long pedir(void);
void vigilar(const void *donde);
void leer_con_rbp(void);
long esperar(int archivo, char *donde, long cuantos);
// Las etiquetas de las instrucciones, para comparar direcciones.
extern const char i_dividir[], i_parar[], i_inventar[], i_dormir[], i_leer[], i_escribir[], i_pedir[];
extern const char i_vigilar[], i_leer_con_rbp[], i_esperar[];

static const char *intento;
static const char *instruccion;

// Cuenta la señal y a cuántos bytes de la instrucción apunta la vuelta.
static void contar(int senal, siginfo_t *datos, void *contexto) {
    const ucontext_t *programa = contexto;
    const char *vuelta = (const char *)programa->uc_mcontext.gregs[REG_RIP];
    printf("%s: SIG%s, código %d, vuelta a +%td", intento, sigabbrev_np(senal), datos->si_code,
           vuelta - instruccion);
    // Solo es una dirección si el fallo es de página.
    if ((senal == SIGSEGV || senal == SIGBUS) && datos->si_code != SI_KERNEL)
        printf(", dirección %s", datos->si_addr == nullptr ? "0" : "que existe");
    puts("");
    fflush(stdout);
    _exit(0);
}

// Lee de una tubería en la que nadie escribe, con un reloj que salta mientras espera.
static void leer_sin_nadie(const char *nombre) {
    int tubo[2];
    if (pipe(tubo) != 0) return;
    intento = nombre;
    instruccion = i_esperar;
    struct itimerval plazo = {.it_value.tv_usec = 100000};
    setitimer(ITIMER_REAL, &plazo, nullptr);
    char letra;
    esperar(tubo[0], &letra, 1);
}

static long excepciones(void) {
    struct rusage cuenta;
    getrusage(RUSAGE_SELF, &cuenta);
    return cuenta.ru_minflt;
}

static void probar(int cual) {
    switch (cual) {
    case 0: intento = "1 / 0"; instruccion = i_dividir; dividir(1, 0); break;
    case 1: intento = "INT_MIN / -1"; instruccion = i_dividir; dividir(INT_MIN, -1); break;
    case 2: printf("1.0 / 0.0: sigue, y da %f\n", dividir_coma(1, 0)); break;
    case 3: intento = "int3"; instruccion = i_parar; parar(); break;
    case 4: intento = "ud2"; instruccion = i_inventar; inventar(); break;
    case 5: intento = "hlt"; instruccion = i_dormir; dormir(); break;
    case 6: intento = "leer la dirección 0"; instruccion = i_leer; leer(nullptr); break;
    case 7: intento = "escribir en el propio código"; instruccion = i_escribir; escribir((char *)i_leer); break;
    case 8: intento = "leer 0x8000000000000000"; instruccion = i_leer; leer((char *)(1ul << 63)); break;
    case 9: {
        char *trozo = mmap(nullptr, 2 * 4096, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
        // Un ensayo con la primera página, porque la del propio código también puede estar sin poner.
        escribir(trozo);
        excepciones();
        char *nueva = trozo + 4096;
        long antes = excepciones();
        escribir(nueva);
        long primera = excepciones();
        escribir(nueva);
        long segunda = excepciones();
        // Se escribe al final, porque `printf` también estrena páginas.
        printf("escribir en una página nueva: sigue, excepciones: %ld\n", primera - antes);
        printf("volver a escribir en ella: sigue, excepciones: %ld\n", segunda - primera);
        break;
    }
    case 10:
        printf("syscall: sigue, vuelta a +%lu\n", pedir() - (unsigned long)i_pedir);
        break;
    case 11: {
        static char trozo[64];
        intento = "monitor"; instruccion = i_vigilar; vigilar(trozo);
        break;
    }
    case 12: intento = "leer 0x8000000000000000 con rbp"; instruccion = i_leer_con_rbp; leer_con_rbp(); break;
    case 13: {
        // Un archivo vacío puesto en la memoria: la página existe y no tiene de dónde salir.
        char *vacio = mmap(nullptr, 4096, PROT_READ, MAP_SHARED, fileno(tmpfile()), 0);
        intento = "leer más allá del final de un archivo"; instruccion = i_leer; leer(vacio);
        break;
    }
    case 14: leer_sin_nadie("read interrumpido, sin SA_RESTART"); break;
    case 15: {
        struct sigaction plan = {.sa_sigaction = contar, .sa_flags = SA_SIGINFO | SA_RESTART};
        sigaction(SIGALRM, &plan, nullptr);
        leer_sin_nadie("read interrumpido, con SA_RESTART");
        break;
    }
    }
}

int main(void) {
    struct sigaction plan = {.sa_sigaction = contar, .sa_flags = SA_SIGINFO};
    int senales[] = {SIGFPE, SIGTRAP, SIGILL, SIGSEGV, SIGBUS, SIGALRM};
    for (int i = 0; i < 6; i++) sigaction(senales[i], &plan, nullptr);
    for (int cual = 0; cual < 16; cual++) {
        if (fork() == 0) { // cada intento, en un proceso suyo
            probar(cual);
            exit(0);
        }
        wait(nullptr);
    }
}
