# WorkOS - assistant Windows (lance par l'app, reste ouvert en arriere-plan).
# Pourquoi un script PowerShell : Electron ne sait pas lire la fenetre active des autres
# programmes, ni ramener une fenetre au premier plan, ni lire le morceau en cours.
# Protocole : l'app envoie une ligne "ID commande arguments" sur l'entree standard,
# le script repond une ligne JSON {"id":ID,"r":...} sur la sortie standard.
# Commandes : fg, list, focus HWND, close HWND, min HWND, media play|next|prev, nowplaying, ping,
#             barre-etat, barre-definir N, barre-cacher, barre-montrer

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::InputEncoding = [System.Text.Encoding]::UTF8

Add-Type -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;

public static class WosFen {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern int GetWindowTextLength(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr h);
  [DllImport("shell32.dll")] static extern int SHQueryUserNotificationState(out int etat);
  [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h, uint cmd);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c);
  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr apres, int x, int y, int cx, int cy, uint f);
  [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool BringWindowToTop(IntPtr h);
  [DllImport("user32.dll")] static extern bool AttachThreadInput(uint a, uint b, bool f);
  [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr h, uint f);
  [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr m, ref MONITORINFO mi);
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int s);
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint acc, bool inh, uint pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32.dll", CharSet=CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, int f, StringBuilder s, ref int n);

  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] public struct MONITORINFO { public int cbSize; public RECT rcMonitor; public RECT rcWork; public uint dwFlags; }

  public class Info { public long hwnd; public uint pid; public string exe; public string chemin; public string titre; public bool pleinEcran; public bool reduit; }

  public static string Chemin(uint pid) {
    IntPtr h = OpenProcess(0x1000, false, pid);
    if (h == IntPtr.Zero) return "";
    try { var sb = new StringBuilder(1024); int n = sb.Capacity; return QueryFullProcessImageName(h, 0, sb, ref n) ? sb.ToString() : ""; }
    finally { CloseHandle(h); }
  }

  static string Titre(IntPtr h) { int n = GetWindowTextLength(h); if (n <= 0) return ""; var sb = new StringBuilder(n + 1); GetWindowText(h, sb, sb.Capacity); return sb.ToString(); }

  static bool PleinEcran(IntPtr h) {
    RECT r; if (!GetWindowRect(h, out r)) return false;
    var mi = new MONITORINFO(); mi.cbSize = Marshal.SizeOf(typeof(MONITORINFO));
    if (!GetMonitorInfo(MonitorFromWindow(h, 2), ref mi)) return false;
    // true fullscreen (video, game): the window covers the whole screen (1-2 px of rounding allowed)
    bool couvre = Math.Abs(r.L - mi.rcMonitor.L) <= 2 && Math.Abs(r.T - mi.rcMonitor.T) <= 2 && Math.Abs(r.R - mi.rcMonitor.R) <= 2 && Math.Abs(r.B - mi.rcMonitor.B) <= 2;
    if (!couvre) return false;
    if (!IsZoomed(h)) return true;
    // A maximized window can also cover the screen (taskbar hidden by WorkOS). Chrome keeps the maximized
    // state while a video is fullscreen: ask Windows, like its own taskbar does (2 = busy/fullscreen app,
    // 3 = D3D fullscreen, 4 = presentation mode).
    // Chromium (Chrome, Edge, Brave) removes the title bar and resize border of a fullscreen window:
    // a maximized window keeps them.
    int st = GetWindowLong(h, -16);
    if ((st & 0x00C00000) != 0x00C00000 && (st & 0x00040000) == 0) return true;
    int etat; if (SHQueryUserNotificationState(out etat) == 0 && (etat == 3 || etat == 4)) return true;
    return false;
  }

  public static Info Decrire(IntPtr h) {
    if (h == IntPtr.Zero) return null;
    uint pid; GetWindowThreadProcessId(h, out pid);
    string c = Chemin(pid);
    var i = new Info();
    i.hwnd = h.ToInt64(); i.pid = pid; i.chemin = c; i.exe = System.IO.Path.GetFileName(c); i.titre = Titre(h);
    i.pleinEcran = PleinEcran(h); i.reduit = IsIconic(h);
    return i;
  }

  public static Info Active() { return Decrire(GetForegroundWindow()); }

  public static List<Info> Lister() {
    var res = new List<Info>();
    EnumWindows((h, l) => {
      if (!IsWindowVisible(h)) return true;
      if (GetWindow(h, 4) != IntPtr.Zero) return true;            // fenetre possedee (boite de dialogue)
      int ex = GetWindowLong(h, -20);
      if ((ex & 0x80) != 0) return true;                          // WS_EX_TOOLWINDOW
      int cloak; if (DwmGetWindowAttribute(h, 14, out cloak, 4) == 0 && cloak != 0) return true;
      if (GetWindowTextLength(h) == 0) return true;
      res.Add(Decrire(h));
      return true;
    }, IntPtr.Zero);
    return res;
  }

  // Night mode like Windows Night light: color temperature through the GPU gamma ramp, on every screen
  // (taskbar, WorkOS bar and every app included). r, g, b are multipliers (1 1 1 = normal colors).
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public struct DISPLAY_DEVICE {
    public int cb;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string DeviceName;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceString;
    public int StateFlags;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceID;
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceKey;
  }
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool EnumDisplayDevices(string dev, uint i, ref DISPLAY_DEVICE d, uint f);
  [DllImport("gdi32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateDC(string drv, string dev, string o, IntPtr dm);
  [DllImport("gdi32.dll")] static extern bool DeleteDC(IntPtr h);
  [DllImport("gdi32.dll")] static extern bool SetDeviceGammaRamp(IntPtr h, ushort[] ramp);
  public static int Gamma(double r, double g, double b) {
    ushort[] ramp = new ushort[768];
    for (int i = 0; i < 256; i++) {
      ramp[i] = (ushort)Math.Min(65535, (int)(i * 257 * r));
      ramp[256 + i] = (ushort)Math.Min(65535, (int)(i * 257 * g));
      ramp[512 + i] = (ushort)Math.Min(65535, (int)(i * 257 * b));
    }
    int ok = 0;
    DISPLAY_DEVICE d = new DISPLAY_DEVICE();
    d.cb = Marshal.SizeOf(d);
    for (uint n = 0; EnumDisplayDevices(null, n, ref d, 0); n++) {
      if ((d.StateFlags & 1) != 0) {
        IntPtr dc = CreateDC(null, d.DeviceName, null, IntPtr.Zero);
        if (dc != IntPtr.Zero) {
          if (SetDeviceGammaRamp(dc, ramp)) ok++;
          DeleteDC(dc);
        }
      }
      d.cb = Marshal.SizeOf(d);
    }
    return ok;
  }

  // Side by side: place a window (physical screen pixels), restoring it first if maximized or minimized.
  public static bool Placer(long hw, int x, int y, int w, int hh) {
    IntPtr h = new IntPtr(hw);
    SetThreadDpiAwarenessContext(new IntPtr(-4)); // per-monitor v2: same pixels as the screen
    ShowWindow(h, 9);
    return SetWindowPos(h, IntPtr.Zero, x, y, w, hh, 0x0014); // SWP_NOZORDER | SWP_NOACTIVATE
  }

  public static bool Focus(long hw) {
    IntPtr h = new IntPtr(hw);
    if (IsIconic(h)) ShowWindow(h, 9);
    IntPtr fg = GetForegroundWindow();
    uint p; uint t1 = GetWindowThreadProcessId(fg, out p); uint t2 = GetCurrentThreadId();
    // astuce : simuler la touche Alt pour avoir le droit de changer le premier plan
    keybd_event(0x12, 0, 0, UIntPtr.Zero); keybd_event(0x12, 0, 2, UIntPtr.Zero);
    AttachThreadInput(t2, t1, true);
    bool ok = SetForegroundWindow(h); BringWindowToTop(h);
    AttachThreadInput(t2, t1, false);
    return ok;
  }

  // --- Barre des taches de Windows (cachee pendant que WorkOS tourne, remise a la fermeture) ---
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern IntPtr FindWindow(string c, string w);
  [DllImport("user32.dll", CharSet=CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr p, IntPtr apres, string c, string w);
  [DllImport("shell32.dll")] static extern UIntPtr SHAppBarMessage(uint msg, ref APPBARDATA d);
  [StructLayout(LayoutKind.Sequential)] public struct APPBARDATA { public int cbSize; public IntPtr hWnd; public uint uCallbackMessage; public uint uEdge; public RECT rc; public IntPtr lParam; }

  // Fond d ecran de Windows (visible dans l affichage des taches Win+Tab) : lu puis remplace par celui de WorkOS, remis a la fermeture
  [DllImport("user32.dll", CharSet=CharSet.Unicode, EntryPoint="SystemParametersInfoW")] static extern bool SpiLire(uint a, uint b, StringBuilder c, uint d);
  [DllImport("user32.dll", CharSet=CharSet.Unicode, EntryPoint="SystemParametersInfoW")] static extern bool SpiEcrire(uint a, uint b, string c, uint d);
  public static string FondLire() { var sb = new StringBuilder(1024); SpiLire(0x73, 1024, sb, 0); return sb.ToString(); }
  public static bool FondDefinir(string chemin) { return SpiEcrire(0x14, 0, chemin, 3); }

  // Barre WorkOS verrouillee : on reserve sa place en bas de l ecran (AppBar), les fenetres agrandies s arretent au-dessus
  [DllImport("user32.dll")] static extern int GetSystemMetrics(int i);
  public static bool AppBarPoser(long hwnd, int hauteur) {
    var d = new APPBARDATA(); d.cbSize = Marshal.SizeOf(typeof(APPBARDATA)); d.hWnd = new IntPtr(hwnd); d.uCallbackMessage = 0x8000 + 77;
    SHAppBarMessage(0, ref d);
    int cx = GetSystemMetrics(0), cy = GetSystemMetrics(1);
    d.uEdge = 3; d.rc.L = 0; d.rc.R = cx; d.rc.T = cy - hauteur; d.rc.B = cy;
    SHAppBarMessage(2, ref d);
    d.rc.T = d.rc.B - hauteur;
    SHAppBarMessage(3, ref d);
    return true;
  }
  public static bool AppBarRetirer(long hwnd) {
    var d = new APPBARDATA(); d.cbSize = Marshal.SizeOf(typeof(APPBARDATA)); d.hWnd = new IntPtr(hwnd);
    SHAppBarMessage(1, ref d);
    return true;
  }

  // Moniteur du PC : processeur et memoire par appli (processus regroupes par nom)
  public class Proc { public string nom; public string desc; public int nb; public double cpu; public long ram; }
  static Dictionary<int, TimeSpan> cpuAvant = new Dictionary<int, TimeSpan>();
  static DateTime tAvant = DateTime.MinValue;
  static Dictionary<string, string> descriptions = new Dictionary<string, string>();
  public static List<Proc> Processus() {
    var maintenant = DateTime.UtcNow;
    double ecoule = tAvant == DateTime.MinValue ? 0 : (maintenant - tAvant).TotalMilliseconds;
    var nouveau = new Dictionary<int, TimeSpan>();
    var groupes = new Dictionary<string, Proc>();
    int coeurs = Environment.ProcessorCount;
    foreach (var p in System.Diagnostics.Process.GetProcesses()) {
      try {
        TimeSpan t = TimeSpan.Zero; try { t = p.TotalProcessorTime; } catch { }
        nouveau[p.Id] = t;
        double cpu = 0; TimeSpan av;
        if (ecoule > 0 && t > TimeSpan.Zero && cpuAvant.TryGetValue(p.Id, out av)) cpu = (t - av).TotalMilliseconds / ecoule / coeurs * 100;
        Proc g;
        if (!groupes.TryGetValue(p.ProcessName, out g)) {
          string d;
          if (!descriptions.TryGetValue(p.ProcessName, out d)) { d = ""; try { d = p.MainModule.FileVersionInfo.FileDescription ?? ""; } catch { } descriptions[p.ProcessName] = d; }
          g = new Proc(); g.nom = p.ProcessName; g.desc = d; groupes[p.ProcessName] = g;
        }
        g.nb++; g.cpu += Math.Max(0, cpu); g.ram += p.WorkingSet64;
      } catch { } finally { p.Dispose(); }
    }
    cpuAvant = nouveau; tAvant = maintenant;
    var l = new List<Proc>(groupes.Values);
    l.Sort((x, y) => y.ram.CompareTo(x.ram));
    return l.GetRange(0, Math.Min(60, l.Count));
  }

  public static int EtatBarre() {
    var d = new APPBARDATA(); d.cbSize = Marshal.SizeOf(typeof(APPBARDATA));
    return (int)SHAppBarMessage(4, ref d).ToUInt32(); // ABM_GETSTATE : 1 = masquage auto
  }
  public static void DefinirEtatBarre(int etat) {
    var d = new APPBARDATA(); d.cbSize = Marshal.SizeOf(typeof(APPBARDATA));
    d.hWnd = FindWindow("Shell_TrayWnd", null); d.lParam = new IntPtr(etat);
    SHAppBarMessage(10, ref d); // ABM_SETSTATE
  }
  public static bool AfficherBarre(bool visible) {
    IntPtr p = FindWindow("Shell_TrayWnd", null);
    if (p == IntPtr.Zero) return false; // pas de barre (mode kiosque)
    ShowWindow(p, visible ? 5 : 0);
    IntPtr s = IntPtr.Zero;
    while ((s = FindWindowEx(IntPtr.Zero, s, "Shell_SecondaryTrayWnd", null)) != IntPtr.Zero) ShowWindow(s, visible ? 5 : 0);
    return true;
  }

  public static void Fermer(long hw) { PostMessage(new IntPtr(hw), 0x0010, IntPtr.Zero, IntPtr.Zero); }

  // --- Volume du son (API audio de Windows, sans programme externe) ---
  [Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown), ComImport]
  interface IAudioEndpointVolume {
    int RegisterControlChangeNotify(IntPtr p); int UnregisterControlChangeNotify(IntPtr p); int GetChannelCount(out uint n);
    int SetMasterVolumeLevel(float db, ref Guid g); int SetMasterVolumeLevelScalar(float v, ref Guid g);
    int GetMasterVolumeLevel(out float db); int GetMasterVolumeLevelScalar(out float v);
    int SetChannelVolumeLevel(uint c, float db, ref Guid g); int SetChannelVolumeLevelScalar(uint c, float v, ref Guid g);
    int GetChannelVolumeLevel(uint c, out float db); int GetChannelVolumeLevelScalar(uint c, out float v);
    int SetMute([MarshalAs(UnmanagedType.Bool)] bool m, ref Guid g); int GetMute([MarshalAs(UnmanagedType.Bool)] out bool m);
  }
  [Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown), ComImport]
  interface IMMDevice { int Activate(ref Guid id, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o); }
  [Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown), ComImport]
  interface IMMDeviceEnumerator { int EnumAudioEndpoints(int f, int s, out IntPtr d); int GetDefaultAudioEndpoint(int flow, int role, out IMMDevice d); }
  [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumerator { }

  static IAudioEndpointVolume Audio() {
    var en = (IMMDeviceEnumerator)(new MMDeviceEnumerator());
    IMMDevice dev; en.GetDefaultAudioEndpoint(0, 1, out dev);
    Guid iid = typeof(IAudioEndpointVolume).GUID; object o;
    dev.Activate(ref iid, 23, IntPtr.Zero, out o);
    return (IAudioEndpointVolume)o;
  }
  public static float Volume() { float v; Audio().GetMasterVolumeLevelScalar(out v); return v; }
  public static bool Muet() { bool m; Audio().GetMute(out m); return m; }
  public static void DefinirVolume(float v) { Guid g = Guid.Empty; Audio().SetMasterVolumeLevelScalar(Math.Max(0f, Math.Min(1f, v)), ref g); }
  public static void DefinirMuet(bool m) { Guid g = Guid.Empty; Audio().SetMute(m, ref g); }
  public static void Reduire(long hw) { ShowWindow(new IntPtr(hw), 6); }
  public static void Touche(byte vk) { keybd_event(vk, 0, 1, UIntPtr.Zero); keybd_event(vk, 0, 3, UIntPtr.Zero); }
}
'@

# --- Morceau en cours (controles media de Windows) ---
$script:smtc = $null
function Initialiser-Smtc {
  try {
    Add-Type -AssemblyName System.Runtime.WindowsRuntime
    $script:asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
    [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime] | Out-Null
    $script:smtc = Attendre ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
  } catch { $script:smtc = $null }
}
function Attendre($op, $type) {
  $t = $script:asTask.MakeGenericMethod($type).Invoke($null, @($op))
  if (-not $t.Wait(1500)) { return $null }
  return $t.Result
}
# Address bar of a browser window (Chrome, Edge, Brave, Firefox) through UI Automation: first text field = URL.
# Used to measure time spent per website, even outside WorkOS.
function UrlNavigateur([long]$hw) {
  if ($null -eq $script:uia) {
    try { Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes; $script:uia = $true } catch { $script:uia = $false }
  }
  if (-not $script:uia) { return $null }
  $el = [System.Windows.Automation.AutomationElement]::FromHandle([IntPtr]$hw)
  if ($null -eq $el) { return $null }
  $cond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Edit)
  $e = $el.FindFirst([System.Windows.Automation.TreeScope]::Descendants, $cond)
  if ($null -eq $e) { return $null }
  $p = $null
  if ($e.TryGetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern, [ref]$p)) { return $p.Current.Value }
  return $null
}

function Morceau {
  if ($null -eq $script:smtc) { Initialiser-Smtc }
  if ($null -eq $script:smtc) { return $null }
  $s = $script:smtc.GetCurrentSession()
  if ($null -eq $s) { return $null }
  $p = Attendre ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
  $etat = $s.GetPlaybackInfo().PlaybackStatus.ToString()
  return @{ titre = "$($p.Title)"; artiste = "$($p.Artist)"; app = "$($s.SourceAppUserModelId)"; lecture = ($etat -eq 'Playing') }
}

# Wi-Fi et Bluetooth (centre de contrôle) : API « Radios » de Windows
function Radios-Liste {
  if ($null -eq $script:asTask) { Initialiser-Smtc }
  if ($null -eq $script:radios) {
    [Windows.Devices.Radios.Radio, Windows.System.Devices, ContentType = WindowsRuntime] | Out-Null
    Attendre ([Windows.Devices.Radios.Radio]::RequestAccessAsync()) ([Windows.Devices.Radios.RadioAccessStatus]) | Out-Null
    $script:radios = $true
  }
  return @(Attendre ([Windows.Devices.Radios.Radio]::GetRadiosAsync()) ([System.Collections.Generic.IReadOnlyList[Windows.Devices.Radios.Radio]]))
}
function Radios {
  return @(Radios-Liste | ForEach-Object { @{ type = "$($_.Kind)"; actif = ("$($_.State)" -eq 'On'); nom = "$($_.Name)" } })
}
function Definir-Radio($type, $actif) {
  $etat = if ($actif) { [Windows.Devices.Radios.RadioState]::On } else { [Windows.Devices.Radios.RadioState]::Off }
  $ok = $false
  foreach ($r in (Radios-Liste)) {
    if ($type -eq '*' -or "$($r.Kind)" -eq $type) { $res = Attendre ($r.SetStateAsync($etat)) ([Windows.Devices.Radios.RadioAccessStatus]); $ok = ("$res" -eq 'Allowed') }
  }
  return $ok
}
# Luminosité (écrans de portable seulement) et thème clair/sombre de Windows
function Luminosite {
  try { return [int](Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightness -ErrorAction Stop | Select-Object -First 1).CurrentBrightness } catch { return $null }
}
function Definir-Luminosite([int]$v) {
  try { Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightnessMethods -ErrorAction Stop | Invoke-CimMethod -MethodName WmiSetBrightness -Arguments @{ Timeout = 1; Brightness = [byte]$v } | Out-Null; return $true } catch { return $false }
}
$script:cleTheme = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize'
function ThemeSombre { return ((Get-ItemProperty $script:cleTheme -ErrorAction SilentlyContinue).AppsUseLightTheme -eq 0) }
function Definir-ThemeSombre($sombre) {
  $v = if ($sombre) { 0 } else { 1 }
  Set-ItemProperty $script:cleTheme -Name AppsUseLightTheme -Value $v -Type DWord
  Set-ItemProperty $script:cleTheme -Name SystemUsesLightTheme -Value $v -Type DWord
  return $true
}

function Repondre($id, $r) {
  $json = @{ id = $id; r = $r } | ConvertTo-Json -Compress -Depth 5
  [Console]::Out.WriteLine($json)
  [Console]::Out.Flush()
}

while ($true) {
  $ligne = [Console]::In.ReadLine()
  if ($null -eq $ligne) { break }
  $parts = $ligne.Trim().Split(' ', 3)
  if ($parts.Count -lt 2) { continue }
  $id = $parts[0]; $cmd = $parts[1]; $arg = if ($parts.Count -gt 2) { $parts[2] } else { '' }
  try {
    switch ($cmd) {
      'ping' { Repondre $id 'pong' }
      'fg' { Repondre $id ([WosFen]::Active()) }
      'list' { Repondre $id @([WosFen]::Lister()) }
      'focus' { Repondre $id ([WosFen]::Focus([long]$arg)) }
      'close' { [WosFen]::Fermer([long]$arg); Repondre $id $true }
      'min' { [WosFen]::Reduire([long]$arg); Repondre $id $true }
      'placer' { $p = $arg.Split(' '); Repondre $id ([WosFen]::Placer([long]$p[0], [int]$p[1], [int]$p[2], [int]$p[3], [int]$p[4])) }
      'media' {
        $vk = switch ($arg) { 'next' { 0xB0 } 'prev' { 0xB1 } default { 0xB3 } }
        [WosFen]::Touche([byte]$vk); Repondre $id $true
      }
      'nowplaying' { Repondre $id (Morceau) }
      'url' { Repondre $id (UrlNavigateur ([long]$arg)) }
      'gamma' { $g = $arg.Split(' ') | ForEach-Object { [double]::Parse($_, [Globalization.CultureInfo]::InvariantCulture) }; Repondre $id ([WosFen]::Gamma($g[0], $g[1], $g[2])) }
      'volume' { Repondre $id @{ volume = [WosFen]::Volume(); muet = [WosFen]::Muet() } }
      'volume-definir' { [WosFen]::DefinirVolume([float]::Parse($arg, [Globalization.CultureInfo]::InvariantCulture)); Repondre $id $true }
      'muet-definir' { [WosFen]::DefinirMuet($arg -eq '1'); Repondre $id $true }
      'fond-lire' { Repondre $id ([WosFen]::FondLire()) }
      'fond-definir' { Repondre $id ([WosFen]::FondDefinir($arg)) }
      'appbar-poser' { $p = $arg.Split(' '); Repondre $id ([WosFen]::AppBarPoser([long]$p[0], [int]$p[1])) }
      'appbar-retirer' { Repondre $id ([WosFen]::AppBarRetirer([long]$arg)) }
      'processus' { Repondre $id @([WosFen]::Processus()) }
      'radios' { Repondre $id @(Radios) }
      'radio-definir' { $p = $arg.Split(' '); Repondre $id (Definir-Radio $p[0] ($p[1] -eq '1')) }
      'luminosite' { Repondre $id (Luminosite) }
      'luminosite-definir' { Repondre $id (Definir-Luminosite ([int]$arg)) }
      'theme-sombre' { Repondre $id (ThemeSombre) }
      'theme-sombre-definir' { Repondre $id (Definir-ThemeSombre ($arg -eq '1')) }
      'cmdline' {
        # ligne de commande d'un processus (navigateur supervisé = lancé avec le profil « WorkOS »)
        $p = Get-CimInstance Win32_Process -Filter "ProcessId=$([int]$arg)" -ErrorAction SilentlyContinue
        $c = if ($p) { [string]$p.CommandLine } else { $null }
        Repondre $id $c
      }
      'barre-etat' { Repondre $id ([WosFen]::EtatBarre()) }
      'barre-definir' { [WosFen]::DefinirEtatBarre([int]$arg); Repondre $id $true }
      'barre-cacher' { Repondre $id ([WosFen]::AfficherBarre($false)) }
      'barre-montrer' { Repondre $id ([WosFen]::AfficherBarre($true)) }
      'quit' { exit 0 }
      default { Repondre $id $null }
    }
  } catch {
    Repondre $id @{ erreur = $_.Exception.Message }
  }
}
