# Touche Windows -> menu Demarrer de WorkOS (lance par WorkOS, s'arrete avec lui).
# Un appui SEUL sur la touche Windows ouvre le menu de WorkOS au lieu de celui de Windows.
# Les raccourcis (Win+E, Win+Tab, Win+D, Win+Maj+S...) continuent de fonctionner normalement.
# Technique (comme AutoHotkey) : au relachement de la touche Windows appuyee seule, on glisse une touche
# neutre (0xE8, non attribuee) avant le relachement : Windows considere alors que c'etait un raccourci
# et n'ouvre pas son menu. Le script ecrit "WIN" sur sa sortie a chaque appui seul.

$code = @"
using System;
using System.Runtime.InteropServices;
public static class ToucheWindows {
  delegate IntPtr Rappel(int n, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern IntPtr SetWindowsHookEx(int id, Rappel f, IntPtr mod, uint thread);
  [DllImport("user32.dll")] static extern IntPtr CallNextHookEx(IntPtr h, int n, IntPtr w, IntPtr l);
  [DllImport("kernel32.dll")] static extern IntPtr GetModuleHandle(string n);
  [DllImport("user32.dll")] static extern void keybd_event(byte vk, byte scan, uint flags, UIntPtr extra);
  [DllImport("user32.dll")] static extern bool AllowSetForegroundWindow(int pid);
  [DllImport("user32.dll")] static extern int GetMessage(out MSG m, IntPtr h, uint a, uint b);
  [StructLayout(LayoutKind.Sequential)] struct MSG { public IntPtr h; public uint m; public IntPtr w; public IntPtr l; public uint t; public int x; public int y; }
  [StructLayout(LayoutKind.Sequential)] struct KBD { public uint vk; public uint scan; public uint flags; public uint time; public UIntPtr extra; }
  static Rappel garde;
  static IntPtr crochet;
  static bool winBas = false, autre = false;

  static IntPtr Touche(int n, IntPtr w, IntPtr l) {
    if (n >= 0) {
      var k = (KBD)Marshal.PtrToStructure(l, typeof(KBD));
      bool injectee = (k.flags & 0x10) != 0;
      int msg = (int)w;
      bool bas = msg == 0x100 || msg == 0x104;
      bool haut = msg == 0x101 || msg == 0x105;
      if (!injectee) {
        if (k.vk == 0x5B || k.vk == 0x5C) {
          if (bas && !winBas) { winBas = true; autre = false; }
          else if (haut) {
            bool seule = winBas && !autre;
            winBas = false;
            if (seule) {
              // touche neutre, puis relachement de Windows (injectes : ce crochet les laisse passer)
              keybd_event(0xE8, 0, 0, UIntPtr.Zero);
              keybd_event(0xE8, 0, 2, UIntPtr.Zero);
              keybd_event((byte)k.vk, 0, 2, UIntPtr.Zero);
              AllowSetForegroundWindow(-1); // WorkOS a le droit de passer devant (son menu prend le clavier)
              Console.WriteLine("WIN");
              Console.Out.Flush();
              return (IntPtr)1; // le vrai relachement est absorbe (remplace par celui injecte)
            }
          }
        } else if (bas && winBas) autre = true;
      }
    }
    return CallNextHookEx(crochet, n, w, l);
  }

  public static void Lancer() {
    garde = Touche;
    crochet = SetWindowsHookEx(13, garde, GetModuleHandle(null), 0);
    MSG m;
    while (GetMessage(out m, IntPtr.Zero, 0, 0) > 0) { }
  }
}
"@
Add-Type -TypeDefinition $code -Language CSharp
[ToucheWindows]::Lancer()
