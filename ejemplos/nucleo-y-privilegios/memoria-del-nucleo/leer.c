int main(void) {
    volatile char *nucleo = (volatile char *)0xffffffff81000000;
    return *nucleo;
}
