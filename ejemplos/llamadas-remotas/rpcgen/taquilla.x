/* La misma taquilla, en el lenguaje que lee rpcgen. */
struct persona {
    string nombre<30>;
};

program TAQUILLA {
    version PRIMERA {
        int COMPRA(persona) = 1;
        int LIBRES(void) = 2;
    } = 1;
} = 0x20001234;
