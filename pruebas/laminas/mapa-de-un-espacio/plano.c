#define _GNU_SOURCE
#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/auxv.h>
#include <unistd.h>

const char frase[] = "solo lectura";
int con_valor = 7;
char sin_valor[20000];
static __thread int propia = 3;

static void *otro_hilo(void *p) {
    int local = 0;
    pthread_attr_t a; void *base; size_t alto, guarda;
    pthread_getattr_np(pthread_self(), &a);
    pthread_attr_getstack(&a, &base, &alto); pthread_attr_getguardsize(&a, &guarda);
    printf("pila del hilo %p local, base %p, %zu bytes, guarda %zu\n", (void *)&local, base, alto, guarda);
    printf("propia (hilo) %p\n", (void *)&propia);
    return p;
}

int main(int argc, char **argv, char **envp) {
    setvbuf(stdout, NULL, _IONBF, 0);
    int local = 0;
    char *poco = malloc(32), *mucho = malloc(1 << 20);
    printf("main %p\nfrase %p\ncon_valor %p\nsin_valor %p\n", (void *)main, (void *)frase, (void *)&con_valor, (void *)sin_valor);
    printf("malloc(32) %p\nmalloc(1 MiB) %p\nbrk %p\n", (void *)poco, (void *)mucho, sbrk(0));
    printf("printf %p\nvdso %#lx\nld.so %#lx\n", (void *)printf, getauxval(AT_SYSINFO_EHDR), getauxval(AT_BASE));
    printf("local %p\nargv %p\nargv[0] %p\nenvp[0] %p\npropia %p\n", (void *)&local, (void *)argv, (void *)argv[0], (void *)envp[0], (void *)&propia);
    pthread_t h; pthread_create(&h, NULL, otro_hilo, NULL);
    pthread_join(h, NULL);
    FILE *f = fopen("/proc/self/maps", "r"); char l[512];
    while (fgets(l, sizeof l, f)) fputs(l, stdout);
    return argc - argc;
}
