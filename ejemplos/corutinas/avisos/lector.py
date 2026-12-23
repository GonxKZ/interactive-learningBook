def lector():
    print("  abro")
    try:
        while True:
            try:
                linea = yield
                print("  leo", linea)
            except ValueError as error:
                print("  me avisan:", error)
    finally:
        print("  cierro")

r = lector()
next(r)
r.send("leche")
r.throw(ValueError("línea estropeada"))
r.send("pan")
r.close()
