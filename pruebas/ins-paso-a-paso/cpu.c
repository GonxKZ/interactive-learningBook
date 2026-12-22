/* Ejecuta instrucciones sueltas en el procesador de verdad y cuenta cómo lo dejan.
   Lee líneas «bytes rflags r0 … r15» y escribe «rflags r0 … r15 dónde=byte …», o la señal que ha dado. */
#include <setjmp.h>
#include <signal.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>

enum { CODIGO = 0x68000000, ESTADO = 0x68001000, DATOS = 0x10000000, TODO = 4096 };

/* En ESTADO: 0 a 127 los registros, 128 las banderas, 136 la pila de este programa, 144 la salida. */
__asm__(".globl correr\ncorrer:\n"
        "pushq %rbx\npushq %rbp\npushq %r12\npushq %r13\npushq %r14\npushq %r15\n"
        "movq %rsp, 0x68001088\npushq 0x68001080\npopfq\n"
        "movq 0x68001000, %rax\nmovq 0x68001008, %rcx\nmovq 0x68001010, %rdx\nmovq 0x68001018, %rbx\n"
        "movq 0x68001028, %rbp\nmovq 0x68001030, %rsi\nmovq 0x68001038, %rdi\nmovq 0x68001040, %r8\n"
        "movq 0x68001048, %r9\nmovq 0x68001050, %r10\nmovq 0x68001058, %r11\nmovq 0x68001060, %r12\n"
        "movq 0x68001068, %r13\nmovq 0x68001070, %r14\nmovq 0x68001078, %r15\nmovq 0x68001020, %rsp\n"
        "jmp *0x68001098\n"
        ".globl acabar\nacabar:\n"
        "movq %rax, 0x68001000\nmovq %rcx, 0x68001008\nmovq %rdx, 0x68001010\nmovq %rbx, 0x68001018\n"
        "movq %rsp, 0x68001020\nmovq %rbp, 0x68001028\nmovq %rsi, 0x68001030\nmovq %rdi, 0x68001038\n"
        "movq %r8, 0x68001040\nmovq %r9, 0x68001048\nmovq %r10, 0x68001050\nmovq %r11, 0x68001058\n"
        "movq %r12, 0x68001060\nmovq %r13, 0x68001068\nmovq %r14, 0x68001070\nmovq %r15, 0x68001078\n"
        "movq 0x68001088, %rsp\npushfq\npopq 0x68001080\n"
        "popq %r15\npopq %r14\npopq %r13\npopq %r12\npopq %rbp\npopq %rbx\nret\n");
void correr(void);
void acabar(void);

static sigjmp_buf vuelta;
static void avisa(int cual) { siglongjmp(vuelta, cual); }

static void *pide(uintptr_t donde, int permisos) {
    void *zona = mmap((void *)donde, TODO, permisos, MAP_PRIVATE | MAP_ANONYMOUS | MAP_FIXED, -1, 0);
    if (zona == MAP_FAILED) { perror("mmap"); exit(1); }
    return zona;
}

int main(void) {
    static char pila[1 << 16];
    sigaltstack(&(stack_t){.ss_sp = pila, .ss_size = sizeof pila}, NULL);
    struct sigaction accion = {.sa_handler = avisa, .sa_flags = SA_ONSTACK | SA_NODEFER};
    int senales[] = {SIGSEGV, SIGFPE, SIGILL, SIGBUS, SIGTRAP};
    for (size_t i = 0; i < sizeof senales / sizeof *senales; i++) sigaction(senales[i], &accion, NULL);

    unsigned char *codigo = pide(CODIGO, PROT_READ | PROT_WRITE | PROT_EXEC);
    unsigned char *datos = pide(DATOS, PROT_READ | PROT_WRITE);
    uint64_t *estado = pide(ESTADO, PROT_READ | PROT_WRITE);

    char bytes[64];
    while (scanf("%63s", bytes) == 1) {
        size_t largo = strlen(bytes) / 2;
        for (size_t i = 0; i < largo; i++) sscanf(bytes + 2 * i, "%2hhx", &codigo[i]);
        /* Detrás, un salto a la dirección que hay en ESTADO + 144. */
        memcpy(codigo + largo, "\xff\x24\x25\x90\x10\x00\x68", 7);
        if (scanf("%lx", &estado[16]) != 1) return 1;
        for (int i = 0; i < 16; i++) if (scanf("%lx", &estado[i]) != 1) return 1;
        for (int i = 0; i < TODO; i++) datos[i] = (unsigned char)(i * 37 + (i >> 3) + 11);
        estado[18] = (uint64_t)acabar;
        estado[19] = CODIGO;
        int senal = sigsetjmp(vuelta, 1);
        if (senal != 0) { printf("SIG%s\n", sigabbrev_np(senal)); continue; }
        correr();
        printf("%lx", estado[16]);
        for (int i = 0; i < 16; i++) printf(" %lx", estado[i]);
        for (int i = 0; i < TODO; i++) {
            unsigned char antes = (unsigned char)(i * 37 + (i >> 3) + 11);
            if (datos[i] != antes) printf(" %x=%02x", i, datos[i]);
        }
        putchar('\n');
    }
}
