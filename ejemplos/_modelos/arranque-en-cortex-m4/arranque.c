extern unsigned datos[], fin_datos[], copia_de_datos[], bss[], fin_bss[], fin_de_pila[];

int main(void);

// region: reinicio
void reinicio(void) {
    unsigned *origen = copia_de_datos;
    for (unsigned *d = datos; d < fin_datos; d++) *d = *origen++;
    for (unsigned *b = bss; b < fin_bss; b++) *b = 0;
    main();
    for (;;) {}
}

// Lo primero que lee el procesador: la pila y la dirección de «reinicio».
__attribute__((section(".vectores"), used))
const void *const vectores[] = {fin_de_pila, reinicio};
// endregion
