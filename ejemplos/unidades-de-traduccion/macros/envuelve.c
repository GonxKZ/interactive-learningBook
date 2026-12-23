void avanza(void *p, float dt);
#define avanza(p) avanza(p, 0.25f)

void paso(void *p) { avanza(p); }
