declare module '*.css'

// Balise <webview> d'Electron
declare namespace React {
  namespace JSX {
    interface IntrinsicElements {
      webview: any
    }
  }
}
