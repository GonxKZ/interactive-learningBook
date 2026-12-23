struct punto { int x, y; };

void coloca(struct punto *p, int x) {
    p->x = 0;
    p->y = 0;
    p->x = x;
}
