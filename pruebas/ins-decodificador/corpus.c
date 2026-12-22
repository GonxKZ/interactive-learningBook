/* Funciones cortas de enteros, para que el compilador enseñe sus instrucciones. No se ejecutan. */
typedef unsigned char u8;
typedef unsigned short u16;
typedef unsigned u32;
typedef unsigned long u64;
struct punto { char marca; short x; int y; long z; struct punto *otro; int lista[5]; };

long mcd(long a, long b) { while (b) { long r = a % b; a = b; b = r; } return a; }
u64 mcdu(u64 a, u64 b) { while (b) { u64 r = a % b; a = b; b = r; } return a; }
int div32(int a, int b) { return a / b + a % b; }
u32 divu32(u32 a, u32 b) { return a / b ^ a % b; }
int entre(int a) { return a / 7 + a % 10 + a / 8; }
long larga(const char *s) { long n = 0; while (s[n]) n++; return n; }
void copia(char *d, const char *s, long n) { for (long i = 0; i < n; i++) d[i] = s[i]; }
void copia16(u16 *d, const u16 *s, int n) { while (n--) *d++ = *s++; }
void llena(int *d, int v, long n) { for (long i = 0; i < n; i++) d[i] = v; }
long suma8(const signed char *v, long n) { long s = 0; for (long i = 0; i < n; i++) s += v[i]; return s; }
long suma16(const short *v, long n) { long s = 0; for (long i = 0; i < n; i++) s += v[i]; return s; }
long suma32(const int *v, long n) { long s = 0; for (long i = 0; i < n; i++) s += v[i]; return s; }
u64 sumau8(const u8 *v, long n) { u64 s = 0; for (long i = 0; i < n; i++) s += v[i]; return s; }
long desde_el_final(const long *v, long n) { long s = 0; while (n > 0) s ^= v[--n]; return s; }
int mayor(int a, int b) { return a > b ? a : b; }
u32 menoru(u32 a, u32 b) { return a < b ? a : b; }
long absoluto(long a) { return a < 0 ? -a : a; }
int signo(long a) { return (a > 0) - (a < 0); }
int igual(int a, int b) { return a == b; }
int distinto(u8 a, u8 b) { return a != b; }
int entre_dos(int a, int b, int c) { return a <= b && b < c; }
u32 gira(u32 a, int n) { return (a << (n & 31)) | (a >> (-n & 31)); }
u64 gira64(u64 a) { return (a >> 13) | (a << 51); }
u64 campo(u64 a) { return (a >> 7) & 0x3ff; }
long campo_signo(long a) { return (a << 20) >> 40; }
u64 pon(u64 a, u64 b) { return (a & ~0xff00ul) | ((b & 0xff) << 8); }
u32 mascaras(u32 a) { return (a & 0xff00ff) | (a >> 8 & 0xf0f0); }
u64 constante(void) { return 0x123456789abcdef0; }
u32 constante32(void) { return 0xdeadbeef; }
long negativa(void) { return -129; }
u64 no(u64 a, u64 b) { return ~a & b; }
long producto(long a, long b, long c) { return a * b + c; }
long productom(long a, long b, long c) { return c - a * b; }
int por(int a) { return a * 9 + a * 100; }
u64 alto(u64 a, u64 b) { return (u64)(((unsigned __int128)a * b) >> 64); }
unsigned __int128 ancha(unsigned __int128 a, unsigned __int128 b) { return a + b; }
unsigned __int128 resta_ancha(unsigned __int128 a, unsigned __int128 b) { return a - b; }
int unos(u64 a) { return __builtin_popcountl(a); }
int ceros(u32 a) { return a ? __builtin_clz(a) + __builtin_ctz(a) : 32; }
u32 vuelta(u32 a) { return __builtin_bswap32(a); }
int desborda(int a, int b, int *r) { return __builtin_add_overflow(a, b, r); }
long lee(const struct punto *p, int i) { return p->marca + p->x + p->y + p->z + p->lista[i]; }
void escribe(struct punto *p, long v) { p->marca = v; p->x = v; p->y = v; p->z = v; p->otro = p; }
long lejos(struct punto *p) { while (p->otro) p = p->otro; return p->z; }
long fibonacci(long n) { return n < 2 ? n : fibonacci(n - 1) + fibonacci(n - 2); }
extern int fuera(int, long, ...);
int llama(int a) { char hueco[40]; hueco[a] = 1; return fuera(a, (long)hueco, 1, 2, 3, 4, 5, 6) + hueco[3]; }
int por_puntero(int (*f)(int), int a) { return f(a) + 1; }
int elige(int a) {
    switch (a) {
    case 0: return fuera(1, 2);
    case 1: return fuera(3, 4);
    case 2: return fuera(5, 6);
    case 3: return fuera(7, 8);
    case 4: return fuera(9, 10);
    case 5: return fuera(11, 12);
    default: return -1;
    }
}
int global, tabla[64];
static u8 marcas[256];
int toca_global(int i) { marcas[i & 255] |= 4; global += tabla[i & 63]; return ++global; }
void burbuja(int *v, long n) {
    for (long i = 0; i < n; i++)
        for (long j = 0; j + 1 < n - i; j++)
            if (v[j] > v[j + 1]) { int t = v[j]; v[j] = v[j + 1]; v[j + 1] = t; }
}
u32 suma_de_control(const u8 *d, u64 n) {
    u32 c = ~0u;
    while (n--) { c ^= *d++; for (int k = 0; k < 8; k++) c = c >> 1 ^ (0xedb88320 & -(c & 1)); }
    return ~c;
}
long busca(const long *v, long n, long que) {
    long a = 0, b = n;
    while (a < b) { long m = a + (b - a) / 2; if (v[m] < que) a = m + 1; else b = m; }
    return a;
}
void cero(long *p) { for (int i = 0; i < 6; i++) p[i] = 0; }
int bit(u64 a, int n) { return a >> n & 1; }
