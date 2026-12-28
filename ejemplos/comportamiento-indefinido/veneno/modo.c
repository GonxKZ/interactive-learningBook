void pinta(void);
void grita(void);
void susurra(void);

void escena(int n, int vida, int dano) {
    for (int i = 0; i < n; i++) {
        pinta();
        if (vida * dano > 100) grita();
        else susurra();
    }
}
