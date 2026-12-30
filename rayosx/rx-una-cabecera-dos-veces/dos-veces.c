struct particula { float x, y; };  // la primera copia
struct particula { float x, y; };  // la segunda

float altura(const struct particula *p) { return p->y; }
