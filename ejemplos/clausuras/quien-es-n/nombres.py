import symtable

programa = '''
cuenta = 0

def fuera(paso):
    total = 10
    def dentro(x):
        y = x + total + cuenta
        return y * paso
    return dentro
'''

def mira(tabla):
    for nombre in sorted(tabla.get_identifiers()):
        s = tabla.lookup(nombre)
        clase = "libre" if s.is_free() else "global" if s.is_global() else "local"
        print(f"{tabla.get_name():7} {nombre:7} {clase}")
    for hija in tabla.get_children():
        if hija.get_type() == "function":
            mira(hija)

for tabla in symtable.symtable(programa, "programa.py", "exec").get_children():
    if tabla.get_name() == "fuera":
        mira(tabla)
