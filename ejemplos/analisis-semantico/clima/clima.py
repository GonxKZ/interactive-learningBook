clima = 'sol'

def bloque():
    def informa():
        print(clima)
    informa()
    clima = 'lluvia'
    informa()
    print(clima)

bloque()
