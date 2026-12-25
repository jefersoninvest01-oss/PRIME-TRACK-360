#!/usr/bin/env python3
"""Importador PRF — trechos com mais acidentes (histórico).

Fonte oficial: Polícia Rodoviária Federal, Dados Abertos (BAT — Boletim de
Acidente de Trânsito, agrupado por ocorrência, atualização mensal):
https://www.gov.br/prf/pt-br/acesso-a-informacao/dados-abertos/dados-abertos-da-prf
Os CSV oficiais (datatranAAAA.csv, separador ';', Latin-1) ficam no Google
Drive linkado nessa página. Alternativa documentada: espelho tidyprf-dados
(pipeline CSV oficial -> Parquet), releases em
https://github.com/bonijoao/tidyprf-dados/releases (datatran_AAAA.parquet).

Uso:
  python3 importar-prf.py datatran2024.csv datatran2025.csv --saida prf-trechos.json
  python3 importar-prf.py datatran_2024.parquet datatran_2025.parquet   (requer duckdb)

Agrega por BR/UF/faixa de 10 km: acidentes, mortos, feridos graves,
município mais frequente e centroide (só coordenadas válidas no Brasil;
em alguns anos latitude/longitude vêm vazias ou com decimal quebrado —
por isso o filtro de faixa e a agregação por trecho, não por pino).
Saída: JSON com os 400 trechos com mais acidentes. Para atualizar o site,
reembutir os 200 primeiros em PRF_TRECHOS no index.html (ou servir o JSON).
Carga completa recomendada: últimos 3 anos, mensal, gerando o JSON fora do
navegador (o arquivo anual tem ~73 mil ocorrências; nunca baixar no cliente).
"""
import argparse, csv, json, sys
from collections import Counter, defaultdict

def rows_csv(path):
    with open(path, encoding="latin-1", newline="") as f:
        for r in csv.DictReader(f, delimiter=";"):
            yield {k.strip().lower(): (v or "").strip() for k, v in r.items() if k}

def rows_parquet(path):
    import duckdb  # pip install duckdb
    con = duckdb.connect()
    cur = con.execute(f"SELECT * FROM '{path}'")
    cols = [d[0].lower() for d in cur.description]
    for row in cur.fetchall():
        yield dict(zip(cols, row))

def num(v):
    try:
        return float(str(v).replace(",", "."))
    except (TypeError, ValueError):
        return None

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("arquivos", nargs="+")
    ap.add_argument("--saida", default="prf-trechos.json")
    ap.add_argument("--top", type=int, default=400)
    args = ap.parse_args()

    agg = defaultdict(lambda: {"acidentes": 0, "mortos": 0, "graves": 0,
                               "municipios": Counter(), "lat": [], "lon": []})
    total = 0
    for path in args.arquivos:
        rows = rows_parquet(path) if path.endswith(".parquet") else rows_csv(path)
        for r in rows:
            br, km = num(r.get("br")), num(r.get("km"))
            if br is None or km is None:
                continue
            total += 1
            a = agg[(int(br), str(r.get("uf") or "").upper(), int(km // 10) * 10)]
            a["acidentes"] += 1
            a["mortos"] += int(num(r.get("mortos")) or 0)
            a["graves"] += int(num(r.get("feridos_graves")) or 0)
            if r.get("municipio"):
                a["municipios"][str(r["municipio"]).title()] += 1
            lat, lon = num(r.get("latitude")), num(r.get("longitude"))
            if lat is not None and lon is not None and -34 <= lat <= 6 and -74 <= lon <= -32:
                a["lat"].append(lat); a["lon"].append(lon)

    trechos = []
    for (br, uf, km_ini), a in sorted(agg.items(), key=lambda kv: -kv[1]["acidentes"])[:args.top]:
        trechos.append({
            "br": br, "uf": uf, "kmIni": km_ini, "kmFim": km_ini + 10,
            "acidentes": a["acidentes"], "mortos": a["mortos"], "graves": a["graves"],
            "municipio": a["municipios"].most_common(1)[0][0] if a["municipios"] else "",
            "lat": round(sum(a["lat"]) / len(a["lat"]), 5) if a["lat"] else None,
            "lon": round(sum(a["lon"]) / len(a["lon"]), 5) if a["lon"] else None,
        })
    out = {"fonte": "PRF Dados Abertos (BAT, agrupado por ocorrência)",
           "totalOcorrencias": total, "trechos": trechos}
    with open(args.saida, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False)
    print(f"{total} ocorrências -> {len(trechos)} trechos em {args.saida}")

if __name__ == "__main__":
    main()
