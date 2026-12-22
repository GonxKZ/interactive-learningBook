#include <malloc.h>
#include <stddef.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>

// region: lista
constexpr int PASOS = 6000;
constexpr int NOMBRES = 512;

struct paso {
    short cual;
    short bytes;
};

static struct paso lista[PASOS];
static int pasos;

static unsigned semilla = 7;
static unsigned azar(unsigned tope) {
    semilla = semilla * 1103515245u + 12345u;
    return (semilla >> 16) % tope;
}

static void preparar_lista(void) {
    static const short tamanos[] = {24, 24, 24, 40, 40, 64, 100, 200, 500};
    bool vivo[NOMBRES] = {};
    while (pasos < PASOS - NOMBRES) {
        int cual = azar(10) == 0 ? (int)azar(NOMBRES) : (int)azar(64);
        lista[pasos++] = (struct paso){(short)cual, vivo[cual] ? 0 : tamanos[azar(9)]};
        vivo[cual] = !vivo[cual];
    }
    for (int i = 0; i < NOMBRES; i++) if (vivo[i]) lista[pasos++] = (struct paso){(short)i, 0};
}
// endregion

constexpr size_t TERRENO = 1 << 20;
constexpr size_t PAGINA = 4096;
static unsigned char *terreno;

static size_t redondear(size_t n, size_t a) { return (n + a - 1) & ~(a - 1); }

// region: operaciones
struct asignador {
    const char *nombre;
    void (*empezar)(void);
    void *(*pedir)(size_t n);
    void (*liberar)(void *p);
    size_t (*entregado)(const void *p, size_t n);
};
// endregion

// region: con-marco
// Bytes de las páginas que ya tienen marco. Contesta el núcleo, y así la cuenta es la misma para los cinco.
static size_t con_marco(unsigned char *desde, unsigned char *hasta) {
    static unsigned char esta[2 * TERRENO / PAGINA];
    size_t paginas = (size_t)(hasta - desde) / PAGINA, cuantas = 0;
    if (paginas > sizeof esta || mincore(desde, paginas * PAGINA, esta) != 0) exit(1);
    for (size_t i = 0; i < paginas; i++) cuantas += esta[i] & 1;
    return cuantas * PAGINA;
}
// endregion

// — Arena ———
static size_t avance;
static void empezar_avance(void) { avance = 0; }
static void *arena_pedir(size_t n) {
    if (n > TERRENO - avance) return nullptr;
    n = redondear(n, 16);
    void *p = terreno + avance;
    avance += n;
    return p;
}
static void arena_liberar(void *) {}
static size_t de_dieciseis(const void *, size_t n) { return redondear(n, 16); }

// — Pool de casillas de 512 bytes ———
struct hueco {
    struct hueco *siguiente;
};
static struct hueco *pool_libre;
static void pool_empezar(void) { avance = 0, pool_libre = nullptr; }
static void *pool_pedir(size_t) {
    if (pool_libre == nullptr) return arena_pedir(512);
    struct hueco *h = pool_libre;
    pool_libre = h->siguiente;
    return h;
}
static void pool_liberar(void *p) {
    struct hueco *h = p;
    h->siguiente = pool_libre;
    pool_libre = h;
}
static size_t de_casilla(const void *, size_t) { return 512; }

// — Slabs de una página, una caché por tamaño ———
struct slab {
    struct slab *siguiente, *anterior;
    struct hueco *libre;
    int en_uso, clase;
};
static const size_t CLASE[] = {32, 48, 64, 112, 208, 512};
constexpr int CLASES = 6;
static struct slab *con_huecos[CLASES];
static struct hueco *paginas_libres;

static struct slab *slab_de(const void *p) {
    return (struct slab *)(((uintptr_t)p & ~(PAGINA - 1)) + PAGINA - sizeof(struct slab));
}
static void meter(struct slab *s) {
    s->anterior = nullptr;
    s->siguiente = con_huecos[s->clase];
    if (s->siguiente != nullptr) s->siguiente->anterior = s;
    con_huecos[s->clase] = s;
}
static void sacar(struct slab *s) {
    if (s->anterior != nullptr) s->anterior->siguiente = s->siguiente;
    else con_huecos[s->clase] = s->siguiente;
    if (s->siguiente != nullptr) s->siguiente->anterior = s->anterior;
}
static void slab_empezar(void) {
    memset(con_huecos, 0, sizeof con_huecos);
    paginas_libres = nullptr, avance = 0;
}
static int clase_de(size_t n) {
    int c = 0;
    while (CLASE[c] < n) c++;
    return c;
}
static void *slab_pedir(size_t n) {
    int c = clase_de(n);
    if (con_huecos[c] == nullptr) {
        unsigned char *pagina = (unsigned char *)paginas_libres;
        if (pagina != nullptr) paginas_libres = paginas_libres->siguiente;
        else if ((pagina = arena_pedir(PAGINA)) == nullptr) return nullptr;
        struct slab *s = slab_de(pagina);
        *s = (struct slab){.clase = c};
        for (size_t i = (PAGINA - sizeof *s) / CLASE[c]; i-- > 0;) {
            struct hueco *h = (struct hueco *)(pagina + i * CLASE[c]);
            h->siguiente = s->libre;
            s->libre = h;
        }
        meter(s);
    }
    struct slab *s = con_huecos[c];
    struct hueco *h = s->libre;
    s->libre = h->siguiente;
    s->en_uso++;
    if (s->libre == nullptr) sacar(s);
    return h;
}
static void slab_liberar(void *p) {
    struct slab *s = slab_de(p);
    if (s->libre == nullptr) meter(s);
    struct hueco *h = p;
    h->siguiente = s->libre;
    s->libre = h;
    if (--s->en_uso > 0) return;
    sacar(s);
    struct hueco *pagina = (struct hueco *)((uintptr_t)s & ~(PAGINA - 1));
    pagina->siguiente = paginas_libres;
    paginas_libres = pagina;
}
static size_t de_clase(const void *, size_t n) { return CLASE[clase_de(n)]; }

// — Buddy, de 16 bytes a 64 KiB ———
constexpr int MENOR = 4;
constexpr int MAYOR = 16;
struct par {
    struct par *siguiente, *anterior;
};
static struct par cabeza[MAYOR + 1];
static signed char orden_libre[TERRENO >> MENOR], orden_dado[TERRENO >> MENOR];

static void buddy_meter(size_t d, int orden) {
    struct par *b = (struct par *)(terreno + d), *c = &cabeza[orden];
    *b = (struct par){c->siguiente, c};
    c->siguiente->anterior = b;
    c->siguiente = b;
    orden_libre[d >> MENOR] = (signed char)orden;
}
static size_t buddy_sacar(struct par *b) {
    b->anterior->siguiente = b->siguiente;
    b->siguiente->anterior = b->anterior;
    size_t d = (size_t)((unsigned char *)b - terreno);
    orden_libre[d >> MENOR] = -1;
    return d;
}
static void buddy_empezar(void) {
    for (int o = 0; o <= MAYOR; o++) cabeza[o] = (struct par){&cabeza[o], &cabeza[o]};
    memset(orden_libre, -1, sizeof orden_libre);
    avance = 0;
}
static int orden_de(size_t n) {
    int o = MENOR;
    while ((size_t)1 << o < n) o++;
    return o;
}
static void *buddy_pedir(size_t n) {
    int orden = orden_de(n), o = orden;
    while (o <= MAYOR && cabeza[o].siguiente == &cabeza[o]) o++;
    if (o > MAYOR) {
        unsigned char *nuevo = arena_pedir(1 << MAYOR);
        if (nuevo == nullptr) return nullptr;
        buddy_meter((size_t)(nuevo - terreno), o = MAYOR);
    }
    size_t d = buddy_sacar(cabeza[o].siguiente);
    while (o > orden) o--, buddy_meter(d + ((size_t)1 << o), o);
    orden_dado[d >> MENOR] = (signed char)orden;
    return terreno + d;
}
static void buddy_liberar(void *p) {
    size_t d = (size_t)((unsigned char *)p - terreno);
    int o = orden_dado[d >> MENOR];
    for (; o < MAYOR; o++) {
        size_t pareja = d ^ (size_t)1 << o;
        if (orden_libre[pareja >> MENOR] != o) break;
        buddy_sacar((struct par *)(terreno + pareja));
        d &= ~((size_t)1 << o);
    }
    buddy_meter(d, o);
}
static size_t de_potencia(const void *, size_t n) { return (size_t)1 << orden_de(n); }

// — El malloc de glibc ———
static unsigned char *monton;   // donde empieza lo que glibc pide con brk
static void glibc_empezar(void) {}
static size_t de_glibc(const void *p, size_t) { return malloc_usable_size((void *)p) + 8; }

static const struct asignador CINCO[] = {
    {"arena", empezar_avance, arena_pedir, arena_liberar, de_dieciseis},
    {"pool de 512", pool_empezar, pool_pedir, pool_liberar, de_casilla},
    {"slab por tamaño", slab_empezar, slab_pedir, slab_liberar, de_clase},
    {"buddy", buddy_empezar, buddy_pedir, buddy_liberar, de_potencia},
    {"malloc de glibc", glibc_empezar, malloc, free, de_glibc},
};

struct foto {
    size_t vivo, dentro, fuera, ocupa;
};

static struct foto recorrer(const struct asignador *a) {
    static void *p[NOMBRES];
    static size_t bytes[NOMBRES], dado[NOMBRES];
    struct foto f = {}, mayor = {};
    size_t entregado = 0;
    bool es_malloc = a->pedir == malloc;
    madvise(terreno, TERRENO, MADV_DONTNEED);   // cada uno empieza sin ninguna página
    a->empezar();
    for (int i = 0; i < pasos; i++) {
        int c = lista[i].cual;
        if (lista[i].bytes == 0) {
            f.vivo -= bytes[c], entregado -= dado[c];
            a->liberar(p[c]);
        } else {
            bytes[c] = (size_t)lista[i].bytes;
            p[c] = a->pedir(bytes[c]);
            if (p[c] == nullptr) exit(1);
            memset(p[c], c, bytes[c]);
            dado[c] = a->entregado(p[c], bytes[c]);
            f.vivo += bytes[c], entregado += dado[c];
        }
        if (f.vivo > mayor.vivo) {
            size_t ocupa = es_malloc ? con_marco(monton, sbrk(0)) : con_marco(terreno, terreno + TERRENO);
            mayor = (struct foto){f.vivo, entregado - f.vivo, ocupa - entregado, ocupa};
        }
    }
    return mayor;
}

static double cronometrar(const struct asignador *a) {
    static void *p[NOMBRES];
    double mejor = 1e18;
    for (int vez = 0; vez < 400; vez++) {
        a->empezar();
        struct timespec x, y;
        clock_gettime(CLOCK_THREAD_CPUTIME_ID, &x);
        for (int i = 0; i < pasos; i++) {
            int c = lista[i].cual;
            if (lista[i].bytes == 0) a->liberar(p[c]);
            else *(char *)(p[c] = a->pedir((size_t)lista[i].bytes)) = 1;
        }
        clock_gettime(CLOCK_THREAD_CPUTIME_ID, &y);
        double ns = (y.tv_sec - x.tv_sec) * 1e9 + (y.tv_nsec - x.tv_nsec);
        if (ns < mejor) mejor = ns;
    }
    return mejor / pasos;
}

int main(void) {
    static char para_printf[4096];
    setvbuf(stdout, para_printf, _IOFBF, sizeof para_printf);   // que printf no use el montón de glibc
    monton = sbrk(0);
    terreno = mmap(nullptr, TERRENO, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
    if (terreno == MAP_FAILED) return 1;
    preparar_lista();
    printf("%d pasos\n%-16s %8s %8s %8s %8s %10s\n", pasos, "", "vivo", "dentro", "fuera", "ocupa",
           "ns/paso");
    for (int i = 0; i < 5; i++) {
        struct foto f = recorrer(&CINCO[i]);
        printf("%-16s %8zu %8zu %8zu %8zu %10.1f\n", CINCO[i].nombre, f.vivo, f.dentro, f.fuera, f.ocupa,
               cronometrar(&CINCO[i]));
    }
}
