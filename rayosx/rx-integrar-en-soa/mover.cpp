struct alignas(64) Particula {
    float x, y, vx, vy;
    float lo_demas[12];
};

constexpr float DT = 1.0f / 128;

void juntas(Particula *p, int n) {
    for (int i = 0; i < n; i += 1)
        p[i].x += p[i].vx * DT;
}

void columnas(float *__restrict x, const float *__restrict vx, int n) {
    for (int i = 0; i < n; i += 1)
        x[i] += vx[i] * DT;
}
