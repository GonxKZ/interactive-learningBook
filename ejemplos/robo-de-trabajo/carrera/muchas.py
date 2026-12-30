import subprocess

VECES = 300
avisos = bien = 0
for _ in range(VECES):
    r = subprocess.run(["./hermanas"], capture_output=True, text=True)
    avisos += "data race" in r.stderr
    bien += r.stdout.strip() == "10100"
print(f"ejecuciones           {VECES}")
print(f"el total sale bien    {bien}")
print(f"TSan avisa            {avisos}")
