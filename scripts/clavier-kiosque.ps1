# WorkOS - blocage de touches en mode verrouille (lance par WorkOS, compte « Creation » seulement).
# Bloque : touche Windows (gauche et droite, donc aussi Win+R, Win+E, Win+D, Win+Tab...) et Ctrl+Echap.
# Ne bloque PAS : Ctrl+Alt+Suppr (impossible pour une app, et c'est ta porte de sortie), Alt+Tab.
# Alt+F4 est gere par WorkOS lui-meme (la fenetre refuse de se fermer sans mot de passe).
# Pour arreter le blocage : quitter WorkOS avec le mot de passe, ou fermer la session.

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -TypeDefinition @'
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;

public static class WosClavier {
  delegate IntPtr Proc(int code, IntPtr wParam, IntPtr lParam);
  [DllImport("user32.dll")] static extern IntPtr SetWindowsHookEx(int id, Proc fn, IntPtr mod, uint thread);
  [DllImport("user32.dll")] static extern IntPtr CallNextHookEx(IntPtr h, int code, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern short GetAsyncKeyState(int vk);
  [DllImport("kernel32.dll")] static extern IntPtr GetModuleHandle(string name);

  static Proc garde = Rappel;
  static IntPtr crochet = IntPtr.Zero;

  public static void Installer() {
    using (var p = Process.GetCurrentProcess()) using (var m = p.MainModule)
      crochet = SetWindowsHookEx(13, garde, GetModuleHandle(m.ModuleName), 0); // WH_KEYBOARD_LL
  }

  static IntPtr Rappel(int code, IntPtr w, IntPtr l) {
    if (code >= 0) {
      int vk = Marshal.ReadInt32(l);
      bool ctrl = (GetAsyncKeyState(0x11) & 0x8000) != 0;
      if (vk == 0x5B || vk == 0x5C) return (IntPtr)1;       // touches Windows
      if (vk == 0x1B && ctrl) return (IntPtr)1;             // Ctrl+Echap (menu Demarrer)
    }
    return CallNextHookEx(crochet, code, w, l);
  }
}
'@
[WosClavier]::Installer()
[System.Windows.Forms.Application]::Run()
