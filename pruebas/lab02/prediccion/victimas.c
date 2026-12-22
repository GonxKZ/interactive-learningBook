/*
 * Tres programas pequeños con muchos saltos condicionales, para grabar lo que hacen de verdad.
 * Se compilan sin biblioteca de C (-nostdlib -static): así el proceso empieza en _start, acaba en exit y no
 * ejecuta nada que no esté en este archivo.
 *
 *   -DPROGRAMA=1  ordena 24 000 números con quicksort y busca 20 000 por mitades
 *   -DPROGRAMA=2  criba de primos y longitudes de la sucesión de Collatz
 *   -DPROGRAMA=3  separa en palabras, números y signos un texto inventado y lo compara con patrones
 */
typedef unsigned int u32;

static u32 azar = 2463534242u;
__attribute__((unused)) static u32 siguiente(void) {
    azar ^= azar << 13;
    azar ^= azar >> 17;
    azar ^= azar << 5;
    return azar;
}

static volatile u32 sumidero;

#if PROGRAMA == 1
#define N 24000
static int datos[N];

static void ordenar(int *a, int desde, int hasta) {
    while (desde < hasta) {
        int pivote = a[(desde + hasta) / 2], i = desde, j = hasta;
        while (i <= j) {
            while (a[i] < pivote) i++;
            while (a[j] > pivote) j--;
            if (i <= j) {
                int t = a[i];
                a[i++] = a[j];
                a[j--] = t;
            }
        }
        if (j - desde < hasta - i) {
            ordenar(a, desde, j);
            desde = i;
        } else {
            ordenar(a, i, hasta);
            hasta = j;
        }
    }
}

static void principal(void) {
    for (int i = 0; i < N; i++) datos[i] = (int)(siguiente() >> 8);
    ordenar(datos, 0, N - 1);
    u32 hallados = 0;
    for (int vez = 0; vez < 20000; vez++) {
        int buscado = vez % 3 == 0 ? datos[siguiente() % N] : (int)(siguiente() >> 8), bajo = 0, alto = N - 1;
        while (bajo <= alto) {
            int medio = (bajo + alto) / 2;
            if (datos[medio] == buscado) {
                hallados++;
                break;
            }
            if (datos[medio] < buscado) bajo = medio + 1;
            else alto = medio - 1;
        }
    }
    sumidero = hallados;
}
#elif PROGRAMA == 2
#define N 200000
static unsigned char compuesto[N];

static void principal(void) {
    u32 primos = 0, mejor = 0;
    for (u32 i = 2; i < N; i++) {
        if (compuesto[i]) continue;
        primos++;
        for (u32 j = i * 2; j < N; j += i) compuesto[j] = 1;
    }
    for (u32 n = 1; n < 6000; n++) {
        u32 pasos = 0;
        for (unsigned long x = n; x != 1; pasos++) {
            if (x & 1) x = 3 * x + 1;
            else x /= 2;
        }
        if (pasos > mejor) mejor = pasos;
    }
    sumidero = primos + mejor;
}
#else
#define N 120000
static char texto[N + 1];
static const char *const patrones[] = {"en", "la", "que", "ens", "mov"};

static void principal(void) {
    static const char letras[] = "enlaquesmovd 0123 ,;enla  ";
    for (int i = 0; i < N; i++) texto[i] = letras[siguiente() % (sizeof letras - 1)];
    u32 palabras = 0, numeros = 0, signos = 0, iguales = 0;
    for (const char *p = texto; *p;) {
        if (*p == ' ') {
            p++;
        } else if (*p >= '0' && *p <= '9') {
            while (*p >= '0' && *p <= '9') p++;
            numeros++;
        } else if (*p >= 'a' && *p <= 'z') {
            const char *inicio = p;
            while (*p >= 'a' && *p <= 'z') p++;
            palabras++;
            for (u32 cual = 0; cual < 5; cual++) {
                const char *q = inicio, *r = patrones[cual];
                while (*r && *q == *r) q++, r++;
                if (!*r && q == p) iguales++;
            }
        } else {
            p++;
            signos++;
        }
    }
    sumidero = palabras + numeros * 3 + signos * 5 + iguales * 7;
}
#endif

__attribute__((noreturn)) void _start(void) {
    principal();
    __asm__ volatile("mov $60, %%eax\n\txor %%edi, %%edi\n\tsyscall" : : : "rax", "rdi");
    __builtin_unreachable();
}
