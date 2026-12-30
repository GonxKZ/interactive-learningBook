struct particula {
    int id;
    float x, y;
    float vx, vy;
    int viva, edad;
};

float alturas(const struct particula *p, long n) {
    float suma = 0;
    for (long i = 0; i < n; i++) suma += p[i].y;
    return suma;
}
