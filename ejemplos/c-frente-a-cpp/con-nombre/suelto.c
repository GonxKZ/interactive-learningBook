struct punto { int x, y; };

int alto(const struct punto *p) { return p->y; }

int probar(void) {
    return alto(&(struct punto){1, 2});
}
