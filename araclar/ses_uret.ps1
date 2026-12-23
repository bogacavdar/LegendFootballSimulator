# ElevenLabs Sound Effects ile stat sesleri. Anahtar yalnızca ELEVENLABS_API_KEY ortam değişkeninden okunur, buraya yazılmaz.
# Var olan dosyayı atlar. Kullanım: powershell -File araclar\ses_uret.ps1 -Hedef <ham klasör> [-Sadece gol,ah]
param([Parameter(Mandatory)][string]$Hedef, [string[]]$Sadece = @())
$anahtar = [Environment]::GetEnvironmentVariable("ELEVENLABS_API_KEY", "User"); if (-not $anahtar) { throw "ELEVENLABS_API_KEY yok." }
New-Item -ItemType Directory -Force $Hedef | Out-Null
# ad, süre (sn), döngü mü, tarif
$ISLER = @(
	@("tribun", 14, $true, "large football stadium crowd during a match, steady deep natural murmur and chatter of forty thousand fans, occasional distant shouts, no drums, no clapping, no chanting, no rhythm, no announcer, no music, seamless loop"),
	@("cosku", 7, $false, "real stadium field recording, fifty thousand adult football supporters in continuous wild roaring celebration after a goal, dense wall of deep male voices shouting, slowly settling into crowd noise, no clapping, no drums, no chant, no rhythm, no music, no announcer"),
	@("gol", 7, $false, "football stadium crowd erupting in a huge roar as the home team scores a goal, explosive cheer then sustained celebration, no announcer"),
	@("gol_dep", 4, $false, "small section of away fans cheering far away in a stadium while the home crowd groans in disappointment, no announcer"),
	@("ah", 3, $false, "stadium crowd gasping ooooh together as a shot narrowly misses the goal, followed by applause, no announcer"),
	@("islik", 4, $false, "angry football stadium crowd booing and whistling at a bad decision"),
	@("duduk", 1, $false, "football referee whistle, one short sharp blast, outdoor, close"),
	@("duduk_son", 3, $false, "football referee whistle for full time, two short blasts and one long blast, outdoor stadium"),
	@("vurus", 1, $false, "loud punchy football kick, foot striking a soccer ball, deep thud, foley, immediate"),
	@("eldiven", 0.6, $false, "a football smacking into goalkeeper gloves, single slap, close, dry"),
	@("direk", 2, $false, "loud metal pipe clang, soccer ball hits the steel goalpost, immediate hollow ringing hit, foley"),
	@("kupa", 9, $false, "stadium celebration as a captain lifts the trophy, crowd counting up into a massive cheer, confetti cannons, fireworks pops, applause, no announcer, no music"))
foreach ($i in $ISLER) { $y = Join-Path $Hedef "$($i[0]).mp3"; if ((Test-Path $y) -or ($Sadece.Count -and $Sadece -notcontains $i[0])) { continue }
	$g = @{ text = $i[3]; duration_seconds = $i[1]; prompt_influence = 0.45; loop = $i[2]; model_id = "eleven_text_to_sound_v2" } | ConvertTo-Json
	try { Invoke-WebRequest -UseBasicParsing -Method Post -Uri "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128" -Headers @{ "xi-api-key" = $anahtar } -ContentType "application/json" -Body ([Text.Encoding]::UTF8.GetBytes($g)) -OutFile $y; "$($i[0]) tamam" } catch { "$($i[0]) HATA $($_.Exception.Message)" } }
$r = Invoke-RestMethod -Uri "https://api.elevenlabs.io/v1/user/subscription" -Headers @{ "xi-api-key" = $anahtar }; "Kredi: $($r.character_count) / $($r.character_limit)"
