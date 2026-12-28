"""Contre-calcul Python sans dépendance. Aucun code JavaScript n'est chargé.

Une impulsion unité au capteur par cuve, puis sommes de produits, au lieu de
deux propagations distinctes pour chaque essai. Vérifie aussi les CSV bruts.
"""
from collections import defaultdict
import csv
import math
from pathlib import Path
from time import perf_counter
import sys

DIR = Path(__file__).resolve().parents[1] / "donnees"
POINTS = [(x, y) for y in range(12, 73, 12) for x in range(12, 46, 11)]
GRID = [(x, y) for y in range(9, 76) for x in range(9, 50)]
DISKS = [(59,14,6),(61,41,7),(56,68,5),(77,25,7),(75,54,6),
         (81,75,4),(94,10,4),(96,39,6),(97,65,6)]
BINS = (180,240,300,360,420,480)
W, H = 121, 85
EPS = 1e-10


def require(ok, msg):
    if not ok:
        raise ValueError(msg)


def rows(name):
    with (DIR / name).open(encoding="utf-8", newline="") as f:
        yield from csv.DictReader(f)


def kernel(disks, receiver_y):
    """Réponse de chaque point de la zone à un top unité au capteur.

    Les seuls voisins présents sont ceux reliés par une arête dans l'eau.
    L'ordre de sommation et la formule des parois diffèrent du moteur JS.
    """
    wet = {x + W*y for x in range(W) for y in range(H)
           if all((x-a)**2 + (y-b)**2 > r*r for a,b,r in disks)}
    graph = []
    for i in sorted(wet):
        neighbors = (i-W, i+W, i-1 if i % W else -1, i+1 if (i+1) % W else -1)
        edges = [j for j in neighbors if j in wet]
        graph.append((i, edges, len(edges)))
    previous = [0.] * (W*H)
    now = previous.copy()
    now[111 + W*receiver_y] = 1.0  # g(1)
    indices = [x + W*y for x,y in GRID]
    values = [[0.] * len(GRID)]
    for _ in range(479):
        values.append([now[k] for k in indices])
        for i, adj, n in graph:
            s = 0.
            for j in adj:
                s += now[j]
            previous[i] = 2*now[i] + .3844*(s - n*now[i]) - previous[i]
        previous, now = now, previous
    return list(zip(*values))


def pulse(t):
    a = math.pi**2 * .08**2 * (t-16)**2
    return (1 - 2*a) * math.exp(-a)


def predicted_trace(g):
    # Réciprocité du graphe et convolution avec la source.
    p = [pulse(s) for s in range(33)]
    return [math.sumprod(p[:t], g[t:0:-1][:33]) for t in range(480)]


def check_rectangle(name, responses):
    """Option lente. Évaluer chaque départ par sommes de produits Python."""
    z = list(rows("zone.csv"))
    require(len(z) == len(GRID), "Zone incomplète")
    fields = {(int(r["x"]), int(r["y"])): r for r in rows("champs.csv")}
    limit = list(rows("limite.csv"))
    cropped = [r[1:464] for r in responses]
    missed = negative = 0
    for i, (xy, r) in enumerate(zip(GRID, z, strict=True)):
        require((int(r["x"]), int(r["y"])) == xy, (name, i))
        trace = predicted_trace(responses[i])
        if xy == (13, 51):
            for t, (v, sample) in enumerate(zip(trace, limit, strict=True)):
                require(int(sample["t"]) == t and abs(v-float(sample[name+"_x13_y51"])) < EPS, (name,t))
        window = trace[17:]
        values = [math.sumprod(g, window) for g in cropped]
        j = max(range(len(GRID)), key=lambda k: abs(values[k]))
        point = GRID[j]
        dist = math.dist(xy,point)
        require((int(r[name+"_x"]), int(r[name+"_y"])) == point, (name,xy,point))
        require(abs(float(r[name+"_erreur"])-dist)<EPS, (name,xy))
        require(abs(float(r[name+"_champ_pic"])-values[j])<EPS, (name,xy))
        negative += int(values[j] < 0)
        if dist>3:
            missed += 1
            if name == "disques":
                s = fields.pop(xy)
                require((int(s["pic_x"]),int(s["pic_y"]))==point, (name,xy))
                require(abs(values[j]-float(s["champ_au_pic"]))<EPS, (name,xy))
                require(abs(values[i]-float(s["champ_au_depart"]))<EPS, (name,xy))
        if (i+1) % 500 == 0:
            print(name, i+1, "départs", flush=True)
    require(not fields or name == "vide", "Liste des échecs incohérente")
    print(name, len(GRID), "départs conformes,", missed, "échecs,", negative, "pics négatifs", flush=True)


def check():
    started = perf_counter()
    observations = defaultdict(list)
    for row in rows("traces.csv"):
        case = int(row["cas"])
        require(1 <= case <= 24 and POINTS[case-1] == (int(row["x"]), int(row["y"])), row)
        samples = observations[row["cuve"], case]
        require(len(samples) == int(row["t"]), row)
        samples.append(float(row["pression"]))
    require(len(observations) == 48 and all(len(v) == 480 for v in observations.values()), "Traces incomplètes")
    results = {}
    for row in rows("verdicts.csv"):
        key = row["cuve"], int(row["cas"]), row["lecture"], int(row["echantillons"])
        require(key not in results, ("Doublon", key))
        results[key] = row
    require(len(results) == 336, "Nombre de verdicts inattendu")
    trace_delta = peak_delta = 0.
    for name, disks in (("vide", []), ("disques", DISKS)):
        responses = kernel(disks, 34)
        counts = defaultdict(int)
        for case, source in enumerate(POINTS, start=1):
            trace = predicted_trace(responses[GRID.index(source)])
            original = observations[name, case]
            for a, b in zip(trace, original, strict=True):
                require(abs(a-b) < EPS, (name, case, a, b))
                trace_delta = max(trace_delta, abs(a-b))
            # Au pas 463, le champ vaut la somme g(m) * entrée(463-m).
            # Accumuler les six durées inverses par tranches contiguës.
            inv = trace[17:]
            normal = trace[462::-1]
            peaks = {n: (0., None) for n in (*BINS, 0)}
            for xy, g in zip(GRID, responses, strict=True):
                height = abs(math.sumprod(g[1:464], normal))
                if height > peaks[0][0]:
                    peaks[0] = (height, xy)
                total = 0.
                start = 0
                for n in BINS:
                    end = n-17
                    total += math.sumprod(g[start+1:end+1], inv[start:end])
                    if abs(total) > peaks[n][0]:
                        peaks[n] = (abs(total), xy)
                    start = end
            for n, (height, point) in peaks.items():
                key = name, case, "inverse" if n else "normal", n or 480
                row = results.pop(key)
                require((int(row["x"]), int(row["y"])) == source, key)
                require((int(row["pic_x"]), int(row["pic_y"])) == point, key)
                diff = abs(height - float(row["amplitude_absolue"]))
                peak_delta = max(peak_delta, diff)
                dist = math.dist(source, point)
                require(diff < EPS and abs(dist-float(row["erreur_cases"])) < EPS, key)
                require(int(row["reussite"]) == int(dist <= 3), key)
                counts[n] += int(dist <= 3)
        print(name, "inverse", [counts[n] for n in BINS], "normal", counts[0])
        if "--zone" in sys.argv:
            check_rectangle(name, responses)
    require(not results, "Verdict non contrôlé")
    axial = kernel([], 42)
    a, b = (predicted_trace(axial[GRID.index((23,y))]) for y in (24,60))
    for t,(row, u, v) in enumerate(zip(rows("miroir.csv"), a, b, strict=True)):
        require(int(row["t"]) == t and row["x23_y24"] == row["x23_y60"], t)
        require(abs(u-v) < EPS and abs(u-float(row["x23_y24"])) < EPS, t)
    print("48 traces, 336 verdicts, 2 traces axiales conformes.")
    print(f"Écart maximal (traces, pics) = ({trace_delta:.3g}, {peak_delta:.3g})")
    print(f"Durée {perf_counter() - started:.1f} s")


if __name__ == "__main__":
    check()
