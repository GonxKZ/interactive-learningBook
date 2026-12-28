// Una dirección en dos números, y lo que se tuerce al guardarla.
#include <math.h>
#include <stdint.h>
#include <stdio.h>

struct v {
    double x, y, z;
};

static double signo(double t) { return t < 0 ? -1 : 1; }

// region: doblar
// La esfera se aplasta en un octaedro, y este se abre en un cuadrado.
static void doblar(struct v n, double *a, double *b) {
    double k = 1 / (fabs(n.x) + fabs(n.y) + fabs(n.z));
    double x = n.x * k, y = n.y * k;
    *a = n.z >= 0 ? x : (1 - fabs(y)) * signo(x);
    *b = n.z >= 0 ? y : (1 - fabs(x)) * signo(y);
}
static struct v abrir(double a, double b) {
    struct v n = {a, b, 1 - fabs(a) - fabs(b)};
    if (n.z < 0) {
        n.x = (1 - fabs(b)) * signo(a);
        n.y = (1 - fabs(a)) * signo(b);
    }
    double k = 1 / sqrt(n.x * n.x + n.y * n.y + n.z * n.z);
    return (struct v){n.x * k, n.y * k, n.z * k};
}
// endregion

// region: redondear
// Un número de -1 a 1, guardado con unos bits y vuelto a leer.
static double redondear(double t, int bits) {
    double m = (1 << (bits - 1)) - 1;
    return round(t * m) / m;
}
// endregion

static double grados(struct v a, struct v b) {
    struct v c = {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x};
    double seno = sqrt(c.x * c.x + c.y * c.y + c.z * c.z);
    return atan2(seno, a.x * b.x + a.y * b.y + a.z * b.z) * 180 / acos(-1);
}

int main(void) {
    enum { N = 1000000 };
    const char *como[] = {"x, y, z de 8 bits", "octaedro, 2 de 8 bits", "octaedro, 2 de 12 bits", "octaedro, 2 de 16 bits"};
    const int bits[] = {8, 8, 12, 16}, octetos[] = {3, 2, 3, 4};
    printf("un millón de direcciones     bytes   peor, en grados   media\n");
    for (int c = 0; c < 4; c++) {
        double peor = 0, suma = 0;
        for (int i = 0; i < N; i++) {  // repartidas en espiral por la esfera
            double z = 1 - (2 * i + 1.0) / N, r = sqrt(1 - z * z), t = i * 2.399963229728653;
            struct v n = {r * cos(t), r * sin(t), z}, m;
            if (c == 0) {
                m = (struct v){redondear(n.x, 8), redondear(n.y, 8), redondear(n.z, 8)};
            } else {
                double a, b;
                doblar(n, &a, &b);
                m = abrir(redondear(a, bits[c]), redondear(b, bits[c]));
            }
            double e = grados(n, m);
            suma += e;
            if (e > peor) peor = e;
        }
        printf("%-31s%2d%18.4f%8.4f\n", como[c], octetos[c], peor, suma / N);
    }
}
