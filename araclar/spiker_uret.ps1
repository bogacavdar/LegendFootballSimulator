# Maç spikeri: ElevenLabs konuşma modeli, tek ses (hazır seslerden "Daniel"). Anahtar yalnızca ELEVENLABS_API_KEY ortam değişkeninden okunur, buraya yazılmaz.
# Var olan dosyayı atlar. Önce ham dosya -Hedef klasörüne iner, sonra ffmpeg ile baş ve son sessizliği kırpılıp oyun/ses/spiker/ altına küçük (tek kanal, 64 kbps) yazılır.
# Yeni cümle eklenince oyun/anlar.js içindeki SPK sayısı da artar. Kullanım: powershell -File araclar\spiker_uret.ps1 -Hedef <ham klasör> [-Sadece gol_1,bas_2] [-Say]
param([Parameter(Mandatory)][string]$Hedef, [string[]]$Sadece = @(), [string]$Ses = "onwK4e9ZLuTAKqWW03F9", [int]$Sinir = 6000, [switch]$Say)
$anahtar = [Environment]::GetEnvironmentVariable("ELEVENLABS_API_KEY", "User"); if (-not $anahtar) { throw "ELEVENLABS_API_KEY yok." }
$Sadece = @($Sadece -split "," | Where-Object { $_ }); $son = Join-Path (Split-Path $PSScriptRoot -Parent) "oyun\ses\spiker"; New-Item -ItemType Directory -Force $Hedef, $son | Out-Null
$TON = @{ sakin = "[calm football commentator]"; canli = "[energetic football commentator]"; cosku = "[shouting, ecstatic football commentator]"; saskin = "[shocked, loud football commentator]" }
$MODEL = @("eleven_v4_turbo", "eleven_v3", "eleven_multilingual_v2"); $gitti = 0
# ad, ton, cümle
$ISLER = @(
	@("bas_1", "canli", "Hakem düdüğünü çaldı, maç başladı!"),
	@("bas_2", "canli", "Ve top oyunda, karşılaşma başlıyor!"),
	@("bas_3", "canli", "İlk düdük geldi, başladık!"),
	@("iki_1", "canli", "Ve ikinci yarı başladı!"),
	@("iki_2", "canli", "İkinci kırk beş dakika başlıyor!"),
	@("devre_1", "sakin", "İlk yarı sona erdi."),
	@("devre_2", "sakin", "Hakem devreyi bitirdi, takımlar soyunma odasına gidiyor."),
	@("uzat_1", "canli", "Doksan dakika yetmedi, uzatmalara gidiyoruz!"),
	@("pens_1", "canli", "Eşitlik bozulmadı, sıra penaltılarda!"),
	@("seri_1", "cosku", "Penaltılarda kazanan belli oldu!"),
	@("son_1", "canli", "Ve maç bitti!"),
	@("son_2", "canli", "Bitiş düdüğü geldi!"),
	@("son_3", "canli", "Hakem maçı bitirdi!"),
	@("gol_1", "cosku", "Gooool! Top ağlarda!"),
	@("gol_2", "cosku", "Gol! Gol! Gol!"),
	@("gol_3", "cosku", "Ve gol geldi! Gooool!"),
	@("gol_4", "cosku", "Goool! Ağlar havalandı!"),
	@("gol_ev_1", "cosku", "Gooool! Ev sahibi golü buldu!"),
	@("gol_ev_2", "cosku", "Gol! Stat yıkılıyor!"),
	@("gol_ev_3", "cosku", "Goool! Tribünler çıldırdı!"),
	@("gol_ev_4", "cosku", "Ve gol! Ev sahibi coştu!"),
	@("gol_dep_1", "cosku", "Gol! Konuk takım ağları sarstı!"),
	@("gol_dep_2", "cosku", "Goool! Tribünler sustu!"),
	@("gol_dep_3", "cosku", "Gooool! Deplasmanda buldular golü!"),
	@("gol_dep_4", "cosku", "Gol geldi! Stat buz kesti!"),
	@("gol_son_1", "cosku", "Gooool! Son dakikalarda geldi gol!"),
	@("gol_son_2", "cosku", "İnanılmaz! Son dakika golü!"),
	@("gol_son_3", "cosku", "Goool! Maçın sonunda ağlar sarsıldı!"),
	@("gol_esit_1", "cosku", "Goool! Beraberlik geldi!"),
	@("gol_esit_2", "cosku", "Gol! Skor eşitlendi!"),
	@("gol_kk_1", "saskin", "Eyvah! Kendi kalesine attı!"),
	@("gol_kk_2", "saskin", "Top kendi ağlarında! Büyük talihsizlik!"),
	@("onay_1", "cosku", "Gol geçerli! Karar gol!"),
	@("onay_2", "cosku", "Ve hakem golü verdi! Gol geçerli!"),
	@("pen_ver_1", "cosku", "Penaltı! Hakem beyaz noktayı gösterdi!"),
	@("pen_ver_2", "cosku", "Penaltı! Karar penaltı!"),
	@("pen_ver_3", "cosku", "Ve penaltı kararı geldi!"),
	@("pen_gol_1", "cosku", "Gol! Penaltıda hata yapmadı!"),
	@("pen_gol_2", "cosku", "Ve gol! Topu ağlara gönderdi!"),
	@("pen_gol_3", "cosku", "Penaltı ve gol!"),
	@("pen_kur_1", "cosku", "Kurtardı! Kaleci penaltıyı kurtardı!"),
	@("pen_kur_2", "cosku", "Kaleci çıkardı! İnanılmaz!"),
	@("pen_kac_1", "saskin", "Kaçırdı! Penaltı kaçtı!"),
	@("pen_kac_2", "saskin", "Olmadı! Penaltı gol olmadı!"),
	@("kirmizi_1", "saskin", "Kırmızı kart! Oyundan atıldı!"),
	@("kirmizi_2", "saskin", "Hakem kırmızıyı çıkardı!"),
	@("kirmizi_3", "saskin", "Kırmızı! Takımı eksik kaldı!"),
	@("ofsayt_1", "sakin", "Bayrak havada, ofsayt."),
	@("ofsayt_2", "sakin", "Yardımcı hakem bayrağını kaldırdı, ofsayt."),
	@("ofsayt_3", "sakin", "Ofsayta yakalandı."),
	@("iptal_1", "saskin", "Gol iptal! Skor değişmiyor!"),
	@("iptal_2", "saskin", "Gol sayılmadı! Karar iptal!"),
	@("ipt_of_1", "saskin", "Ofsayt var, gol iptal!"),
	@("ipt_pen_1", "saskin", "Penaltı iptal! Hakem kararından döndü!"),
	@("var_1", "sakin", "Var incelemesi başladı, karar bekleniyor."),
	@("var_2", "sakin", "Pozisyon var odasında inceleniyor."),
	@("direk_1", "saskin", "Direk! Top direkten döndü!"),
	@("direk_2", "saskin", "Direkten döndü! İnanılmaz!"),
	@("direk_3", "saskin", "Ah, top direkte patladı!"),
	@("kurtar_1", "canli", "Kaleci kurtardı!"),
	@("kurtar_2", "canli", "Müthiş kurtarış!"),
	@("kurtar_3", "canli", "Kaleci gole izin vermedi!"),
	@("kurtar_4", "canli", "Nasıl çıkardı o topu!"),
	@("kacan_1", "canli", "Az farkla dışarı!"),
	@("kacan_2", "canli", "Kıl payı auta gitti!"))
if ($Say) { "$($ISLER.Count) cümle, $(($ISLER | ForEach-Object { $TON[$_[1]].Length + 1 + $_[2].Length } | Measure-Object -Sum).Sum) karakter"; return }
foreach ($i in $ISLER) { $ham = Join-Path $Hedef "$($i[0]).mp3"; $y = Join-Path $son "$($i[0]).mp3"; if ($Sadece.Count -and $Sadece -notcontains $i[0]) { continue }
	if (-not (Test-Path $ham) -and -not (Test-Path $y)) { foreach ($m in $MODEL) { $metin = if ($m -eq "eleven_multilingual_v2") { $i[2] } else { "$($TON[$i[1]]) $($i[2])" }
		if ($gitti + $metin.Length -gt $Sinir) { throw "Karakter sınırı doldu: $gitti" }
		$g = @{ text = $metin; model_id = $m; language_code = "tr"; voice_settings = @{ stability = 0.5; similarity_boost = 0.75 } }; if ($m -eq "eleven_multilingual_v2") { $g.Remove("language_code") }
		try { Invoke-WebRequest -UseBasicParsing -Method Post -Uri "https://api.elevenlabs.io/v1/text-to-speech/$($Ses)?output_format=mp3_44100_128" -Headers @{ "xi-api-key" = $anahtar } -ContentType "application/json" -Body ([Text.Encoding]::UTF8.GetBytes(($g | ConvertTo-Json))) -OutFile $ham; $gitti += $metin.Length; "$($i[0]) tamam ($m, $($metin.Length))"; break } catch { "$($i[0]) HATA $m $($_.Exception.Message)" } } }
	if ((Test-Path $ham) -and -not (Test-Path $y)) { $kes = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02"; & ffmpeg -v error -y -i $ham -af "$kes,areverse,$kes,areverse,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,loudnorm=I=-15:TP=-1.5:LRA=7" -ar 44100 -ac 1 -b:a 64k -map_metadata -1 $y } }
$r = Invoke-RestMethod -Uri "https://api.elevenlabs.io/v1/user/subscription" -Headers @{ "xi-api-key" = $anahtar }; "Gönderilen karakter: $gitti. Hesap: $($r.character_count) / $($r.character_limit)"
