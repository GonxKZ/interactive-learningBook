// Los calcula enlazado.ld. Lo que importa de cada uno es su dirección.
extern unsigned tope_de_la_pila;
extern unsigned datos_en_flash[], datos_inicio[], datos_fin[];
extern unsigned ceros_inicio[], ceros_fin[];

int main(void);

void arrancar(void) {
  const unsigned *de = datos_en_flash;
  for (unsigned *a = datos_inicio; a < datos_fin; a++) {
    *a = *de++;
  }
  for (unsigned *a = ceros_inicio; a < ceros_fin; a++) {
    *a = 0;
  }
  main();
  for (;;) {
  }
}

void al_tic(void);
static void quedarse_aqui(void) {
  for (;;) {
  }
}

extern const void *const vectores[16];
[[gnu::section(".vectores"), gnu::used]] const void *const vectores[16] = {
    [0] = &tope_de_la_pila,
    [1] = (const void *)arrancar,
    [2 ... 14] = (const void *)quedarse_aqui,
    [15] = (const void *)al_tic,
};
