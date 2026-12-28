// La fuerza que recibe una partícula de las n que tiene alrededor.
#define RIGIDEZ 64.0f

typedef struct {
    float x, y;
} Punto;

Punto con_salto(Punto p, const Punto *v, int n) {
    Punto fuerza = {0, 0};
    for (int j = 0; j < n; j++) {
        float dx = p.x - v[j].x, dy = p.y - v[j].y;
        float r2 = dx * dx + dy * dy;
        if (r2 < 1.0f) {
            float w = 1.0f - r2;
            float f = RIGIDEZ * w * w;
            fuerza.x = fuerza.x + f * dx;
            fuerza.y = fuerza.y + f * dy;
        }
    }
    return fuerza;
}

Punto sin_salto(Punto p, const Punto *v, int n) {
    Punto fuerza = {0, 0};
    for (int j = 0; j < n; j++) {
        float dx = p.x - v[j].x, dy = p.y - v[j].y;
        float r2 = dx * dx + dy * dy;
        float w = r2 < 1.0f ? 1.0f - r2 : 0.0f; // 0 si está lejos
        float f = RIGIDEZ * w * w;
        fuerza.x = fuerza.x + f * dx;
        fuerza.y = fuerza.y + f * dy;
    }
    return fuerza;
}

Punto con_maximo(Punto p, const Punto *v, int n) {
    Punto fuerza = {0, 0};
    for (int j = 0; j < n; j++) {
        float dx = p.x - v[j].x, dy = p.y - v[j].y;
        float w = 1.0f - (dx * dx + dy * dy); // negativo si está lejos
        w = w > 0.0f ? w : 0.0f;
        float f = RIGIDEZ * w * w;
        fuerza.x = fuerza.x + f * dx;
        fuerza.y = fuerza.y + f * dy;
    }
    return fuerza;
}
