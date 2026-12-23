// Transponer y multiplicar de tres maneras. La recursiva no dice en
// ningún sitio cuánto mide una caché.
#include <cstdio>
#include <cstdlib>
#include <string_view>
#include <vector>

constexpr int FILA = 1024 + 8; // un poco más, para no pisarse

// region: transponer
// b[j][i] = a[i][j] en un trozo de `alto` × `ancho`.
void transpone(const double* a, double* b, int alto, int ancho) {
    if (alto <= 8 && ancho <= 8) {
        for (int i = 0; i < alto; i++)
            for (int j = 0; j < ancho; j++)
                b[j * FILA + i] = a[i * FILA + j];
    } else if (alto >= ancho) {
        int m = alto / 2;
        transpone(a, b, m, ancho);
        transpone(a + m * FILA, b + m, alto - m, ancho);
    } else {
        int m = ancho / 2;
        transpone(a, b, alto, m);
        transpone(a + m, b + m * FILA, alto, ancho - m);
    }
}
// endregion

void transpone_teselas(const double* a, double* b, int n, int lado) {
    for (int fila = 0; fila < n; fila += lado)
        for (int columna = 0; columna < n; columna += lado)
            for (int i = fila; i < fila + lado; i++)
                for (int j = columna; j < columna + lado; j++)
                    b[j * FILA + i] = a[i * FILA + j];
}

// region: multiplicar
// c += a · b, con a de m × p y b de p × n. Parte el lado más largo.
void multiplica(const double* a, const double* b, double* c, int m, int n,
                int p) {
    if (m <= 16 && n <= 16 && p <= 16) {
        for (int i = 0; i < m; i++)
            for (int k = 0; k < p; k++)
                for (int j = 0; j < n; j++)
                    c[i * FILA + j] += a[i * FILA + k] * b[k * FILA + j];
    } else if (m >= n && m >= p) {
        multiplica(a, b, c, m / 2, n, p);
        multiplica(a + m / 2 * FILA, b, c + m / 2 * FILA, m - m / 2, n, p);
    } else if (n >= p) {
        multiplica(a, b, c, m, n / 2, p);
        multiplica(a, b + n / 2, c + n / 2, m, n - n / 2, p);
    } else {
        multiplica(a, b, c, m, n, p / 2);
        multiplica(a + p / 2, b + p / 2 * FILA, c, m, n, p - p / 2);
    }
}
// endregion

void multiplica_teselas(const double* a, const double* b, double* c, int n,
                        int lado) {
    for (int ii = 0; ii < n; ii += lado)
        for (int kk = 0; kk < n; kk += lado)
            for (int jj = 0; jj < n; jj += lado)
                for (int i = ii; i < ii + lado; i++)
                    for (int k = kk; k < kk + lado; k++)
                        for (int j = jj; j < jj + lado; j++)
                            c[i * FILA + j] +=
                                a[i * FILA + k] * b[k * FILA + j];
}

__attribute__((noinline)) void
trabajo(std::string_view que, std::string_view como, const double* a,
        const double* b, double* c, int n) {
    bool producto = que == "producto";
    if (como == "recursiva" && producto) multiplica(a, b, c, n, n, n);
    else if (como == "recursiva") transpone(a, c, n, n);
    else {
        int lado = como == "seguida" ? n : std::atoi(como.data());
        if (producto) multiplica_teselas(a, b, c, n, lado);
        else transpone_teselas(a, c, n, lado);
    }
}

int main(int cuantos, char** palabras) {
    if (cuantos < 3) return 1;
    std::string_view que = palabras[1], como = palabras[2];
    int n = que == "producto" ? 256 : 1024;
    std::vector<double> a(n * FILA), b(n * FILA), c(n * FILA);
    for (int i = 0; i < n * FILA; i++) a[i] = i % 7, b[i] = i % 5;
    trabajo(que, como, a.data(), b.data(), c.data(), n);
    double suma = 0;
    for (int i = 0; i < n * FILA; i++) suma += c[i] * (i % 11);
    std::printf("%.0f\n", suma);
}
