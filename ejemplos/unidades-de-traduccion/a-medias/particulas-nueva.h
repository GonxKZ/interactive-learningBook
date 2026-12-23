#include <stdbool.h>

#define GRAVEDAD 9.8f

struct particula {
    int id;
    float vx, vy;  // la velocidad, ahora delante
    float x, y;
    bool viva;
    int edad;
};

extern int pasos_dados;
void avanza(struct particula *p, float dt);
float rapidez(const struct particula *p);
