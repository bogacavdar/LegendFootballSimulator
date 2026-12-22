#!/bin/bash
# toplu_cek.sh'nin eki: meslegi 'futbolcu' yazilmamis futbolcular (*_ek.tsv) ve butun takimlarin 17 dildeki sayfa adlari (tsayfa_*.tsv). Var olan dosyayi yeniden indirmez.
cd "$(dirname "$0")/../veri/toplu" || exit 1
W=http://www.wikidata.org
PX="PREFIX wd: <$W/entity/> PREFIX wdt: <$W/prop/direct/> PREFIX p: <$W/prop/> PREFIX ps: <$W/prop/statement/> PREFIX psn: <$W/prop/statement/value-normalized/> PREFIX pq: <$W/prop/qualifier/> PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> "
PX="$PX PREFIX schema: <http://schema.org/> "
F='{ SELECT DISTINCT ?p WHERE { ?p wdt:P31 wd:Q5 . { ?p wdt:P641 wd:Q2736 } UNION { ?p wdt:P2446 ?i } UNION { ?p wdt:P2574 ?j } UNION { ?p wdt:P3537 ?k } UNION { ?p wdt:P413 ?m . ?p wdt:P54 ?t . ?t wdt:P641 wd:Q2736 } MINUS { ?p wdt:P106 wd:Q937857 } } }'
al(){ [ -s "$1.tsv" ] && return
 for n in 1 2 3 4 5 6; do sleep 3
  k=$(curl -s -m 110 -w '%{http_code}' -o "$1.yarim" -H 'Accept: text/tab-separated-values' -A 'FootballDataCheck/0.1 (generic client)' --data-urlencode "query=$PX$2" https://qlever.dev/api/wikidata)
  if [ "$k" = 200 ] && ! tail -c 600 "$1.yarim" | grep -q "error has occurred"; then mv "$1.yarim" "$1.tsv"; echo "$1 $(wc -l <"$1.tsv")"; return; fi
  [ "$k" = 429 ] || break   # hiz siniri: servisin soyledigi kadar bekle
  w=$(grep -o 'retry in [0-9]*' "$1.yarim" | grep -o '[0-9]*$'); sleep $((${w:-20}+5))
 done; echo "HATA $1 $k $(head -c 200 "$1.yarim")"; }
al donem_ek "SELECT ?p ?s ?t WHERE { $F ?p p:P54 ?s . ?s ps:P54 ?t }"
for a in mac:P1350 bas:P580 gol:P1351 son:P582; do al donem_${a%:*}_ek "SELECT ?s ?x WHERE { $F ?p p:P54 ?s . ?s pq:${a#*:} ?x }"; done
for d in tr en mul; do al ad_${d}_ek "SELECT ?p ?x WHERE { $F ?p rdfs:label ?x FILTER(LANG(?x)=\"$d\") }"; done
for a in dogum:P569 mevki:P413 uyruk:P27 sporuyruk:P1532 olum:P570 cins:P21 ayak:P8006; do al ${a%:*}_ek "SELECT ?p ?x WHERE { $F ?p wdt:${a#*:} ?x }"; done
al un_ek "SELECT ?p ?x WHERE { $F ?p wikibase:sitelinks ?x }"
al boy_ek "SELECT ?p ?x WHERE { $F ?p p:P2048/psn:P2048/wikibase:quantityAmount ?x }"
al odul_ek "SELECT ?p ?o ?y WHERE { $F ?p p:P166 ?s . ?s ps:P166 ?o . OPTIONAL {?s pq:P585 ?y} }"
TK='{ SELECT DISTINCT ?t WHERE { ?t wdt:P31/wdt:P279* wd:Q12973014 } }'
for d in en de fr es tr sv it pt nl pl da ru ar cs hu no uk; do
 al makale_${d}_ek "SELECT ?p ?x WHERE { $F ?x schema:about ?p . ?x schema:isPartOf <https://$d.wikipedia.org/> }"
 al tsayfa_$d "SELECT ?t ?x WHERE { $TK ?x schema:about ?t . ?x schema:isPartOf <https://$d.wikipedia.org/> }"
done
for d in en tr mul; do al tad_$d "SELECT ?t ?x WHERE { $TK ?t rdfs:label ?x FILTER(LANG(?x)=\"$d\") }"; done
al tulke "SELECT ?t ?x WHERE { $TK ?t wdt:P17 ?x }"
al tun "SELECT ?t ?x WHERE { $TK ?t wikibase:sitelinks ?x }"
al tspor "SELECT ?t ?x WHERE { $TK ?t wdt:P641 ?x }"
al ttur "SELECT ?t ?x WHERE { $TK ?t wdt:P31 ?x }"
TK='{ SELECT DISTINCT ?t WHERE { { ?t wdt:P31/wdt:P279* wd:Q847017 } UNION { ?t wdt:P31/wdt:P279* wd:Q476028 } UNION { ?p wdt:P106 wd:Q937857 . ?p p:P54/ps:P54 ?t } MINUS { ?t wdt:P31/wdt:P279* wd:Q12973014 } } }'   # kulupler
for d in en de fr es tr sv it pt nl pl da ru ar cs hu no uk; do al tsayfa2_$d "SELECT ?t ?x WHERE { $TK ?x schema:about ?t . ?x schema:isPartOf <https://$d.wikipedia.org/> }"; done
for d in en tr mul; do al tad2_$d "SELECT ?t ?x WHERE { $TK ?t rdfs:label ?x FILTER(LANG(?x)=\"$d\") }"; done
al tulke2 "SELECT ?t ?x WHERE { $TK ?t wdt:P17 ?x }"
al tun2 "SELECT ?t ?x WHERE { $TK ?t wikibase:sitelinks ?x }"
al tspor2 "SELECT ?t ?x WHERE { $TK ?t wdt:P641 ?x }"
al ttur2 "SELECT ?t ?x WHERE { $TK ?t wdt:P31 ?x }"
echo TAMAM
