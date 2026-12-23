#include <stdbool.h>

struct particula {
    int id;
    float x, y;
    float vx, vy;
    bool viva;
    int edad;
};

extern struct particula mundo[4];
extern int cuantas;

void avanza(struct particula *p, float dt);
void quita(int cual);
