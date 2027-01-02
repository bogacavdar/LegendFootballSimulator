/* Legend Football Simulator, Windows istemcisi. Tek kaynak iki iş görür: sonunda oyun paketi varsa kurulum, yoksa istemci.
   İstemci açılınca depodaki son sürüme bakar, yalnız değişen dosyaları indirir, oyunu yerelden sunup Edge'in uygulama penceresinde açar.
   İnternet yoksa ya da indirme yarım kalırsa eldeki sürüm açılır. Derleyen: araclar/pc/paketle.py (Windows'un kendi csc'si, C# 5) */
using System; using System.Collections.Generic; using System.Diagnostics; using System.Drawing; using System.Drawing.Drawing2D; using System.Drawing.Text; using System.Globalization; using System.IO; using System.IO.Compression; using System.Management; using System.Net; using System.Net.Sockets; using System.Reflection; using System.Security.Cryptography; using System.Text; using System.Text.RegularExpressions; using System.Threading; using System.Web.Script.Serialization; using System.Windows.Forms; using Microsoft.Win32;
[assembly: AssemblyTitle("Legend Football Simulator")][assembly: AssemblyProduct("Legend Football Simulator")][assembly: AssemblyVersion("1.0.0.0")]

static class Uygulama {
  public const string AD = "Legend Football Simulator", DEPO = "bogacavdar/LegendFootballSimulator", SITE = "https://bogacavdar.github.io/LegendFootballSimulator/", ANAHTAR = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\LegendFootballSimulator";
  public const int KAPI = 47620;   // kayıtlar bu adrese bağlıdır, değişirse kariyerler görünmez
  public static readonly string EXE = Application.ExecutablePath;
  public static readonly bool TR = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "tr";
  public static string S(string tr, string en) { return TR ? tr : en; }
  [STAThread] static int Main(string[] a) {
    ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072; ServicePointManager.DefaultConnectionLimit = 16; ServicePointManager.Expect100Continue = false;
    Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
    if (a.Length > 0 && a[0] == "--kaldir") return Kurulum.Kaldir();
    if (a.Length > 1 && a[0] == "--sessiz-kur") { Kurulum.Kur(a[1], false, false, null); return 0; }          // deneme: kısayol ve kayıt yazmadan kurar
    if (a.Length > 0 && a[0] == "--yalniz-guncelle") { var g = new Guncelle(Path.GetDirectoryName(EXE)); string s = g.Calis(null); File.WriteAllText(Path.Combine(g.Kok, "sonuc.txt"), s); return 0; }
    if (a.Length > 0 && a[0] == "--yalniz-sun") { new Sunucu(Path.Combine(Path.GetDirectoryName(EXE), "oyun"), KAPI); Thread.Sleep(int.Parse(a[1]) * 1000); return 0; }
    if (Paket.Var) { Application.Run(new KurPencere()); return 0; }
    bool ilk; using (var m = new Mutex(true, "LegendFootballSimulator-istemci", out ilk)) {
      if (!ilk) { Tarayici.Ac(Path.GetDirectoryName(EXE)); return 0; }   // zaten açık: aynı pencere düzeninde yeni pencere
      var p = new AcPencere(); Application.Run(p); return 0; }
  }
}

/* Exe'nin sonuna eklenmiş oyun paketi: [exe][zip][8 bayt zip boyu][8 bayt imza] */
static class Paket {
  static readonly byte[] IMZA = Encoding.ASCII.GetBytes("LFSPAKET"); static long boy = -2;
  static long Boy() { if (boy != -2) return boy; using (var f = Ac()) { boy = -1; if (f.Length > 16) { f.Seek(-16, SeekOrigin.End); var b = new byte[16]; f.Read(b, 0, 16); bool es = true; for (int i = 0; i < 8; i++) if (b[8 + i] != IMZA[i]) es = false; if (es) boy = BitConverter.ToInt64(b, 0); } } return boy; }
  static FileStream Ac() { return new FileStream(Uygulama.EXE, FileMode.Open, FileAccess.Read, FileShare.Read); }
  public static bool Var { get { return Boy() > 0; } }
  public static Stream Zip() { var f = Ac(); return new Dilim(f, f.Length - 16 - Boy(), Boy()); }
  public static void ExeYaz(string yol) { using (var f = Ac()) using (var o = File.Create(yol)) { long n = f.Length - (Var ? 16 + Boy() : 0); var b = new byte[65536]; while (n > 0) { int k = f.Read(b, 0, (int)Math.Min(n, b.Length)); if (k <= 0) break; o.Write(b, 0, k); n -= k; } } }
}
class Dilim : Stream {
  readonly Stream s; readonly long bas, boy; long yer; public Dilim(Stream s, long bas, long boy) { this.s = s; this.bas = bas; this.boy = boy; }
  public override bool CanRead { get { return true; } } public override bool CanSeek { get { return true; } } public override bool CanWrite { get { return false; } } public override long Length { get { return boy; } } public override long Position { get { return yer; } set { yer = value; } }
  public override int Read(byte[] b, int o, int n) { n = (int)Math.Min(n, boy - yer); if (n <= 0) return 0; s.Position = bas + yer; int k = s.Read(b, o, n); yer += k; return k; }
  public override long Seek(long o, SeekOrigin k) { yer = k == SeekOrigin.Begin ? o : k == SeekOrigin.Current ? yer + o : boy + o; return yer; }
  public override void Flush() { } public override void SetLength(long v) { throw new NotSupportedException(); } public override void Write(byte[] b, int o, int n) { throw new NotSupportedException(); }
  protected override void Dispose(bool d) { if (d) s.Dispose(); base.Dispose(d); }
}

static class Kurulum {
  public static string Varsayilan { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), @"Programs\" + Uygulama.AD); } }
  /* Yol dışına çıkan ya da mutlak ad kabul edilmez */
  public static string Guvenli(string kok, string ad) { string t = Path.GetFullPath(Path.Combine(kok, ad.Replace('/', '\\'))), k = Path.GetFullPath(kok).TrimEnd('\\') + "\\"; if (!t.StartsWith(k, StringComparison.OrdinalIgnoreCase)) throw new IOException("yol: " + ad); return t; }
  public static void Kur(string kok, bool masa, bool kayit, Action<int, int> ilerle) {
    Directory.CreateDirectory(kok); string liste = Path.Combine(kok, "liste.txt"); if (File.Exists(liste)) File.Delete(liste); string yeni = Path.Combine(kok, "yeni"); if (Directory.Exists(yeni)) Directory.Delete(yeni, true);
    using (var z = new ZipArchive(Paket.Zip(), ZipArchiveMode.Read)) { int i = 0, n = z.Entries.Count; string son = null;
      foreach (var g in z.Entries) { i++; if (g.FullName.EndsWith("/")) continue; if (g.FullName == "liste.txt") { using (var r = new StreamReader(g.Open(), Encoding.UTF8)) son = r.ReadToEnd(); continue; }
        string y = Guvenli(kok, g.FullName), d = Path.GetDirectoryName(y); if (!Directory.Exists(d)) Directory.CreateDirectory(d); using (var a = g.Open()) using (var o = File.Create(y)) a.CopyTo(o); if (ilerle != null && i % 40 == 0) ilerle(i, n); }
      string exe = Path.Combine(kok, Uygulama.AD + ".exe"); Paket.ExeYaz(exe); File.WriteAllText(liste, son, new UTF8Encoding(false));   // liste en son: yarım kurulum tam sayılmaz
      if (kayit) { Kisayol(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), Uygulama.AD + ".lnk"), exe, kok); if (masa) Kisayol(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), Uygulama.AD + ".lnk"), exe, kok);
        using (var k = Registry.CurrentUser.CreateSubKey(Uygulama.ANAHTAR)) { k.SetValue("DisplayName", Uygulama.AD); k.SetValue("DisplayIcon", exe); k.SetValue("Publisher", "Legend Football Simulator"); k.SetValue("InstallLocation", kok); k.SetValue("UninstallString", "\"" + exe + "\" --kaldir"); k.SetValue("EstimatedSize", 300000, RegistryValueKind.DWord); k.SetValue("NoModify", 1, RegistryValueKind.DWord); k.SetValue("NoRepair", 1, RegistryValueKind.DWord); } } }
  }
  static void Kisayol(string yol, string exe, string kok) { Type t = Type.GetTypeFromProgID("WScript.Shell"); object w = Activator.CreateInstance(t), k = t.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, w, new object[] { yol }); Action<string, string> s = (a, v) => k.GetType().InvokeMember(a, BindingFlags.SetProperty, null, k, new object[] { v }); s("TargetPath", exe); s("WorkingDirectory", kok); s("IconLocation", exe + ",0"); k.GetType().InvokeMember("Save", BindingFlags.InvokeMethod, null, k, null); }
  /* Yalnızca kurulumun koyduklarını siler. Kariyer kayıtları sorulmadan silinmez */
  public static int Kaldir() {
    string kok = Path.GetDirectoryName(Uygulama.EXE); if (!File.Exists(Path.Combine(kok, "liste.txt"))) return 1;
    if (MessageBox.Show(Uygulama.S("Oyun bu bilgisayardan kaldırılsın mı?", "Remove the game from this PC?"), Uygulama.AD, MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return 0;
    bool sil = MessageBox.Show(Uygulama.S("Kariyer kayıtların da silinsin mi? Hayır dersen yeniden kurunca kaldığın yerden sürersin.", "Delete your saved careers too? Choose No to keep them for a later install."), Uygulama.AD, MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2) == DialogResult.Yes;
    foreach (var d in sil ? new[] { "oyun", "yeni", "profil" } : new[] { "oyun", "yeni" }) try { string y = Path.Combine(kok, d); if (Directory.Exists(y)) Directory.Delete(y, true); } catch (Exception h) { MessageBox.Show(Uygulama.S("Önce oyunu kapat. ", "Close the game first. ") + h.Message, Uygulama.AD); return 1; }
    foreach (var s in new[] { Environment.SpecialFolder.Programs, Environment.SpecialFolder.DesktopDirectory }) try { File.Delete(Path.Combine(Environment.GetFolderPath(s), Uygulama.AD + ".lnk")); } catch { }
    try { File.Delete(Path.Combine(kok, "liste.txt")); Registry.CurrentUser.DeleteSubKeyTree(Uygulama.ANAHTAR, false); } catch { }
    Process.Start(new ProcessStartInfo("cmd.exe", "/c ping -n 3 127.0.0.1 >nul & del \"" + Uygulama.EXE + "\" & rmdir \"" + kok + "\"") { CreateNoWindow = true, UseShellExecute = false, WorkingDirectory = Path.GetTempPath() });   // rmdir boş değilse dokunmaz
    return 0;
  }
}

/* Depodaki son hâl ile eldeki liste karşılaştırılır. Dosyalar yeni\ klasörüne iner, imzası doğrulanır, hepsi gelince yerine geçer */
class Guncelle {
  public readonly string Kok, Oyun, Yeni; public volatile bool Gec; public int Inen, Toplam; public Guncelle(string kok) { Kok = kok; Oyun = Path.Combine(kok, "oyun"); Yeni = Path.Combine(kok, "yeni"); }
  string ListeYolu { get { return Path.Combine(Kok, "liste.txt"); } }
  static byte[] Al(string u, int ms, string tur) { var r = (HttpWebRequest)WebRequest.Create(u); r.UserAgent = "pc-client"; r.Timeout = ms; r.ReadWriteTimeout = ms; r.AutomaticDecompression = DecompressionMethods.GZip | DecompressionMethods.Deflate; if (tur != null) r.Accept = tur; using (var y = r.GetResponse()) using (var s = y.GetResponseStream()) using (var m = new MemoryStream()) { s.CopyTo(m); return m.ToArray(); } }
  static string Imza(byte[] b) { using (var h = SHA1.Create()) { var k = Encoding.ASCII.GetBytes("blob " + b.Length + "\0"); h.TransformBlock(k, 0, k.Length, null, 0); h.TransformFinalBlock(b, 0, b.Length); return BitConverter.ToString(h.Hash).Replace("-", "").ToLowerInvariant(); } }
  static Dictionary<string, string> Oku(string[] L) { var d = new Dictionary<string, string>(); for (int i = 1; i < L.Length; i++) { int t = L[i].IndexOf('\t'); if (t > 0) d[L[i].Substring(t + 1)] = L[i].Substring(0, t); } return d; }
  public static string Surum(string dosya) { try { var m = Regex.Match(File.ReadAllText(dosya), @"\['(\d+\.\d+\.\d+)'"); return m.Success ? m.Groups[1].Value : ""; } catch { return ""; } }
  void Yerlestir() {   // inmiş ama yerine geçmemiş güncelleme: program arada kapansa da sonraki açılışta tamamlanır
    string hz = Path.Combine(Yeni, "hazir.txt"); if (!File.Exists(hz)) { if (Directory.Exists(Yeni)) Directory.Delete(Yeni, true); return; }
    string metin = File.ReadAllText(hz, Encoding.UTF8); var son = Oku(metin.Split('\n')); string kl = Path.Combine(Yeni, "oyun");
    if (Directory.Exists(kl)) foreach (var f in Directory.GetFiles(kl, "*", SearchOption.AllDirectories)) { string h = Path.Combine(Kok, f.Substring(Yeni.Length + 1)); Directory.CreateDirectory(Path.GetDirectoryName(h)); if (File.Exists(h)) File.Delete(h); File.Move(f, h); }
    foreach (var e in Oku(File.ReadAllText(ListeYolu, Encoding.UTF8).Split('\n'))) if (!son.ContainsKey(e.Key)) { string h = Kurulum.Guvenli(Kok, e.Key); if (File.Exists(h)) File.Delete(h); }
    File.WriteAllText(ListeYolu, metin, new UTF8Encoding(false)); Directory.Delete(Yeni, true);
  }
  public string Calis(Action<string, int> yaz) {
    yaz = yaz ?? delegate { };
    try {
      Yerlestir(); yaz(Uygulama.S("Güncelleme denetleniyor", "Checking for updates"), -1); string[] L = File.ReadAllText(ListeYolu, Encoding.UTF8).Split('\n'); string su = L[0].Trim(), api = "https://api.github.com/repos/" + Uygulama.DEPO, c = Encoding.ASCII.GetString(Al(api + "/commits/main", 7000, "application/vnd.github.sha")).Trim();
      if (c == su) return "guncel"; if (!Regex.IsMatch(c, "^[0-9a-f]{40}$")) return "hata: yanit";
      var js = new JavaScriptSerializer { MaxJsonLength = int.MaxValue }; var d = (Dictionary<string, object>)js.DeserializeObject(Encoding.UTF8.GetString(Al(api + "/git/trees/" + c + "?recursive=1", 30000, null))); if ((bool)d["truncated"]) return "hata: liste eksik";
      var eski = Oku(L); var metin = new StringBuilder(c); var in_ = new List<string[]>(); var adlar = new HashSet<string>();
      foreach (Dictionary<string, object> x in (object[])d["tree"]) { string p = (string)x["path"], s = (string)x["sha"]; if ((string)x["type"] != "blob" || !p.StartsWith("oyun/")) continue; Kurulum.Guvenli(Kok, p); adlar.Add(p); metin.Append('\n').Append(s).Append('\t').Append(p); string e; if (!eski.TryGetValue(p, out e) || e != s) in_.Add(new[] { p, s }); }
      if (!adlar.Contains("oyun/index.html")) return "hata: oyun yok";
      Toplam = in_.Count; string ham = "https://raw.githubusercontent.com/" + Uygulama.DEPO + "/" + c + "/"; int sira = -1; string hata = null; var T = new List<Thread>();
      for (int n = 0; n < 12; n++) { var t = new Thread(() => { int i; while (hata == null && !Gec && (i = Interlocked.Increment(ref sira)) < in_.Count) { byte[] b = null; string p = in_[i][0];
            for (int k = 0; k < 5 && !Gec; k++) { try { b = Al((k % 2 == 0 ? Uygulama.SITE : ham) + p + (k % 2 == 0 ? "?s=" + in_[i][1].Substring(0, 10) : ""), 25000, null); if (Imza(b) == in_[i][1]) break; } catch (Exception h) { Debug.WriteLine(h.Message); } b = null; if (k > 0) Thread.Sleep(600 * k); }   // site henüz yenilenmediyse depodan
            if (b == null) { if (!Gec) hata = p; return; } string y = Kurulum.Guvenli(Yeni, p); Directory.CreateDirectory(Path.GetDirectoryName(y)); File.WriteAllBytes(y, b); Interlocked.Increment(ref Inen); } }); t.IsBackground = true; t.Start(); T.Add(t); }
      while (T.Exists(t => t.IsAlive)) { Thread.Sleep(120); yaz(Uygulama.S("Yeni sürüm indiriliyor", "Downloading the new version"), Toplam == 0 ? 100 : Inen * 100 / Toplam); }
      if (Gec) return "gecildi"; if (hata != null) return "hata: " + hata; yaz(Uygulama.S("Yerine konuyor", "Installing"), 100);
      Directory.CreateDirectory(Yeni); File.WriteAllText(Path.Combine(Yeni, "hazir.txt"), metin.ToString(), new UTF8Encoding(false)); Yerlestir(); return "guncellendi " + Surum(Path.Combine(Oyun, "surum.js")) + " " + Toplam;
    } catch (Exception h) { return "hata: " + h.Message; }
  }
}

/* Yalnız bu bilgisayara açık, yalnız okuyan dosya sunucusu */
class Sunucu {
  readonly string kok; readonly TcpListener d; static readonly Dictionary<string, string> TUR = new Dictionary<string, string> { { ".html", "text/html; charset=utf-8" }, { ".js", "text/javascript; charset=utf-8" }, { ".css", "text/css; charset=utf-8" }, { ".json", "application/json" }, { ".webmanifest", "application/manifest+json" }, { ".webp", "image/webp" }, { ".png", "image/png" }, { ".jpg", "image/jpeg" }, { ".svg", "image/svg+xml" }, { ".mp3", "audio/mpeg" }, { ".ogg", "audio/ogg" }, { ".wav", "audio/wav" }, { ".m4a", "audio/mp4" }, { ".woff2", "font/woff2" }, { ".glb", "model/gltf-binary" }, { ".wasm", "application/wasm" } };
  public Sunucu(string kok, int kapi) { this.kok = kok; d = new TcpListener(IPAddress.Loopback, kapi); d.ExclusiveAddressUse = true; d.Start(64); new Thread(() => { while (true) { TcpClient c; try { c = d.AcceptTcpClient(); } catch { return; } var t = new Thread(() => { using (c) try { Yanit(c); } catch { } }); t.IsBackground = true; t.Start(); } }) { IsBackground = true }.Start(); }
  void Yanit(TcpClient c) {
    c.NoDelay = true; c.ReceiveTimeout = 30000; c.SendTimeout = 30000; var s = new BufferedStream(c.GetStream(), 65536);
    while (true) { string ilk = Satir(s), aralik = null, ev = null; if (string.IsNullOrEmpty(ilk)) return; string h; while (!string.IsNullOrEmpty(h = Satir(s))) { if (h.StartsWith("Range:", StringComparison.OrdinalIgnoreCase)) aralik = h.Substring(6).Trim(); if (h.StartsWith("Host:", StringComparison.OrdinalIgnoreCase)) ev = h.Substring(5).Trim(); }
      string[] q = ilk.Split(' '); bool bas = q[0] == "HEAD"; if (q.Length < 2 || q[0] != "GET" && !bas || ev != "127.0.0.1:" + Uygulama.KAPI) { Bas(s, "403 Forbidden", "text/plain", 0, null); s.Flush(); return; }
      string yol = Uri.UnescapeDataString(q[1].Split('?', '#')[0]).TrimStart('/'); if (yol == "") yol = "index.html"; string f = null; try { f = Kurulum.Guvenli(kok, yol); } catch { }
      if (f == null || !File.Exists(f)) { Bas(s, "404 Not Found", "text/plain", 0, null); s.Flush(); continue; }
      string tur; if (!TUR.TryGetValue(Path.GetExtension(f).ToLowerInvariant(), out tur)) tur = "application/octet-stream";
      using (var o = new FileStream(f, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete)) { long a = 0, b = o.Length - 1; var m = Regex.Match(aralik ?? "", @"^bytes=(\d+)-(\d*)$"); bool kis = m.Success && long.Parse(m.Groups[1].Value) <= b; if (kis) { a = long.Parse(m.Groups[1].Value); if (m.Groups[2].Value != "") b = Math.Min(b, long.Parse(m.Groups[2].Value)); }
        Bas(s, kis ? "206 Partial Content" : "200 OK", tur, b - a + 1, kis ? "bytes " + a + "-" + b + "/" + o.Length : null); if (!bas) { o.Position = a; long n = b - a + 1; var t = new byte[65536]; while (n > 0) { int k = o.Read(t, 0, (int)Math.Min(n, t.Length)); if (k <= 0) return; s.Write(t, 0, k); n -= k; } } s.Flush(); } } }
  static void Bas(Stream s, string durum, string tur, long boy, string aralik) { var b = Encoding.ASCII.GetBytes("HTTP/1.1 " + durum + "\r\nContent-Type: " + tur + "\r\nContent-Length: " + boy + "\r\nAccept-Ranges: bytes\r\nCache-Control: no-cache\r\nX-Content-Type-Options: nosniff\r\n" + (aralik == null ? "" : "Content-Range: " + aralik + "\r\n") + "\r\n"); s.Write(b, 0, b.Length); }
  static string Satir(Stream s) { var b = new StringBuilder(); int k; while ((k = s.ReadByte()) >= 0) { if (k == '\n') return b.ToString().TrimEnd('\r'); if (b.Length > 16000) return null; b.Append((char)k); } return null; }
}

static class Tarayici {
  delegate bool Gez(IntPtr h, IntPtr l); [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool EnumWindows(Gez g, IntPtr l); [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h); [System.Runtime.InteropServices.DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out int p); [System.Runtime.InteropServices.DllImport("user32.dll", CharSet = System.Runtime.InteropServices.CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder b, int n);
  static bool PencereVar(int pid) { bool v = false; EnumWindows((h, l) => { int p; GetWindowThreadProcessId(h, out p); if (p == pid && IsWindowVisible(h)) { var b = new StringBuilder(64); GetClassName(h, b, 64); if (b.ToString().StartsWith("Chrome_WidgetWin")) { v = true; return false; } } return true; }, IntPtr.Zero); return v; }
  /* Edge son penceresi kapanınca da arkada kalabiliyor. Yalnız bu oyunun klasörünü kullanan tarayıcı kapatılır, kullanıcının kendi tarayıcısına dokunulmaz */
  static List<int> Surecler(string kok) { var L = new List<int>(); string pr = Path.Combine(kok, "profil"); try { using (var q = new ManagementObjectSearcher("SELECT ProcessId, CommandLine FROM Win32_Process WHERE Name='msedge.exe' OR Name='chrome.exe'")) foreach (ManagementObject o in q.Get()) { string c = o["CommandLine"] as string; if (c != null && c.IndexOf("--user-data-dir=\"" + pr + "\"", StringComparison.OrdinalIgnoreCase) >= 0 && !c.Contains("--type=")) L.Add(Convert.ToInt32(o["ProcessId"])); } } catch { } return L; }
  public static void Temizle(string kok) { foreach (int p in Surecler(kok)) try { using (var s = Process.GetProcessById(p)) { s.Kill(); s.WaitForExit(4000); } } catch { } }
  /* Pencere kapanana kadar bekler. Edge açılırken işi başka bir sürece devredebilir, o yüzden başlatılan sürece değil oyunun profilini kullananlara bakılır. Pencere kapandıktan sonra kayıtların diske yazılması için birkaç saniye tanınır */
  public static void Bekle(string kok) { int yok = 0; bool gor = false; var bas = DateTime.Now; var L = new List<int>(); while (true) { Thread.Sleep(500); if (L.Exists(PencereVar)) { gor = true; yok = 0; continue; } L = Surecler(kok); if (L.Exists(PencereVar)) { gor = true; yok = 0; continue; } if (gor ? ++yok > 8 : (DateTime.Now - bas).TotalSeconds > 45) break; } Temizle(kok); }
  static string Bul() { foreach (var ad in new[] { "msedge.exe", "chrome.exe" }) { foreach (var k in new[] { Registry.CurrentUser, Registry.LocalMachine }) using (var a = k.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\" + ad)) { var y = a == null ? null : a.GetValue(null) as string; if (y != null && File.Exists(y.Trim('"'))) return y.Trim('"'); } foreach (var o in new[] { "ProgramFiles(x86)", "ProgramFiles" }) { string y = Path.Combine(Environment.GetEnvironmentVariable(o) ?? "", ad[0] == 'm' ? @"Microsoft\Edge\Application\msedge.exe" : @"Google\Chrome\Application\chrome.exe"); if (File.Exists(y)) return y; } } return null; }
  public static Process Ac(string kok) { string u = "http://127.0.0.1:" + Uygulama.KAPI + "/", t = Bul(); if (t == null) { Process.Start(u); return null; } return Process.Start(new ProcessStartInfo(t, "--app=" + u + " --user-data-dir=\"" + Path.Combine(kok, "profil") + "\" --start-maximized --no-first-run --no-default-browser-check --disable-background-mode --disable-sync --autoplay-policy=no-user-gesture-required") { UseShellExecute = false }); }
}

/* Ortak görünüş: oyunun açılış karesi, üstünde ad, altta durum ve çubuk */
class Pencere : Form {
  protected float O; protected string durum = ""; protected int yuzde = -1; readonly Image resim; int dalga; readonly System.Windows.Forms.Timer sayac = new System.Windows.Forms.Timer { Interval = 40 };
  protected static readonly Color ZEMIN = Color.FromArgb(7, 17, 13), SARI = Color.FromArgb(255, 216, 77), YAZI = Color.FromArgb(244, 247, 245), SOLUK = Color.FromArgb(190, 205, 196);
  [System.Runtime.InteropServices.DllImport("user32.dll")] static extern int SendMessage(IntPtr h, int m, int w, int l); [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool ReleaseCapture();
  public Pencere(int h) {
    using (var g = CreateGraphics()) O = g.DpiX / 96f; Text = Uygulama.AD; FormBorderStyle = FormBorderStyle.None; StartPosition = FormStartPosition.CenterScreen; BackColor = ZEMIN; ClientSize = new Size(P(720), P(h)); DoubleBuffered = true; Icon = Icon.ExtractAssociatedIcon(Uygulama.EXE); resim = Image.FromStream(Assembly.GetExecutingAssembly().GetManifestResourceStream("acilis.jpg"));
    sayac.Tick += delegate { dalga += 4; if (yuzde < 0 && durum != "") Invalidate(); }; sayac.Start(); MouseDown += delegate { ReleaseCapture(); SendMessage(Handle, 0xA1, 2, 0); };
    var kap = new Label { Text = "✕", AutoSize = false, TextAlign = ContentAlignment.MiddleCenter, Size = new Size(P(40), P(36)), Location = new Point(ClientSize.Width - P(44), P(6)), BackColor = Color.Transparent, ForeColor = YAZI, Font = F(12, false), Cursor = Cursors.Hand }; kap.Click += delegate { Close(); }; Controls.Add(kap);
  }
  protected int P(float x) { return (int)Math.Round(x * O); }
  protected Font F(float px, bool dar) { return new Font(dar ? "Bahnschrift SemiBold Condensed" : "Segoe UI", px * O, FontStyle.Regular, GraphicsUnit.Pixel); }
  protected Button Dugme(string y, int x, int ust, int en, bool ana) { var b = new Button { Text = y, FlatStyle = FlatStyle.Flat, Bounds = new Rectangle(P(x), P(ust), P(en), P(44)), BackColor = ana ? SARI : Color.FromArgb(28, 46, 38), ForeColor = ana ? Color.FromArgb(16, 24, 20) : YAZI, Font = F(ana ? 17 : 15, false), Cursor = Cursors.Hand }; b.FlatAppearance.BorderSize = 0; Controls.Add(b); return b; }
  protected override void OnPaint(PaintEventArgs e) {
    var g = e.Graphics; g.InterpolationMode = InterpolationMode.HighQualityBicubic; g.SmoothingMode = SmoothingMode.AntiAlias; g.TextRenderingHint = TextRenderingHint.AntiAliasGridFit; int w = ClientSize.Width, rh = P(360); g.DrawImage(resim, new Rectangle(0, 0, w, rh), new Rectangle(0, 0, resim.Width, resim.Height), GraphicsUnit.Pixel);
    using (var k = new LinearGradientBrush(new Rectangle(0, P(120), w, P(194)), Color.Transparent, ZEMIN, 90f)) g.FillRectangle(k, 0, P(121), w, P(192)); using (var z = new SolidBrush(ZEMIN)) g.FillRectangle(z, 0, P(312), w, ClientSize.Height);
    using (var f = F(60, true)) using (var b = new SolidBrush(YAZI)) g.DrawString("LEGEND", f, b, P(24), P(212)); using (var f = F(25, true)) using (var b = new SolidBrush(SARI)) g.DrawString("FOOTBALL SIMULATOR", f, b, P(28), P(276));
    if (durum == "") return; using (var f = F(15, false)) using (var b = new SolidBrush(SOLUK)) g.DrawString(durum + (yuzde >= 0 ? "  %" + yuzde : ""), f, b, P(28), P(322));
    using (var b = new SolidBrush(Color.FromArgb(40, 62, 52))) g.FillRectangle(b, P(30), P(352), w - P(60), P(4)); int en = w - P(60); using (var b = new SolidBrush(SARI)) if (yuzde >= 0) g.FillRectangle(b, P(30), P(352), en * yuzde / 100, P(4)); else { int x = P(dalga) % (en + P(140)) - P(140); g.SetClip(new Rectangle(P(30), P(352), en, P(4))); g.FillRectangle(b, P(30) + x, P(352), P(140), P(4)); }
  }
  protected void Yaz(string d, int y) { if (IsDisposed || !IsHandleCreated) return; try { BeginInvoke((Action)(() => { durum = d; yuzde = y; Invalidate(); })); } catch (InvalidOperationException) { } }
}

class AcPencere : Pencere {
  Guncelle g; Process t; public AcPencere() : base(400) {
    string kok = Path.GetDirectoryName(Uygulama.EXE); g = new Guncelle(kok); var gec = Dugme(Uygulama.S("Güncellemeden aç", "Open without updating"), 500, 300, 190, false); gec.Height = P(36); gec.Visible = false; gec.Click += delegate { g.Gec = true; gec.Enabled = false; }; durum = Uygulama.S("Açılıyor", "Opening");
    FormClosing += delegate { g.Gec = true; };
    Shown += delegate { new Thread(() => {
      if (!File.Exists(Path.Combine(kok, "liste.txt"))) { Son(Uygulama.S("Oyun dosyaları eksik. Kurulum dosyasını yeniden çalıştır.", "Game files are missing. Run the installer again.")); return; }
      string s = g.Calis((d, y) => { Yaz(d, y); if (y >= 0 && y < 100) try { BeginInvoke((Action)(() => gec.Visible = true)); } catch (InvalidOperationException) { } }); try { File.WriteAllText(Path.Combine(kok, "son-guncelleme.txt"), DateTime.Now.ToString("s") + " " + s); } catch (IOException) { }
      if (IsDisposed) return; if (s.StartsWith("hata")) { Yaz(Uygulama.S("Güncellenemedi, eldeki sürüm açılıyor", "Could not update, opening the current version"), 100); Thread.Sleep(1100); } else Yaz(Uygulama.S("Oyun açılıyor", "Starting the game") + "  " + Guncelle.Surum(Path.Combine(g.Oyun, "surum.js")), -1);
      try { new Sunucu(g.Oyun, Uygulama.KAPI); } catch (SocketException) { Son(Uygulama.S("Oyun başlatılamadı: bağlantı kapısı başka bir programda. Bilgisayarı yeniden başlatıp dene.", "Could not start: the port is used by another program. Restart the PC and try again.")); return; }
      try { Tarayici.Temizle(kok); t = Tarayici.Ac(kok); } catch (Exception h) { Son(h.Message); return; } Thread.Sleep(1800); try { BeginInvoke((Action)(() => { Hide(); ShowInTaskbar = false; })); } catch (InvalidOperationException) { }
      if (t != null) { Tarayici.Bekle(kok); Environment.Exit(0); } }) { IsBackground = true }.Start(); };   // oyun penceresi kapanınca istemci de biter
  }
  void Son(string m) { BeginInvoke((Action)(() => { MessageBox.Show(this, m, Uygulama.AD); Environment.Exit(1); })); }
}

class KurPencere : Pencere {
  string yer = Kurulum.Varsayilan; bool suruyor; public KurPencere() : base(470) {
    using (var k = Registry.CurrentUser.OpenSubKey(Uygulama.ANAHTAR)) { var v = k == null ? null : k.GetValue("InstallLocation") as string; if (!string.IsNullOrEmpty(v)) yer = v; }   // yeniden kurulum aynı yere
    var yl = new Label { Text = yer, AutoEllipsis = true, Bounds = new Rectangle(P(28), P(326), P(540), P(24)), BackColor = ZEMIN, ForeColor = SOLUK, Font = F(14, false) }; Controls.Add(yl);
    var dg = new LinkLabel { Text = Uygulama.S("Klasörü değiştir", "Change folder"), Bounds = new Rectangle(P(572), P(326), P(124), P(24)), BackColor = ZEMIN, LinkColor = SARI, ActiveLinkColor = YAZI, TextAlign = ContentAlignment.TopRight, Font = F(14, false) }; Controls.Add(dg);
    var ms = new CheckBox { Text = Uygulama.S("Masaüstüne kısayol koy", "Add a desktop shortcut"), Checked = true, Bounds = new Rectangle(P(30), P(396), P(300), P(28)), BackColor = ZEMIN, ForeColor = YAZI, Font = F(15, false) }; Controls.Add(ms);
    var kur = Dugme(Uygulama.S("Kur", "Install"), 512, 388, 180, true);
    dg.Click += delegate { using (var f = new FolderBrowserDialog { Description = Uygulama.S("Oyun nereye kurulsun?", "Where should the game go?") }) if (f.ShowDialog(this) == DialogResult.OK) { yer = Path.GetFileName(f.SelectedPath.TrimEnd('\\')) == Uygulama.AD ? f.SelectedPath : Path.Combine(f.SelectedPath, Uygulama.AD); yl.Text = yer; } };
    FormClosing += (o, e) => { if (suruyor) e.Cancel = true; };
    bool bitti = false; kur.Click += delegate { if (bitti) { Process.Start(new ProcessStartInfo(Path.Combine(yer, Uygulama.AD + ".exe")) { WorkingDirectory = yer }); Close(); return; } suruyor = true; kur.Enabled = dg.Visible = ms.Enabled = yl.Visible = false; bool m = ms.Checked; Yaz(Uygulama.S("Kuruluyor", "Installing"), 0);
      new Thread(() => { string h = null; try { Kurulum.Kur(yer, m, true, (i, n) => Yaz(Uygulama.S("Kuruluyor", "Installing"), i * 100 / n)); } catch (Exception x) { h = x.Message; } suruyor = false; BeginInvoke((Action)(() => { kur.Enabled = true; if (h == null) { bitti = true; ms.Visible = false; kur.Text = Uygulama.S("Oyunu aç", "Play"); durum = Uygulama.S("Kuruldu", "Installed"); yuzde = 100; Invalidate(); } else { durum = ""; yl.Visible = dg.Visible = ms.Enabled = true; Invalidate(); MessageBox.Show(this, Uygulama.S("Kurulamadı. Oyun açıksa kapatıp yeniden dene.\n", "Could not install. Close the game if it is open and try again.\n") + h, Uygulama.AD); } })); }) { IsBackground = true }.Start(); };
  }
}
