def compon(*fs):
    def todas(x):
        for f in fs:
            x = f(x)
        return x
    return todas

limpia = compon(str.strip, str.lower, lambda s: s.replace(" ", "-"))
print(limpia("  Funciones que Recuerdan "))
print(limpia.__code__.co_freevars, limpia.__closure__[0].cell_contents[:2])
