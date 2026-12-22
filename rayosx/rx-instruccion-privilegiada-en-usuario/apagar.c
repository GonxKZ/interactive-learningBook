void apagar(void) {
    __asm__("cli");
}

void sumar(int *cuenta) {
    *cuenta += 1;
}
