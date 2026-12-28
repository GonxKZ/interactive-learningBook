# Escribe arroba.arr con lo de recuerdos.txt dentro del bucle. Delante van esas mismas líneas, letra a letra, en números.
BUCLE = "  for (const char *t = texto; *t; t++) {\n"
yo = r'''    int strncmp(const char *, const char *, size_t);
    static const char saludo[] = "  printf(\"hola";
    static const char bucle[] = "  for (const char *t = texto; *t; t++) {\n";
''' + open("recuerdos.txt").read()
numeros = "".join(f"{ord(letra)}, " for letra in yo)
dentro = f"    static const char yo[] = {{{numeros}0}};\n{yo}"
print(open("arroba.arr").read().replace(BUCLE, BUCLE + dentro), end="")
