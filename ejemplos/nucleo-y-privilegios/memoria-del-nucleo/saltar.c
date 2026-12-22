int main(void) {
    void (*nucleo)(void) = (void (*)(void))0xffffffff81000000;
    nucleo();
}
